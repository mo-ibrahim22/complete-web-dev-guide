import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'fe-arch-web-vitals',
  title: t('الـ Core Web Vitals: LCP و INP و CLS', 'Core Web Vitals: LCP, INP and CLS'),
  summary: t(
    'المقاييس اللي Google والمستخدمين بيحكموا بيها على سرعة الموقع: معنى كل مقياس، حدوده، أسبابه الشائعة، إصلاحه، والفرق بين lab data و field data (RUM).',
    'The metrics Google and users judge site speed by: what each one means, its thresholds, common causes, fixes, and lab data vs field data (RUM).',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('الأداء', 'Performance'),
  prerequisites: ['fe-arch-bundle-optimization', 'fe-arch-rendering-optimization'],
  objectives: [
    t('تشرح LCP و INP و CLS وحدود "Good" لكل واحد', 'Explain LCP, INP and CLS and the "Good" threshold for each'),
    t('تشخّص سبب LCP بطيء من الـ 4 مراحل بتاعته', 'Diagnose slow LCP via its 4 sub-parts'),
    t('تصلح CLS و INP بأمثلة عملية', 'Fix CLS and INP with practical examples'),
    t('تجمع field data بمكتبة `web-vitals`', 'Collect field data with the `web-vitals` library'),
  ],
  sections: [
    sec('what', t('التلات مقاييس', 'The three metrics'), [
      p(
        "\"الموقع بطيء\" جملة مش قابلة للقياس. الـ Core Web Vitals بتقسمها لتلات أسئلة من منظور المستخدم: **إمتى شفت المحتوى الأساسي؟** (LCP)، **لما ضغطت، الموقع رد بسرعة؟** (INP)، **الصفحة كانت ثابتة ولا العناصر بتنط؟** (CLS). وبتأثر على ترتيب البحث في Google.",
        "\"The site is slow\" is not measurable. Core Web Vitals split it into three user-centric questions: **When did I see the main content?** (LCP), **When I tapped, did it respond quickly?** (INP), **Was the page stable or did things jump?** (CLS). They also influence Google search ranking.",
      ),
      table(
        [t('المقياس', 'Metric'), t('بيقيس', 'Measures'), 'Good', 'Poor'],
        ['LCP — Largest Contentful Paint', t('وقت ظهور أكبر عنصر (صورة/نص) في الشاشة', 'Time to render the largest visible element'), '≤ 2.5s', '> 4s'],
        ['INP — Interaction to Next Paint', t('أبطأ تفاعل تقريبًا طول الزيارة', 'Roughly the slowest interaction during the visit'), '≤ 200ms', '> 500ms'],
        ['CLS — Cumulative Layout Shift', t('مجموع الإزاحات المفاجئة', 'Sum of unexpected layout shifts'), '≤ 0.1', '> 0.25'],
      ),
      version(
        "الـ INP حل محل FID في مارس 2024. الـ FID كان بيقيس التأخير قبل أول تفاعل بس؛ الـ INP بيقيس كل التفاعلات ولحد ما الشاشة تتحدث فعلًا.",
        "INP replaced FID in March 2024. FID measured only the delay before the first interaction; INP measures all interactions until the screen actually updates.",
      ),
      info(
        "الحكم بيتم على الـ **75th percentile** من زيارات حقيقية: يعني 75% من الزيارات لازم تكون Good. ده بيخلي المستخدمين على موبايلات ضعيفة يفرقوا.",
        "Assessment uses the **75th percentile** of real visits: 75% of visits must be Good. Users on weak phones therefore matter.",
      ),
    ]),
    sec('lcp', t('الـ LCP', 'LCP'), [
      diagram(`
        flowchart LR
          A["TTFB: server response"] --> B["Resource load delay"]
          B --> C["Resource load time"]
          C --> D["Element render delay"]
      `),
      p(
        "قسّم الـ LCP لـ 4 أجزاء عشان تعرف تصلح إيه: **TTFB** (السيرفر بطيء؟ → CDN، caching، SSR سريع)، **load delay** (المتصفح اكتشف الصورة متأخر؟ → مش في الـ HTML أو lazy بالغلط)، **load time** (الصورة تقيلة؟ → AVIF/WebP، أحجام مناسبة)، **render delay** (JS أو CSS بيعطّل الرسم؟).",
        "Split LCP into 4 parts to know what to fix: **TTFB** (slow server? → CDN, caching, fast SSR), **load delay** (browser discovered the image late? → not in HTML, or wrongly lazy), **load time** (heavy image? → AVIF/WebP, right sizes), **render delay** (JS or CSS blocking paint?).",
      ),
      code('html', `
        <!-- hero image = LCP element: make it discoverable and high priority -->
        <link rel="preload" as="image" href="/hero.avif" fetchpriority="high" />
        <img src="/hero.avif" width="1200" height="600" alt="Summer sale" fetchpriority="high" />

        <!-- below-the-fold images only -->
        <img src="/p/42.webp" width="400" height="400" alt="Sneakers" loading="lazy" />
      `, {
        notes: [
          [3, '`fetchpriority=high` بيقدّم الصورة على باقي الموارد.', '`fetchpriority=high` puts the image ahead of other resources.'],
          [6, '`loading=lazy` على صورة الـ LCP = غلطة شائعة بتأخرها جدًا.', '`loading=lazy` on the LCP image is a common mistake that delays it badly.'],
        ],
      }),
      mistake(
        "صورة الـ hero بتتحط بـ JavaScript (client-side rendered carousel) أو CSS `background-image` — المتصفح مش بيكتشفها غير بعد تحميل وتشغيل الـ JS/CSS.",
        "Injecting the hero image with JavaScript (client-rendered carousel) or CSS `background-image` — the browser only discovers it after JS/CSS loads and runs.",
      ),
    ]),
    sec('inp', t('الـ INP', 'INP'), [
      p(
        "الـ INP = input delay (الـ main thread كان مشغول) + processing (الـ event handlers بتاعتك) + presentation delay (render و paint). الحلول في [[fe-arch-rendering-optimization]]: long tasks أقل، JS أقل، وإظهار feedback فوري قبل الشغل التقيل.",
        "INP = input delay (main thread was busy) + processing (your event handlers) + presentation delay (render and paint). Fixes live in [[fe-arch-rendering-optimization]]: fewer long tasks, less JS, and immediate feedback before heavy work.",
      ),
      code('javascript', `
        button.addEventListener('click', async () => {
          button.disabled = true;
          spinner.hidden = false;                 // 1. paint feedback first
          await new Promise(r => requestAnimationFrame(() => setTimeout(r)));
          const report = buildHugeReport(data);   // 2. heavy work after the paint
          render(report);
        });
      `, {
        notes: [
          [3, 'التحديث البصري يتعمل الأول عشان المستخدم يحس إن الضغطة اتسجلت.', 'The visual update happens first so the user knows the tap registered.'],
          [4, 'بنستنى frame عشان المتصفح يرسم قبل الشغل التقيل.', 'We wait a frame so the browser paints before the heavy work.'],
        ],
      }),
    ]),
    sec('cls', t('الـ CLS', 'CLS'), [
      ul(
        ["صور و videos و iframes من غير `width`/`height` أو `aspect-ratio`.", "Images, videos and iframes without `width`/`height` or `aspect-ratio`."],
        ["إعلانات أو banners (cookie، \"حمّل التطبيق\") بتتحط فوق المحتوى بعد التحميل.", "Ads or banners (cookie, \"get the app\") inserted above content after load."],
        ["Web fonts بتبدّل الخط بمقاسات مختلفة (FOUT).", "Web fonts swapping in with different metrics (FOUT)."],
        ["محتوى async بيظهر من غير placeholder بنفس الارتفاع.", "Async content appearing without a same-height placeholder."],
      ),
      code('css', `
        img, video { max-width: 100%; height: auto; }          /* with width/height attributes in HTML */
        .embed { aspect-ratio: 16 / 9; }
        .ad-slot { min-height: 250px; }                         /* reserve space */
        @font-face {
          font-family: 'Cairo';
          src: url('/fonts/cairo.woff2') format('woff2');
          font-display: swap;
          size-adjust: 102%;                                    /* match fallback metrics */
        }
        .toast { position: fixed; transform: translateY(0); }   /* overlays do not shift layout */
      `, {
        notes: [
          [3, 'احجز مكان العنصر قبل ما ييجي.', 'Reserve the space before the element arrives.'],
          [8, '`size-adjust` (و `next/font` بيعملها تلقائي) بيقلل القفزة لما الخط يتبدل.', '`size-adjust` (done automatically by `next/font`) reduces the jump when fonts swap.'],
        ],
      }),
      tip(
        "التغييرات اللي بتحصل خلال 500ms من تفاعل المستخدم (زي فتح accordion) مش بتتحسب في الـ CLS.",
        "Shifts within 500ms of a user interaction (like opening an accordion) are excluded from CLS.",
      ),
    ]),
    sec('measure', t('القياس: lab و field', 'Measuring: lab and field'), [
      table(
        ['', 'Lab (Lighthouse, DevTools)', 'Field / RUM (CrUX, web-vitals)'],
        [t('البيانات', 'Data'), t('جهاز واحد، شبكة محاكاة', 'One device, simulated network'), t('مستخدمين حقيقيين', 'Real users')],
        ['INP', t('مش متاح (مفيش تفاعل حقيقي) — TBT كبديل', 'Not available (no real interaction) — TBT as proxy'), t('متاح', 'Available')],
        [t('الاستخدام', 'Use'), t('debugging قبل الـ deploy', 'Debugging before deploy'), t('الحقيقة اللي Google بتشوفها', 'The truth Google sees')],
      ),
      code('typescript', `
        import { onLCP, onINP, onCLS } from 'web-vitals/attribution';

        function send(metric) {
          navigator.sendBeacon('/analytics/vitals', JSON.stringify({
            name: metric.name, value: metric.value, rating: metric.rating,
            page: location.pathname, target: metric.attribution?.interactionTarget ?? metric.attribution?.element,
          }));
        }
        onLCP(send); onINP(send); onCLS(send);
      `, {
        notes: [
          [1, 'نسخة الـ attribution بتقولك **أنهي** عنصر أو تفاعل سبب المشكلة.', 'The attribution build tells you **which** element or interaction caused the problem.'],
          [4, '`sendBeacon` بيوصل حتى لو المستخدم قفل الصفحة.', '`sendBeacon` delivers even if the user closes the page.'],
        ],
      }),
      warn(
        "Lighthouse 100 على MacBook مش معناه إن المستخدمين مبسوطين. ابص على CrUX / Search Console و RUM بتاعك، وجرب على Moto G أو throttling 4x CPU.",
        "Lighthouse 100 on a MacBook does not mean users are happy. Check CrUX / Search Console and your own RUM, and test on a Moto G or with 4x CPU throttling.",
      ),
      best(
        "اعمل dashboard للـ p75 لكل page type (home، product، checkout) وربطه بالـ releases — كده تعرف أنهي deploy بوّظ الأداء.",
        "Build a p75 dashboard per page type (home, product, checkout) tied to releases — so you know which deploy regressed performance.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('حد الـ Good للـ INP؟', 'The "Good" threshold for INP?'),
      options: ['≤ 200ms', '≤ 100ms', '≤ 2.5s'],
      answer: 0,
      explanation: t('200ms أو أقل عند الـ p75.', '200ms or less at p75.'),
      difficulty: 'beginner',
    },
    {
      q: t('صورة الـ hero عليها `loading="lazy"`. إيه اللي هيتأثر؟', 'The hero image has `loading="lazy"`. What suffers?'),
      options: ['LCP', 'CLS', 'INP'],
      answer: 0,
      explanation: t('التحميل بيتأخر لحد ما الـ layout يتحسب.', 'Loading is delayed until layout is computed.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه Lighthouse ما بيديش INP؟', 'Why does Lighthouse not report INP?'),
      options: [t('مفيش تفاعل مستخدم حقيقي', 'There is no real user interaction'), t('INP اتلغى', 'INP was removed'), t('بيحتاج HTTPS', 'It requires HTTPS')],
      answer: 0,
      explanation: t('بيستخدم TBT كمؤشر بديل.', 'It uses TBT as a proxy.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('شخّص صفحة منتج', 'Diagnose a product page'),
      difficulty: 'intermediate',
      requirements: [
        t('LCP = 4.8s (TTFB 0.4s، load delay 2.9s)، CLS = 0.31 بسبب صور المنتجات المقترحة وبانر الكوكيز', 'LCP = 4.8s (TTFB 0.4s, load delay 2.9s), CLS = 0.31 from suggested-product images and a cookie banner'),
        t('اكتب خطة الإصلاح', 'Write the fix plan'),
      ],
      solution: {
        lang: 'text',
        code: `LCP (load delay 2.9s => image discovered late):
- Render the main product image in server HTML (not via client JS carousel).
- Remove loading="lazy" from it; add fetchpriority="high" (+ preload if needed).
- Serve AVIF/WebP with srcset/sizes so mobile gets ~400px not 1600px.

CLS 0.31:
- Add width/height (or aspect-ratio) to suggested-product images and skeletons.
- Make the cookie banner position: fixed at the bottom (overlay, no push-down).
- Verify font swap with size-adjust / next/font.

Verify: RUM p75 after release, attribution build of web-vitals.`,
      },
      explanation: t(
        'الـ load delay الكبير معناه إن المشكلة في اكتشاف الصورة مش السيرفر. الـ CLS سببه مساحات مش محجوزة وعناصر بتتحط في الـ flow.',
        'A large load delay points to late discovery, not the server. CLS stems from unreserved space and elements injected into the flow.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ Core Web Vitals وإزاي تحسن كل واحد.', 'Explain the Core Web Vitals and how to improve each.'),
      a: t(
        "LCP (≤2.5s): TTFB أسرع، اكتشاف بدري لعنصر الـ LCP مع `fetchpriority`، صور أخف، وتقليل الـ render-blocking. INP (≤200ms): long tasks أقل، JS أقل، feedback فوري، yield و workers. CLS (≤0.1): أبعاد للصور، حجز مساحة للمحتوى الديناميكي، overlays ثابتة، وضبط الخطوط. وبقيس بـ RUM عند p75.",
        "LCP (≤2.5s): faster TTFB, early discovery of the LCP element with `fetchpriority`, lighter images, less render-blocking. INP (≤200ms): fewer long tasks, less JS, immediate feedback, yielding and workers. CLS (≤0.1): image dimensions, reserved space for dynamic content, fixed overlays, tuned fonts. I measure with RUM at p75.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('Lighthouse بيقول 95 بس Search Console بيقول INP poor. ليه؟', 'Lighthouse says 95 but Search Console shows poor INP. Why?'),
      a: t(
        "Lighthouse lab على جهاز قوي ومن غير تفاعل. الـ field data من مستخدمين حقيقيين على أجهزة أضعف وبيتفاعلوا مع الصفحة بعد التحميل (filters، menus). لازم RUM بـ attribution عشان أعرف أنهي تفاعل بطيء.",
        "Lighthouse is lab data on a strong machine without interactions. Field data comes from real users on weaker devices interacting after load (filters, menus). I need RUM with attribution to find the slow interaction.",
      ),
      level: 'advanced',
      kind: 'debugging',
    },
  ],
  related: ['fe-arch-bundle-optimization', 'fe-arch-rendering-optimization', 'fe-arch-accessibility-seo', 'responsive', 'nextjs'],
  realWorld: [
    t('مواقع e-commerce بتلاقي علاقة مباشرة بين LCP أسرع ومعدل شراء أعلى.', 'E-commerce sites find a direct link between faster LCP and higher conversion.'),
    t('Search Console بيعرض تقرير Core Web Vitals لكل مجموعة صفحات.', 'Search Console reports Core Web Vitals per page group.'),
  ],
};

export default lesson;
