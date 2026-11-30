import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'responsive-fundamentals',
  title: t('أساسيات الـ Responsive Design', 'Responsive Design Fundamentals'),
  summary: t(
    'يعني إيه صفحة responsive، الـ viewport meta tag بيعمل إيه، الفرق بين mobile-first و desktop-first، وإزاي تبني fluid layout بـ relative units.',
    'What a responsive page is, what the viewport meta tag does, mobile-first versus desktop-first, and how to build a fluid layout with relative units.',
  ),
  difficulty: 'beginner',
  minutes: 18,
  prerequisites: ['css'],
  objectives: [
    t('تعرف يعني إيه responsive design والـ 3 مكونات الأساسية بتاعته', 'Define responsive design and its three core ingredients'),
    t('تفهم الـ layout viewport والـ visual viewport وليه الـ viewport meta tag لازم', 'Understand the layout vs visual viewport and why the viewport meta tag is required'),
    t('تختار بين mobile-first و desktop-first وتعرف ليه mobile-first هو الـ default', 'Choose between mobile-first and desktop-first and know why mobile-first is the default'),
    t('تبني fluid layout بـ `%` و `rem` و `max-width` بدل العروض الثابتة', 'Build a fluid layout with `%`, `rem` and `max-width` instead of fixed widths'),
  ],
  sections: [
    sec('what', t('يعني إيه Responsive Design؟', 'What is responsive design?'), [
      p(
        "بص، الـ Responsive Web Design (RWD) معناه إن **نفس الـ HTML** ونفس الـ URL يتعرضوا كويس على أي شاشة — موبايل 360px، تابلت، لابتوب، شاشة 4K — من غير ما تعمل موقع منفصل للموبايل (`m.example.com`). المصطلح طلعه Ethan Marcotte سنة 2010، وقال إنه معتمد على 3 حاجات: **fluid grids** (عروض نسبية مش ثابتة)، **flexible images** (صور مبتخرجش برا الـ container)، و **media queries** (قواعد CSS بتتفعل حسب خصائص الشاشة).",
        "Responsive Web Design (RWD) means the **same HTML** at the same URL renders well on any screen — a 360px phone, a tablet, a laptop, a 4K monitor — without a separate mobile site (`m.example.com`). Ethan Marcotte coined the term in 2010 and described three ingredients: **fluid grids** (relative rather than fixed widths), **flexible images** (images never overflow their container), and **media queries** (CSS rules that apply based on device characteristics).",
      ),
      p(
        "النهارده الـ toolbox كبر: عندنا Flexbox و Grid بيعملوا layouts بتتكيف لوحدها من غير media queries، و `clamp()` للـ typography، و container queries اللي بتخلي الـ component يتكيف مع المكان اللي هو فيه مش مع الشاشة. بس الفكرة الأساسية زي ما هي: **المحتوى هو اللي يحدد الـ layout، مش الجهاز.**",
        "Today the toolbox is bigger: Flexbox and Grid produce layouts that adapt on their own without media queries, `clamp()` handles typography, and container queries let a component adapt to the space it sits in rather than to the screen. The core idea is unchanged: **content drives the layout, not the device.**",
      ),
      table(
        [t('المدخل', 'Approach'), t('الفكرة', 'Idea'), t('العيب', 'Drawback')],
        [t('موقع موبايل منفصل', 'Separate mobile site'), t('`m.example.com` بـ HTML تاني', '`m.example.com` with different HTML'), t('صيانة كودين، SEO مقسوم، redirects', 'Two codebases, split SEO, redirects')],
        [t('Adaptive (عروض ثابتة لكل جهاز)', 'Adaptive (fixed widths per device)'), t('layout ثابت 320 / 768 / 1024', 'Fixed layouts at 320 / 768 / 1024'), t('أي شاشة بين المقاسات شكلها وحش', 'Screens between the sizes look broken')],
        [t('Responsive', 'Responsive'), t('layout سائل + breakpoints حسب المحتوى', 'Fluid layout + content-driven breakpoints'), t('محتاج تفكير في التصميم من الأول', 'Requires design thinking up front')],
      ),
      info('جوجل بتعمل *mobile-first indexing* — يعني بتقيّم نسخة الموبايل من صفحتك للـ ranking. موقع مش responsive بيخسر SEO مش بس مستخدمين.', 'Google uses *mobile-first indexing* — it ranks your page based on its mobile rendering. A non-responsive site loses SEO, not only users.'),
    ]),
    sec('viewport', t('الـ Viewport Meta Tag — أهم سطر', 'The viewport meta tag — the most important line'), [
      p(
        "زمان، لما الـ iPhone نزل، معظم المواقع كانت متصممة لـ desktop بعرض ~960px. فـ Safari عمل حيلة: يعمل render للصفحة على **layout viewport** وهمي عرضه 980px، وبعدين يصغّرها (zoom out) عشان تدخل في الشاشة. النتيجة: موقعك كله بيظهر صغير جداً، والـ media queries بتاعتك مش بتشتغل لأن المتصفح فاكر إن العرض 980px!",
        "When the iPhone launched, most sites were designed for ~960px desktops. Safari's workaround was to render the page on a virtual **layout viewport** 980px wide, then zoom it out to fit the screen. The result: your whole site appears tiny, and your media queries never fire because the browser believes the width is 980px!",
      ),
      code('html', `
        <!doctype html>
        <html lang="ar" dir="rtl">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>متجر</title>
        </head>
      `, {
        notes: [
          [5, '`width=device-width` بيخلي الـ layout viewport = عرض الجهاز بالـ CSS pixels (مثلاً 390 على iPhone 15). `initial-scale=1` يعني من غير zoom في الأول.', '`width=device-width` sets the layout viewport to the device width in CSS pixels (e.g. 390 on an iPhone 15). `initial-scale=1` means no initial zoom.'],
        ],
      }),
      diagram(t(`
        flowchart LR
          A["من غير viewport meta"] --> B["layout viewport = 980px"] --> C["المتصفح يصغر الصفحة"] --> D["نص صغير + media queries مبتشتغلش"]
          E["width=device-width"] --> F["layout viewport = 390px"] --> G["zoom 1"] --> H["media queries شغالة صح"]
      `, `
        flowchart LR
          A["No viewport meta"] --> B["layout viewport = 980px"] --> C["Browser zooms out"] --> D["Tiny text + media queries never match"]
          E["width=device-width"] --> F["layout viewport = 390px"] --> G["zoom 1"] --> H["Media queries match correctly"]
      `)),
      h('CSS pixels مقابل device pixels', 'CSS pixels vs device pixels'),
      p(
        "الـ `px` في CSS مش pixel فيزيائي. الموبايل اللي شاشته 1179 pixel فيزيائي بيقول إن عرضه 393 CSS pixel، لأن الـ `devicePixelRatio` = 3. يعني كل CSS pixel = 3×3 pixels حقيقية. ده سبب إن الخط بيبقى حاد، وده كمان سبب إننا محتاجين صور بدقة أعلى (هنشوف ده في [[responsive-images]]).",
        "A CSS `px` is not a physical pixel. A phone with a 1179-pixel-wide panel reports 393 CSS pixels because its `devicePixelRatio` is 3 — each CSS pixel is 3×3 hardware pixels. That is why text looks crisp, and why we need higher-resolution images (covered in [[responsive-images]]).",
      ),
      code('javascript', `
        console.log(window.innerWidth);       // layout viewport width in CSS px
        console.log(window.devicePixelRatio); // hardware px per CSS px
        console.log(screen.width);            // screen width in CSS px
      `, { output: '393\n3\n393' }),
      mistake('`user-scalable=no` أو `maximum-scale=1` بيمنعوا المستخدم يعمل zoom — ده بيكسر الـ accessibility لضعاف النظر وبيفشل WCAG 1.4.4. متستخدمهمش.', '`user-scalable=no` or `maximum-scale=1` prevent pinch-zoom — this breaks accessibility for low-vision users and fails WCAG 1.4.4. Do not use them.'),
    ]),
    sec('mobile-first', t('Mobile-first مقابل Desktop-first', 'Mobile-first vs desktop-first'), [
      p(
        "**Desktop-first**: تكتب الـ styles للشاشة الكبيرة، وبعدين تستخدم `max-width` media queries عشان \"تلغي\" حاجات على الشاشات الأصغر. **Mobile-first**: تكتب الـ styles الأساسية للموبايل (عمود واحد، أبسط حاجة)، وبعدين تستخدم `min-width` عشان **تضيف** تعقيد لما المساحة تكبر.",
        "**Desktop-first**: you write styles for the large screen, then use `max-width` media queries to \"undo\" things on smaller screens. **Mobile-first**: you write base styles for mobile (single column, simplest case), then use `min-width` queries to **add** complexity as space grows.",
      ),
      code('css', `
        /* Mobile-first: base = small screens */
        .products { display: grid; gap: 1rem; }

        @media (min-width: 40rem) {   /* ~640px */
          .products { grid-template-columns: repeat(2, 1fr); }
        }
        @media (min-width: 64rem) {   /* ~1024px */
          .products { grid-template-columns: repeat(4, 1fr); }
        }
      `, {
        notes: [
          [2, 'الـ default عمود واحد — مفيش حاجة محتاجين نلغيها بعدين.', 'Default is a single column — nothing needs to be undone later.'],
          ['4-9', 'كل breakpoint **بيضيف** أعمدة. الـ queries بتتراكم من الصغير للكبير.', 'Each breakpoint **adds** columns. Queries stack from small to large.'],
        ],
      }),
      code('css', `
        /* Desktop-first: base = large screens */
        .products { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2rem; }
        .sidebar  { display: block; width: 300px; }

        @media (max-width: 63.99rem) {
          .products { grid-template-columns: repeat(2, 1fr); gap: 1rem; }
        }
        @media (max-width: 39.99rem) {
          .products { grid-template-columns: 1fr; }
          .sidebar  { display: none; }
        }
      `, {
        notes: [
          ['5-11', 'كل query بيلغي حاجة اتكتبت قبل كده — overrides أكتر وأصعب في الصيانة.', 'Each query overrides something set earlier — more overrides, harder to maintain.'],
          [10, 'الموبايل لسه بيحمّل الـ sidebar في الـ DOM حتى لو مستخبي.', 'Mobile still ships the sidebar in the DOM even though it is hidden.'],
        ],
      }),
      table(
        ['', 'Mobile-first', 'Desktop-first'],
        [t('نوع الـ query', 'Query type'), '`min-width`', '`max-width`'],
        [t('الـ CSS الأساسي', 'Base CSS'), t('أبسط layout', 'Simplest layout'), t('أعقد layout', 'Most complex layout')],
        [t('الموبايل بيعمل parse لـ', 'Mobile parses'), t('الأساسي بس', 'Only the base'), t('كل حاجة + overrides', 'Everything + overrides')],
        [t('التفكير', 'Mindset'), t('progressive enhancement', 'Progressive enhancement'), t('graceful degradation', 'Graceful degradation')],
        [t('مناسب لـ', 'Good fit'), t('أغلب المواقع الجديدة', 'Most new sites'), t('تعديل موقع desktop قديم', 'Retrofitting an old desktop site')],
      ),
      tip('Mobile-first مش بس CSS — ده طريقة تفكير. لما تبدأ بالموبايل بتتجبر تقرر إيه المحتوى المهم فعلاً، فالتصميم كله بيبقى أنضف.', 'Mobile-first is a mindset, not just CSS. Starting from mobile forces you to decide what content truly matters, which cleans up the whole design.'),
    ]),
    sec('fluid', t('الـ Fluid Layouts والـ Relative Units', 'Fluid layouts and relative units'), [
      p(
        "الـ fluid layout بيستخدم عروض نسبية بحيث يمدد ويتقلص مع الشاشة بشكل مستمر، مش يقفز بين مقاسات ثابتة. القاعدة الذهبية: **متحطش `width` ثابت بالـ px على containers**. استخدم `max-width` + `width: 100%` أو `min()`، وسيب الـ content يتنفس.",
        "A fluid layout uses relative widths so it stretches and shrinks continuously with the screen instead of jumping between fixed sizes. Golden rule: **never put a fixed `px` `width` on containers**. Use `max-width` plus `width: 100%` or `min()`, and let content breathe.",
      ),
      code('css', `
        .container {
          width: min(100% - 2rem, 72rem);
          margin-inline: auto;
        }

        img, video, svg { max-width: 100%; height: auto; display: block; }

        .card { padding: clamp(1rem, 3vw, 2rem); }
      `, {
        notes: [
          [2, 'العرض = الأصغر بين (الشاشة ناقص 1rem من كل جنب) و 72rem. سطر واحد بيعمل max-width + padding جانبي.', 'Width is the smaller of (viewport minus 1rem each side) and 72rem. One line gives both a max-width and side gutters.'],
          [3, '`margin-inline` logical property — بيشتغل صح مع RTL و LTR.', '`margin-inline` is a logical property — correct in both RTL and LTR.'],
          [6, 'الـ flexible images: الصورة عمرها ما تبقى أعرض من الـ container.', 'Flexible images: an image is never wider than its container.'],
          [8, 'padding بيكبر مع الشاشة بس جوه حدود.', 'Padding grows with the viewport but stays within bounds.'],
        ],
      }),
      table(
        [t('الوحدة', 'Unit'), t('نسبية لـ', 'Relative to'), t('استخدامها الأمثل', 'Best used for')],
        ['`%`', t('الـ containing block', 'Containing block'), t('عروض جوه parent', 'Widths inside a parent')],
        ['`rem`', t('font-size بتاع `html` (عادة 16px)', 'Root `html` font-size (usually 16px)'), t('spacing، font-size، breakpoints', 'Spacing, font sizes, breakpoints')],
        ['`em`', t('font-size بتاع العنصر نفسه', 'The element\'s own font-size'), t('padding لزرار يكبر مع خطه', 'Button padding that scales with its text')],
        ['`vw` / `vh`', t('1% من الـ viewport', '1% of the viewport'), t('hero sections، fluid type جوه `clamp`', 'Hero sections, fluid type inside `clamp`')],
        ['`dvh` / `svh` / `lvh`', t('الـ viewport الديناميكي/الصغير/الكبير', 'Dynamic / small / large viewport'), t('ارتفاع full-screen على الموبايل', 'Full-height sections on mobile')],
        ['`ch`', t('عرض حرف \"0\"', 'Width of the \"0\" glyph'), t('`max-width: 65ch` لطول السطر', '`max-width: 65ch` for line length')],
        ['`fr`', t('المساحة الفاضية في Grid', 'Free space in a Grid'), t('أعمدة Grid', 'Grid tracks')],
      ),
      p(
        "ليه `rem` في الـ breakpoints و الـ font-size؟ لأن لو المستخدم كبّر الخط الافتراضي في المتصفح من 16 لـ 24px، كل حاجة بالـ `rem` هتكبر معاه — والـ layout هيتحول لعمود واحد بدري لأن الـ `40rem` بقت 960px. ده بالظبط اللي محتاجينه: الكلام الكبير محتاج مساحة أكبر.",
        "Why `rem` for breakpoints and font sizes? If a user raises the browser default font from 16px to 24px, everything in `rem` scales with it — and the layout switches to one column earlier because `40rem` is now 960px. That is exactly what we want: larger text needs more room.",
      ),
      playground({
        title: t('جرّب: غيّر عرض الـ preview', 'Try it: resize the preview'),
        html: `
          <div class="container">
            <header class="bar">Logo · Menu</header>
            <main class="grid">
              <article class="card">Card 1</article>
              <article class="card">Card 2</article>
              <article class="card">Card 3</article>
              <article class="card">Card 4</article>
            </main>
          </div>
        `,
        css: `
          * { box-sizing: border-box; }
          body { margin: 0; font-family: system-ui, sans-serif; background: #f1f5f9; }
          .container { width: min(100% - 2rem, 60rem); margin-inline: auto; }
          .bar { padding: 1rem; background: #0f172a; color: white; border-radius: .5rem; margin-block: 1rem; }
          .grid { display: grid; gap: 1rem; }
          .card { background: white; padding: clamp(1rem, 4vw, 2rem); border-radius: .5rem; box-shadow: 0 1px 3px #0002; }
          @media (min-width: 30rem) { .grid { grid-template-columns: repeat(2, 1fr); } }
          @media (min-width: 50rem) { .grid { grid-template-columns: repeat(4, 1fr); } }
        `,
        js: `
          const log = () => console.log('viewport width:', innerWidth + 'px');
          addEventListener('resize', log); log();
        `,
      }),
    ]),
    sec('process', t('إزاي تفكر في صفحة responsive', 'How to approach a responsive page'), [
      ol(
        ["ابدأ بالـ HTML الـ semantic — الترتيب في الـ DOM هو الترتيب على الموبايل.", "Start with semantic HTML — DOM order is the mobile reading order."],
        ["اكتب الـ styles للموبايل (عمود واحد) من غير أي media query.", "Write mobile styles (single column) without any media query."],
        ["كبّر الـ browser ببطء. أول ما الشكل \"يبوظ\" أو السطر يطول أوي — ده الـ breakpoint بتاعك.", "Widen the browser slowly. The moment the layout looks stretched or lines get too long — that is your breakpoint."],
        ["استخدم Grid/Flex بـ `auto-fit` و `flex-wrap` الأول — كتير مش هتحتاج media query خالص.", "Reach for Grid/Flex with `auto-fit` and `flex-wrap` first — often you need no media query at all."],
        ["اختبر على أجهزة حقيقية + DevTools device mode + zoom 200%.", "Test on real devices, DevTools device mode, and 200% zoom."],
      ),
      mistake('تصمم لأجهزة معينة (\"iPhone 12\" و \"iPad\") — في آلاف المقاسات. خلي المحتوى يحدد الـ breakpoints.', 'Designing for specific devices (\"iPhone 12\", \"iPad\") — there are thousands of sizes. Let the content decide breakpoints.'),
      mistake('`overflow-x: hidden` على `body` عشان تخبي scroll أفقي — بيداري المشكلة وبيكسر `position: sticky`. دور على العنصر العريض بدل كده.', 'Using `overflow-x: hidden` on `body` to hide horizontal scroll — it masks the bug and breaks `position: sticky`. Find the wide element instead.'),
      best('`box-sizing: border-box` على كل العناصر — عشان `width: 100%` + padding ميطلعش برا.', 'Apply `box-sizing: border-box` globally so `width: 100%` plus padding does not overflow.'),
      best('خلي أهداف اللمس (buttons، links) على الأقل 44×44 CSS px على الموبايل.', 'Keep touch targets (buttons, links) at least 44×44 CSS px on mobile.'),
      warn('عرض 320px لسه موجود (أجهزة صغيرة + zoom 400% على desktop 1280px = 320px). WCAG 1.4.10 (Reflow) بيطلب إن الصفحة تشتغل على 320 CSS px من غير scroll أفقي.', '320px width still matters (small devices, and 400% zoom on a 1280px desktop equals 320px). WCAG 1.4.10 (Reflow) requires pages to work at 320 CSS px without horizontal scrolling.'),
    ]),
  ],
  quiz: [
    {
      q: t('إيه اللي بيحصل لو شلت `<meta name="viewport">` من صفحة mobile-first؟', 'What happens if you remove `<meta name="viewport">` from a mobile-first page?'),
      options: [
        t('مفيش حاجة، المتصفحات الحديثة بتتجاهله', 'Nothing; modern browsers ignore it'),
        t('الموبايل يعمل render على ~980px ويصغّر، والـ `min-width` queries الكبيرة تتفعل', 'Mobile renders at ~980px and zooms out, so the larger `min-width` queries fire'),
        t('الصفحة متظهرش', 'The page does not render'),
        t('الصور بس اللي تتأثر', 'Only images are affected'),
      ],
      answer: 1,
      explanation: t('من غير الـ tag، الـ layout viewport على الموبايل ~980px، فالمتصفح بيشوف شاشة \"desktop\" ويطبق الـ desktop layout متصغّر.', 'Without the tag, the mobile layout viewport is ~980px, so the browser sees a \"desktop\" width and applies the desktop layout, zoomed out.'),
      difficulty: 'beginner',
    },
    {
      q: t('في mobile-first، أنهي نوع media query بتستخدمه أساساً؟', 'In mobile-first CSS, which media query type do you primarily use?'),
      options: ['`max-width`', '`min-width`', '`orientation`', '`aspect-ratio`'],
      answer: 1,
      explanation: t('الـ base للموبايل، و `min-width` بتضيف styles لما الشاشة تكبر.', 'The base targets mobile, and `min-width` adds styles as the screen grows.'),
      difficulty: 'beginner',
    },
    {
      q: t('`width: min(100% - 2rem, 72rem)` بيعمل إيه؟', 'What does `width: min(100% - 2rem, 72rem)` do?'),
      options: [
        t('دايماً 72rem', 'Always 72rem'),
        t('العرض الكامل ناقص 2rem لحد ما يوصل 72rem كحد أقصى', 'Full width minus 2rem, capped at 72rem'),
        t('على الأقل 72rem', 'At least 72rem'),
        t('Syntax error لأن الطرح محتاج `calc`', 'Syntax error because subtraction needs `calc`'),
      ],
      answer: 1,
      explanation: t('`min()` بياخد الأصغر، وجوه الـ math functions تقدر تعمل عمليات حسابية من غير `calc()`.', '`min()` picks the smaller value, and math functions accept arithmetic directly without `calc()`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه `rem` أفضل من `px` للـ breakpoints؟', 'Why are `rem` breakpoints preferable to `px`?'),
      options: [
        t('أسرع في الـ rendering', 'They render faster'),
        t('بتحترم إعداد حجم الخط بتاع المستخدم، فالـ layout يتكيف مع الخط الكبير', 'They respect the user\'s font-size setting so the layout adapts to larger text'),
        t('`px` مش مدعوم في media queries', '`px` is not supported in media queries'),
        t('مفيش فرق', 'There is no difference'),
      ],
      answer: 1,
      explanation: t('لو المستخدم كبّر الخط الافتراضي، `40rem` بتكبر معاه، فالـ breakpoint بيتفعل في الوقت المناسب للمحتوى.', 'If the user enlarges the default font, `40rem` scales too, so breakpoints trigger at the right point for the content.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('حوّل صفحة fixed-width لـ fluid', 'Convert a fixed-width page to fluid'),
      difficulty: 'beginner',
      requirements: [
        t('عندك `.page { width: 960px }` و `.sidebar { width: 300px; float: left }` و `.main { width: 660px; float: right }`', 'You have `.page { width: 960px }`, `.sidebar { width: 300px; float: left }` and `.main { width: 660px; float: right }`'),
        t('خليها mobile-first: عمود واحد تحت 48rem، وعمودين فوقه', 'Make it mobile-first: one column below 48rem, two columns above'),
        t('مفيش أي `width` ثابت بالـ px على الـ containers', 'No fixed `px` `width` on containers'),
      ],
      hints: [t('استخدم Grid بدل الـ floats', 'Use Grid instead of floats'), t('`minmax(0, 1fr)` بيمنع المحتوى الطويل إنه يوسّع العمود', '`minmax(0, 1fr)` prevents long content from widening the track')],
      expected: t('الصفحة بتتمدد لحد 60rem وبتتحول لعمود واحد على الموبايل من غير scroll أفقي.', 'The page stretches up to 60rem and collapses to one column on mobile without horizontal scrolling.'),
      solution: {
        lang: 'css',
        code: `*, *::before, *::after { box-sizing: border-box; }

.page {
  width: min(100% - 2rem, 60rem);
  margin-inline: auto;
  display: grid;
  gap: 1.5rem;
}

@media (min-width: 48rem) {
  .page { grid-template-columns: 18rem minmax(0, 1fr); }
}

img { max-width: 100%; height: auto; }`,
      },
      explanation: t('الـ Grid بيلغي الحاجة للـ floats والحسابات اليدوية. على الموبايل الـ grid عمود واحد افتراضياً، وفوق 48rem بنضيف عمود للـ sidebar وعمود مرن للمحتوى.', 'Grid removes the need for floats and manual width math. On mobile the grid is a single column by default; above 48rem we add a sidebar track and a flexible content track.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ viewport meta tag وليه من غيره الـ media queries مش بتشتغل على الموبايل.', 'Explain the viewport meta tag and why media queries fail on mobile without it.'),
      a: t(
        'المتصفحات على الموبايل بتفترض إن الصفحة معمولة لـ desktop، فبتعمل render على layout viewport عرضه ~980px وتصغّر. `width=device-width` بيخلي الـ layout viewport = عرض الجهاز بالـ CSS px، فالـ `min-width: 40rem` مثلاً مبتتفعلش على موبايل 390px. `initial-scale=1` بيمنع الـ zoom المبدئي.',
        'Mobile browsers assume pages are built for desktop, so they render on a ~980px layout viewport and zoom out. `width=device-width` makes the layout viewport equal the device width in CSS px, so a query like `min-width: 40rem` correctly does not match on a 390px phone. `initial-scale=1` prevents initial zoom.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إيه الفرق بين CSS pixel و device pixel؟', 'What is the difference between a CSS pixel and a device pixel?'), t('ليه `user-scalable=no` فكرة وحشة؟', 'Why is `user-scalable=no` a bad idea?')],
      mistakes: [t('تقول إن الـ tag بيخلي الصفحة responsive لوحده', 'Claiming the tag alone makes a page responsive')],
    },
    {
      q: t('Mobile-first ولا desktop-first؟ ودافع عن اختيارك.', 'Mobile-first or desktop-first? Defend your choice.'),
      a: t(
        'Mobile-first في أغلب الحالات: الـ base CSS أبسط، الـ `min-width` queries بتضيف بدل ما تلغي فالـ overrides أقل، الموبايل (الجهاز الأضعف والشبكة الأبطأ) بيعمل أقل شغل، وبيجبرك ترتب أولويات المحتوى. Desktop-first ممكن يكون منطقي لو بتعدّل موقع desktop قديم أو لأداة داخلية بتتستخدم على desktop بس.',
        'Mobile-first in most cases: the base CSS is simpler, `min-width` queries add rather than undo so there are fewer overrides, the weakest device on the slowest network does the least work, and it forces content prioritisation. Desktop-first can make sense when retrofitting an existing desktop site or for an internal tool used only on desktops.',
      ),
      level: 'junior',
      kind: 'scenario',
      followUps: [t('إزاي تختار الـ breakpoints؟', 'How do you choose breakpoints?')],
    },
  ],
  related: ['responsive-media-queries', 'responsive-layouts', 'css-units-colors', 'html'],
  realWorld: [
    t('أكتر من 60% من الزيارات على مواقع التجارة الإلكترونية جاية من الموبايل — صفحة checkout مش responsive معناها مبيعات ضايعة.', 'Over 60% of e-commerce traffic is mobile — a non-responsive checkout means lost sales.'),
    t('Design systems زي Material و Bootstrap بتبدأ كلها mobile-first وبـ breakpoints بالـ rem أو الـ px المعرّفة كـ tokens.', 'Design systems like Material and Bootstrap are mobile-first, with breakpoints defined as tokens.'),
  ],
};

export default lesson;
