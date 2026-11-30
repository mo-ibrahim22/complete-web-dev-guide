import { t, p, h, ul, code, table, tip, info, warn, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'responsive-testing',
  title: t('مشاكل الـ Responsive الشائعة والاختبار على الأجهزة', 'Common Responsive Problems and Cross-Device Testing'),
  summary: t(
    'كتالوج لأشهر مشاكل الـ responsive (horizontal overflow، `100vh` على الموبايل، touch targets، hover على شاشات اللمس، الـ tables، الـ safe areas) وحلولها، وخطة اختبار عملية: DevTools device mode، أجهزة حقيقية، remote debugging، و automated visual tests.',
    'A catalog of the most common responsive problems (horizontal overflow, `100vh` on mobile, touch targets, hover on touch screens, tables, safe areas) and their fixes, plus a practical testing plan: DevTools device mode, real devices, remote debugging, and automated visual tests.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  prerequisites: ['responsive-fundamentals', 'responsive-media-queries', 'responsive-layouts'],
  objectives: [
    t('تلاقي سبب الـ horizontal scroll في دقيقة', 'Find the cause of horizontal scroll within a minute'),
    t('تحل مشاكل الـ viewport units والـ safe areas على الموبايل', 'Fix viewport-unit and safe-area problems on mobile'),
    t('تصمم للمس: touch targets و hover', 'Design for touch: touch targets and hover'),
    t('تبني خطة اختبار يدوي وأوتوماتيك عبر الأجهزة', 'Build a manual and automated cross-device testing plan'),
  ],
  sections: [
    sec('overflow', t('مشكلة #1: الـ horizontal scroll', 'Problem #1: horizontal scroll'), [
      p(
        "أشهر bug: الصفحة بتتهز يمين وشمال على الموبايل. السبب عنصر واحد أعرض من الـ viewport: صورة من غير `max-width`، `width: 100vw` (اللي بيشمل الـ scrollbar)، كلمة/URL طويلة ماتتكسرش، `pre` block، أو margin سالب. ماتحطش `overflow-x: hidden` على `body` وتمشي — ده بيخبي العرض ويبوّظ `position: sticky`. **لاقي العنصر**.",
        'The most common bug: the page wobbles sideways on mobile. The cause is one element wider than the viewport: an image without `max-width`, `width: 100vw` (which includes the scrollbar), an unbreakable long word/URL, a `pre` block, or a negative margin. Do not slap `overflow-x: hidden` on `body` and move on — it hides the symptom and breaks `position: sticky`. **Find the element**.',
      ),
      code('javascript', `
        // Paste in the DevTools console: lists elements wider than the viewport
        const vw = document.documentElement.clientWidth;
        [...document.querySelectorAll('*')]
          .filter(el => el.getBoundingClientRect().right > vw + 1)
          .forEach(el => console.log(el, Math.round(el.getBoundingClientRect().right)));
      `, {
        notes: [['2', '`clientWidth` من غير الـ scrollbar، على عكس `innerWidth`.', '`clientWidth` excludes the scrollbar, unlike `innerWidth`.']],
      }),
      code('css', `
        /* Defensive baseline */
        img, video, svg, canvas, iframe { max-width: 100%; height: auto; }
        .prose { overflow-wrap: anywhere; }            /* long URLs, emails */
        pre { overflow-x: auto; }                       /* scroll inside, not the page */
        .full-bleed { width: 100%; }                    /* not 100vw */
        .flex-child { min-width: 0; }                   /* let flex items shrink */
      `, {
        notes: [['6', 'الـ flex/grid items عندهم `min-width: auto` افتراضيًا فمابيصغروش عن محتواهم — سبب overflow خفي جدًا.', 'Flex/grid items default to `min-width: auto`, so they will not shrink below their content — a very sneaky overflow cause.']],
      }),
      tip(
        'مؤقتًا للـ debugging: `* { outline: 1px solid red; }` بيوريك كل الـ boxes وأنهي واحد طالع برا.',
        'Temporarily while debugging: `* { outline: 1px solid red; }` reveals every box and which one sticks out.',
      ),
    ]),
    sec('mobile-viewport', t('مشاكل الـ viewport على الموبايل', 'Mobile viewport problems'), [
      p(
        "`height: 100vh` على موبايل بيطلع **أطول** من الشاشة، لأن الـ `vh` بيتحسب على أكبر viewport (والـ address bar مستخبي)، فالزرار اللي في آخر الـ hero بيتغطّى. الحل الـ **dynamic viewport units**: `dvh` بيتغير مع ظهور/اختفاء الـ toolbar، `svh` أصغر حالة (آمن)، `lvh` أكبر حالة.",
        '`height: 100vh` on mobile ends up **taller** than the screen, because `vh` is computed against the largest viewport (address bar hidden), so a button at the bottom of the hero gets covered. The fix is **dynamic viewport units**: `dvh` changes as the toolbar shows/hides, `svh` is the smallest state (safe), `lvh` the largest.',
      ),
      code('css', `
        .hero {
          min-height: 100vh;      /* fallback for old browsers */
          min-height: 100svh;     /* always fits, no jump while scrolling */
        }

        /* Notches and home indicators (needs viewport-fit=cover in the meta tag) */
        .bottom-bar {
          position: fixed; inset-inline: 0; bottom: 0;
          padding-bottom: max(1rem, env(safe-area-inset-bottom));
        }

        /* iOS zooms into inputs with font-size < 16px */
        input, select, textarea { font-size: max(16px, 1rem); }
      `, {
        notes: [
          ['3', '`svh` أحسن من `dvh` للـ layouts الكبيرة — `dvh` بيعمل relayout أثناء الـ scroll.', '`svh` beats `dvh` for large layouts — `dvh` causes relayout while scrolling.'],
          ['9', '`env(safe-area-inset-*)` بيبقى 0 على الأجهزة من غير notch، فالـ `max` بيضمن padding أدنى.', '`env(safe-area-inset-*)` is 0 on devices without a notch, so `max` guarantees a minimum padding.'],
        ],
      }),
      info(
        'الـ safe-area insets بتشتغل بس لو الـ viewport meta فيه `viewport-fit=cover`: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. راجع [[responsive-fundamentals]].',
        'Safe-area insets only work if the viewport meta includes `viewport-fit=cover`: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. See [[responsive-fundamentals]].',
      ),
    ]),
    sec('touch', t('اللمس والـ hover والجداول', 'Touch, hover and tables'), [
      p(
        "الصباع مش mouse. الـ touch targets لازم تبقى **24×24px على الأقل** (WCAG 2.2 AA) والمستحسن **44–48px**، مع مسافة بينهم. والـ hover مش موجود على اللمس: menu بيفتح بـ `:hover` بس = مستحيل يتفتح على موبايل (أو بيفتح ويعلق). استخدم `@media (hover: hover)` للتأثيرات، وخلي الوظيفة الأساسية بالـ click.",
        'A finger is not a mouse. Touch targets must be **at least 24×24px** (WCAG 2.2 AA), ideally **44–48px**, with spacing between them. And hover does not exist on touch: a menu that only opens on `:hover` cannot be opened on mobile (or opens and gets stuck). Use `@media (hover: hover)` for effects and keep core functionality on click.',
      ),
      code('css', `
        .icon-btn { min-width: 44px; min-height: 44px; display: inline-grid; place-items: center; }

        @media (hover: hover) and (pointer: fine) {
          .card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgb(0 0 0 / 0.12); }
        }

        /* Wide tables: scroll the table, not the page */
        .table-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
        .table-scroll table { min-width: 640px; }
        .table-scroll th:first-child { position: sticky; inset-inline-start: 0; background: var(--bg); }
      `),
      table(
        [t('المشكلة', 'Problem'), t('العَرَض', 'Symptom'), t('الحل', 'Fix')],
        [t('صورة/iframe ثابتة العرض', 'Fixed-width image/iframe'), t('horizontal scroll', 'Horizontal scroll'), '`max-width: 100%`'],
        ['`100vh` hero', t('الزرار متغطي', 'Button hidden'), '`100svh`'],
        [t('input خطه صغير', 'Small input font'), t('iOS بيعمل zoom', 'iOS zooms in'), t('`font-size` ≥ 16px', '`font-size` ≥ 16px')],
        [t('menu بالـ hover بس', 'Hover-only menu'), t('مايفتحش على اللمس', 'Unusable on touch'), t('click/tap + `(hover: hover)`', 'Click/tap + `(hover: hover)`')],
        [t('جدول عريض', 'Wide table'), t('الصفحة كلها بتعمل scroll', 'Whole page scrolls'), t('wrapper بـ `overflow-x: auto`', 'Wrapper with `overflow-x: auto`')],
        [t('flex item مابيصغرش', 'Flex item will not shrink'), t('overflow غريب', 'Odd overflow'), '`min-width: 0`'],
        [t('صور من غير أبعاد', 'Images without dimensions'), t('layout shift (CLS)', 'Layout shift (CLS)'), t('`width`/`height` أو `aspect-ratio`', '`width`/`height` or `aspect-ratio`')],
        [t('نص طويل بالعربي/ألماني', 'Long Arabic/German text'), t('أزرار بتتكسر', 'Buttons break'), t('ماتثبتش العرض؛ اختبر بـ i18n حقيقي', 'Avoid fixed widths; test with real i18n')],
      ),
      mistake(
        'الـ "mobile" عندك = iPhone بتاعك بس. الأجهزة الـ Android الرخيصة (360px، CPU ضعيف، شبكة 3G) هي اللي عند نسبة كبيرة من المستخدمين في مصر.',
        'Your "mobile" = only your own iPhone. Cheap Android devices (360px, weak CPU, 3G network) are what a large share of users actually have, especially in markets like Egypt.',
      ),
    ]),
    sec('testing', t('خطة الاختبار', 'The testing plan'), [
      h('1. الـ DevTools device mode', '1. DevTools device mode'),
      ul(
        ['اسحب الـ viewport ببطء من 320px لـ 1920px بدل ما تختار 3 أجهزة بس — الـ bugs بتستخبى بين الـ breakpoints.', 'Drag the viewport slowly from 320px to 1920px instead of picking three presets — bugs hide between breakpoints.'],
        ['فعّل CPU throttling (4x) و network throttling (Slow 4G).', 'Enable CPU throttling (4x) and network throttling (Slow 4G).'],
        ['Rendering tab: emulate `prefers-color-scheme`، `prefers-reduced-motion`، و vision deficiencies.', 'Rendering tab: emulate `prefers-color-scheme`, `prefers-reduced-motion` and vision deficiencies.'],
        ['اعمل zoom لـ 200% (WCAG) واتأكد إن مفيش محتوى بيضيع.', 'Zoom to 200% (WCAG) and confirm no content is lost.'],
      ),
      warn(
        'الـ device mode مش موبايل حقيقي: مفيش Safari engine، ولا address bar حقيقي، ولا touch latency، ولا virtual keyboard. **لازم** تختبر على جهاز حقيقي واحد على الأقل من كل platform.',
        'Device mode is not a real phone: no Safari engine, no real address bar, no touch latency, no virtual keyboard. You **must** test on at least one real device per platform.',
      ),
      h('2. أجهزة حقيقية و remote debugging', '2. Real devices and remote debugging'),
      code('bash', `
        # Expose your dev server on the LAN (Vite)
        npx vite --host
        # Then open http://<your-ip>:5173 on the phone (same Wi-Fi)

        # Android: enable USB debugging, then in desktop Chrome open
        #   chrome://inspect/#devices   -> full DevTools for the phone's tab
        # iOS: Settings > Safari > Advanced > Web Inspector,
        #   then Mac Safari > Develop > [your iPhone]
      `),
      p(
        "لو ماعندكش أجهزة كفاية، خدمات زي BrowserStack أو LambdaTest بتديك أجهزة حقيقية في الـ cloud. والـ Xcode Simulator (iOS Safari حقيقي) و Android Emulator مجانيين.",
        'If you lack devices, services like BrowserStack or LambdaTest provide real cloud devices. The Xcode Simulator (real iOS Safari) and Android Emulator are free.',
      ),
      h('3. اختبارات visual regression أوتوماتيك', '3. Automated visual regression'),
      code('typescript', `
        // playwright.config.ts — run every test on several viewports/engines
        import { defineConfig, devices } from '@playwright/test';
        export default defineConfig({
          projects: [
            { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
            { name: 'mobile-safari', use: { ...devices['iPhone 14'] } },
            { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
          ],
        });

        // home.spec.ts
        import { test, expect } from '@playwright/test';
        test('home has no horizontal overflow and matches snapshot', async ({ page }) => {
          await page.goto('/');
          const overflow = await page.evaluate(() =>
            document.documentElement.scrollWidth > document.documentElement.clientWidth);
          expect(overflow).toBe(false);
          await expect(page).toHaveScreenshot({ fullPage: true, maxDiffPixelRatio: 0.01 });
        });
      `, {
        notes: [
          ['5-6', 'Playwright بيشغّل WebKit حقيقي فبيقرب جدًا من Safari.', 'Playwright runs real WebKit, which closely approximates Safari.'],
          ['15-17', 'test بسيط بيمسك أشهر bug responsive أوتوماتيك على كل viewport.', 'A simple test that catches the most common responsive bug automatically on every viewport.'],
        ],
      }),
      best(
        'اعمل checklist ثابتة لكل PR فيه UI: 320px، 768px، 1280px+، landscape موبايل، zoom 200%، dark mode، RTL لو الموقع عربي، keyboard navigation. وراجع [[testing]] للـ e2e.',
        'Keep a fixed checklist for every UI PR: 320px, 768px, 1280px+, mobile landscape, 200% zoom, dark mode, RTL for Arabic sites, keyboard navigation. See [[testing]] for e2e.',
      ),
    ]),
    sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
      p(
        "الصفحة دي فيها 3 أسباب overflow. شغّل الـ detector واعرف هما مين، وبعدين صلّحهم في الـ CSS.",
        'This page has three overflow causes. Run the detector to find them, then fix them in the CSS.',
      ),
      playground({
        html: `<div class="row"><div class="side">Side</div><div class="main">https://example.com/a/very/long/url/that/does/not/break/anywhere/at/all/because/no/spaces</div></div>
<div class="banner">Banner</div>
<img class="pic" width="900" height="200" alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='900' height='200'%3E%3Crect width='900' height='200' fill='%2399c'/%3E%3C/svg%3E">`,
        css: `body { margin: 0; font-family: system-ui; }
.row { display: flex; gap: 8px; }
.side { flex: 0 0 120px; background: #eee; }
.main { flex: 1; background: #def; }       /* fix: min-width: 0; overflow-wrap: anywhere */
.banner { width: 100vw; margin-left: 20px; background: gold; }   /* fix: width: auto */
.pic { display: block; }                    /* fix: max-width: 100%; height: auto */`,
        js: `const vw = document.documentElement.clientWidth;
const offenders = [...document.body.querySelectorAll('*')].filter(el => el.getBoundingClientRect().right > vw + 1);
console.log('viewport:', vw, 'px');
offenders.forEach(el => console.log('overflowing:', el.className || el.tagName, Math.round(el.getBoundingClientRect().right) + 'px'));
console.log(offenders.length ? 'Fix the CSS and rerun.' : 'No overflow 🎉');`,
      }),
    ]),
  ],
  quiz: [
    {
      q: t('ليه `width: 100vw` ممكن يعمل horizontal scroll على desktop؟', 'Why can `width: 100vw` cause horizontal scroll on desktop?'),
      options: [t('الـ `vw` بيشمل عرض الـ scrollbar', '`vw` includes the scrollbar width'), t('الـ `vw` بالـ inches', '`vw` is in inches'), t('bug في Chrome بس', 'A Chrome-only bug'), t('مش بيحصل', 'It does not happen')],
      answer: 0,
      explanation: t('لو فيه vertical scrollbar، 100vw أعرض من المساحة المتاحة بعرضه.', 'With a vertical scrollbar, 100vw exceeds the available space by its width.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنسب unit لـ hero full-screen على الموبايل من غير ما يتغطى ولا يتنطط؟', 'Best unit for a full-screen mobile hero that neither gets covered nor jumps?'),
      options: ['vh', 'svh', 'dvh', '%'],
      answer: 1,
      explanation: t('`svh` = أصغر viewport، ثابت أثناء الـ scroll.', '`svh` = smallest viewport, stable while scrolling.'),
      difficulty: 'intermediate',
    },
    {
      q: t('menu بيفتح بـ `:hover` بس. المشكلة؟', 'A menu opens only on `:hover`. The problem?'),
      options: [t('مفيش مشكلة', 'None'), t('مش بيشتغل كويس على اللمس ولا بالـ keyboard', 'It fails on touch and with the keyboard'), t('بطيء', 'It is slow'), t('بيعمل CLS', 'It causes CLS')],
      answer: 1,
      explanation: t('لازم يفتح بـ click/Enter كمان.', 'It must also open on click/Enter.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه الـ DevTools device mode مش كفاية لوحده؟', 'Why is DevTools device mode not enough on its own?'),
      options: [t('مابيغيرش العرض', 'It does not change the width'), t('مش بيشغّل Safari الحقيقي ولا الـ keyboard والـ toolbars الحقيقية', 'It does not run real Safari, keyboards or toolbars'), t('مابيدعمش media queries', 'No media query support'), t('غالي', 'It is expensive')],
      answer: 1,
      explanation: t('بيقلّد الحجم والـ user agent بس.', 'It only emulates size and user agent.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Audit لصفحة حقيقية', 'Audit a real page'),
      difficulty: 'intermediate',
      requirements: [
        t('اختار صفحة من مشروعك واختبرها على 320، 375، 768، 1024، 1440 و landscape.', 'Pick a page from your project and test it at 320, 375, 768, 1024, 1440 and landscape.'),
        t('سجّل كل مشكلة (screenshot + السبب + الحل) وصلّح أهم 3.', 'Log every issue (screenshot + cause + fix) and fix the top 3.'),
        t('ضيف Playwright test يمنع الـ horizontal overflow.', 'Add a Playwright test preventing horizontal overflow.'),
      ],
      hints: [t('استخدم الـ overflow detector من الدرس في الـ console.', 'Use the lesson\'s overflow detector in the console.')],
      expected: t('تقرير قصير + PR فيه الـ fixes والـ test.', 'A short report + a PR with the fixes and the test.'),
      solution: { lang: 'typescript', code: `// tests/responsive.spec.ts
import { test, expect } from '@playwright/test';

const widths = [320, 375, 768, 1024, 1440];
for (const width of widths) {
  test(\`no horizontal overflow at \${width}px\`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/products');
    const offenders = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      return [...document.querySelectorAll('body *')]
        .filter(el => el.getBoundingClientRect().right > vw + 1)
        .map(el => el.tagName + '.' + el.className);
    });
    expect(offenders).toEqual([]);
  });
}` },
      explanation: t('الـ test بيرجّع أسماء العناصر المسببة، فالـ failure نفسه بيقولك تبص فين بدل "true != false".', 'The test returns the offending elements, so the failure itself tells you where to look instead of "true != false".'),
    },
  ],
  interview: [
    {
      q: t('إزاي بتختبر إن موقع responsive؟', 'How do you test that a site is responsive?'),
      a: t('3 طبقات: (1) أثناء التطوير DevTools device mode مع سحب الـ viewport بالتدريج + throttling + zoom 200%. (2) أجهزة حقيقية: iPhone (Safari) و Android متوسط، بـ remote debugging، أو BrowserStack. (3) أوتوماتيك: Playwright على viewports و engines مختلفة بـ overflow checks و visual snapshots في الـ CI. وفي الآخر Lighthouse للـ CLS و tap targets.', 'Three layers: (1) during development, DevTools device mode while gradually dragging the viewport, plus throttling and 200% zoom. (2) Real devices: an iPhone (Safari) and a mid-range Android via remote debugging, or BrowserStack. (3) Automated: Playwright across viewports and engines with overflow checks and visual snapshots in CI. Finally Lighthouse for CLS and tap targets.'),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('الصفحة فيها horizontal scroll على الموبايل بس. خطواتك؟', 'The page scrolls horizontally on mobile only. Your steps?'),
      a: t('أشغّل overflow detector في الـ console أو `* { outline }` عشان ألاقي العنصر. الأسباب المعتادة: صورة/iframe ثابت، `100vw`، URL طويل، flex item من غير `min-width: 0`، margin سالب. أصلح السبب نفسه مش أحط `overflow-x: hidden` على الـ body، وأضيف test يمنع رجوعه.', 'Run an overflow detector in the console or `* { outline }` to find the element. Usual causes: a fixed image/iframe, `100vw`, a long URL, a flex item without `min-width: 0`, a negative margin. Fix the root cause rather than adding `overflow-x: hidden` to body, and add a test to prevent regressions.'),
      level: 'junior',
      kind: 'debugging',
    },
  ],
  related: ['responsive-fundamentals', 'responsive-layouts', 'responsive-images', 'responsive-container-queries', 'testing', 'css'],
  realWorld: [
    t('أغلب الـ traffic في مصر والشرق الأوسط من الموبايل، وأغلبه Android متوسط — اختبر عليه.', 'Most traffic in Egypt and the Middle East is mobile, mostly mid-range Android — test on it.'),
    t('فرق كتير بتشغّل Playwright visual snapshots على 3 viewports في كل PR.', 'Many teams run Playwright visual snapshots at three viewports on every PR.'),
  ],
};

export default lesson;
