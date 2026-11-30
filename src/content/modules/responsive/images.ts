import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'responsive-images',
  title: t('الصور الـ Responsive: srcset و sizes و picture', 'Responsive Images: srcset, sizes and picture'),
  summary: t(
    'إزاي تخلي المتصفح يحمّل أنسب صورة لكل شاشة وكثافة pixels بـ `srcset` و `sizes`، تعمل art direction وصيغ حديثة بـ `<picture>`، وتمنع الـ layout shift بـ `width`/`height` و `aspect-ratio`.',
    'Let the browser download the best image for each screen and pixel density with `srcset` and `sizes`, do art direction and modern formats with `<picture>`, and prevent layout shift with `width`/`height` and `aspect-ratio`.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  prerequisites: ['responsive-fundamentals', 'html'],
  objectives: [
    t('تفرّق بين مشكلة الـ resolution switching ومشكلة الـ art direction', 'Distinguish the resolution-switching problem from art direction'),
    t('تكتب `srcset` بـ `x` descriptors و `w` descriptors صح', 'Write `srcset` with `x` and `w` descriptors correctly'),
    t('تحسب `sizes` من الـ layout الحقيقي', 'Derive `sizes` from the real layout'),
    t('تستخدم `<picture>` للـ art direction ولصيغ AVIF/WebP', 'Use `<picture>` for art direction and AVIF/WebP formats'),
    t('تمنع CLS وتحسّن LCP بـ `width`/`height` و `loading` و `fetchpriority`', 'Prevent CLS and improve LCP with `width`/`height`, `loading` and `fetchpriority`'),
  ],
  sections: [
    sec('problem', t('المشكلة: صورة واحدة مش كفاية', 'The problem: one image is not enough'), [
      p(
        "`img { max-width: 100% }` بيخلي الصورة **تبان** صح على كل الشاشات، بس مش بيحل مشكلة **التحميل**. لو الصورة الأصلية 2400px عرض و 900KB، الموبايل اللي بيعرضها في 360 CSS px هيحمّل الـ 900KB كلهم على 4G — وده أكبر سبب لبطء الـ LCP. وفي الناحية التانية، لو بعت صورة 400px، هتبان مشوشة على شاشة retina (DPR 3) محتاجة 1200 pixel حقيقي.",
        "`img { max-width: 100% }` makes an image **look** right on every screen but does not solve **downloading**. If the original is 2400px wide and 900KB, a phone showing it at 360 CSS px still downloads all 900KB over 4G — a leading cause of slow LCP. Conversely, a 400px image looks blurry on a retina screen (DPR 3) that needs 1200 physical pixels.",
      ),
      table(
        [t('المشكلة', 'Problem'), t('المثال', 'Example'), t('الحل', 'Solution')],
        [t('Resolution switching', 'Resolution switching'), t('نفس الصورة بمقاسات مختلفة حسب الشاشة والـ DPR', 'Same image at different sizes for screen width and DPR'), '`srcset` + `sizes`'],
        [t('Art direction', 'Art direction'), t('صورة مقصوصة (crop) مختلفة على الموبايل', 'A different crop on mobile'), '`<picture>` + `<source media>`'],
        [t('Format switching', 'Format switching'), t('AVIF للي بيدعمه، JPEG للباقي', 'AVIF where supported, JPEG otherwise'), '`<picture>` + `<source type>`'],
      ),
      info('الفكرة الأساسية: أنت بتدي المتصفح **معلومات** (المقاسات المتاحة + الصورة هتتعرض بعرض قد إيه)، و**هو** اللي بيختار، لأنه عارف الـ DPR وسرعة الشبكة والـ cache وإعداد توفير البيانات.', 'The key idea: you give the browser **information** (available sizes and how wide the image will display), and **it** chooses, because it knows the DPR, network speed, cache and data-saver settings.'),
    ]),
    sec('x-descriptors', t('`srcset` بالـ `x` descriptors — صور ثابتة العرض', '`srcset` with `x` descriptors — fixed-width images'), [
      p(
        "لو الصورة بتتعرض بعرض **ثابت** مهما الشاشة كبرت (logo، avatar 48px)، كل اللي يفرق هو الـ pixel density. استخدم `1x`، `2x`، `3x`.",
        "When an image displays at a **fixed** width regardless of screen size (a logo, a 48px avatar), only pixel density matters. Use `1x`, `2x`, `3x`.",
      ),
      code('html', `
        <img
          src="avatar-48.jpg"
          srcset="avatar-48.jpg 1x, avatar-96.jpg 2x, avatar-144.jpg 3x"
          width="48" height="48"
          alt="صورة أحمد">
      `, {
        notes: [
          [2, '`src` fallback للمتصفحات القديمة جداً، وكمان بيعتبر `1x` لو مش مذكور.', '`src` is the fallback for very old browsers and counts as `1x` if not listed.'],
          [3, 'موبايل DPR 3 هياخد `avatar-144.jpg`، ولابتوب عادي هياخد الـ 48.', 'A DPR-3 phone picks `avatar-144.jpg`; a standard laptop picks the 48px one.'],
          [4, 'الأبعاد بتمنع الـ layout shift — هنرجعلها.', 'Dimensions prevent layout shift — more on that below.'],
        ],
      }),
    ]),
    sec('w-descriptors', t('`srcset` بالـ `w` descriptors و `sizes` — الحالة الأشهر', '`srcset` with `w` descriptors and `sizes` — the common case'), [
      p(
        "أغلب الصور في المواقع (hero، صور منتجات في grid، صور مقالات) عرضها **بيتغير** مع الـ layout. هنا بتوصف كل ملف بعرضه الحقيقي بالـ pixels (`800w`)، وبتقول للمتصفح في `sizes` الصورة هتتعرض بعرض قد إيه. المتصفح بيحسب: `عرض العرض × DPR` ويختار أصغر ملف يكفي.",
        "Most site images (heroes, product grids, article images) change width with the layout. Describe each file by its real pixel width (`800w`) and tell the browser in `sizes` how wide the image will be displayed. The browser computes `display width × DPR` and picks the smallest file that is large enough.",
      ),
      code('html', `
        <img
          src="shoe-800.jpg"
          srcset="shoe-400.jpg 400w,
                  shoe-800.jpg 800w,
                  shoe-1200.jpg 1200w,
                  shoe-1600.jpg 1600w"
          sizes="(width >= 64rem) 25vw,
                 (width >= 40rem) 50vw,
                 100vw"
          width="1600" height="1200"
          alt="حذاء رياضي أبيض">
      `, {
        notes: [
          ['3-6', '`w` = العرض الحقيقي للملف بالـ pixels، مش CSS px.', '`w` is the file\'s intrinsic width in pixels, not CSS px.'],
          ['7-9', 'الـ conditions بتتقرا بالترتيب وأول واحدة تنطبق بتكسب. الأخيرة من غير condition = default.', 'Conditions are evaluated in order; the first match wins. The last one without a condition is the default.'],
          [7, 'على desktop الـ grid 4 أعمدة فالصورة ربع الشاشة.', 'On desktop the grid has four columns, so the image is a quarter of the viewport.'],
          [10, 'الـ `width`/`height` هنا للـ aspect ratio (4:3)، والـ CSS هو اللي بيحدد العرض الفعلي.', '`width`/`height` here convey the 4:3 aspect ratio; CSS controls the actual rendered width.'],
        ],
      }),
      h('المتصفح بيختار إزاي — مثال بالأرقام', 'How the browser chooses — worked example'),
      diagram(t(`
        flowchart TD
          A["موبايل: viewport 390px و DPR 3"] --> B["sizes: مفيش condition اتحققت يبقى 100vw = 390px"]
          B --> C["المطلوب = 390 × 3 = 1170 pixel"]
          C --> D["أصغر ملف بيغطي 1170 = shoe-1200.jpg"]
          E["Desktop: viewport 1440px و DPR 1"] --> F["sizes: width >= 64rem يبقى 25vw = 360px"]
          F --> G["المطلوب = 360 × 1 = 360 pixel"]
          G --> H["shoe-400.jpg"]
      `, `
        flowchart TD
          A["Phone: 390px viewport, DPR 3"] --> B["sizes: no condition matches, so 100vw = 390px"]
          B --> C["Needed = 390 × 3 = 1170 px"]
          C --> D["Smallest file covering 1170 = shoe-1200.jpg"]
          E["Desktop: 1440px viewport, DPR 1"] --> F["sizes: width >= 64rem, so 25vw = 360px"]
          F --> G["Needed = 360 × 1 = 360 px"]
          G --> H["shoe-400.jpg"]
      `)),
      p(
        "لاحظ المفارقة: الـ desktop الكبير حمّل أصغر صورة لأنها بتتعرض صغيرة في grid، والموبايل حمّل صورة أكبر عشان الـ DPR. ده بالظبط ليه `sizes` مهم — من غيره المتصفح بيفترض `100vw` ويحمّل صورة 1600 على الـ desktop.",
        "Notice the irony: the large desktop downloaded the smallest image because it displays small in a grid, while the phone needed a bigger file because of its DPR. That is exactly why `sizes` matters — without it the browser assumes `100vw` and downloads the 1600px file on desktop.",
      ),
      warn('ليه المتصفح محتاج `sizes` أصلاً وهو عنده الـ CSS؟ لأن الـ preload scanner بيبدأ يحمّل الصور **قبل** ما الـ CSS يتحمّل ويتعمل layout. `sizes` هو الـ hint اللي بيخليه يقرر بدري.', 'Why does the browser need `sizes` when it has the CSS? Because the preload scanner starts fetching images **before** CSS has loaded and layout has run. `sizes` is the hint that lets it decide early.'),
      version('`sizes="auto"` مع `loading="lazy"` بيخلي المتصفح يستخدم العرض الحقيقي من الـ layout (لأن الصورة lazy أصلاً فالـ layout بيبقى جاهز). مدعوم في Chromium 126+ ولسه مش في كل المتصفحات، فحط fallback: `sizes="auto, (width >= 40rem) 50vw, 100vw"`.', '`sizes="auto"` with `loading="lazy"` lets the browser use the real layout width (lazy images wait for layout anyway). Supported in Chromium 126+ but not yet everywhere, so add a fallback: `sizes="auto, (width >= 40rem) 50vw, 100vw"`.'),
      mistake('`w` descriptors من غير `sizes` — المتصفح بيفترض `100vw` فبيحمّل أكبر من اللازم.', 'Using `w` descriptors without `sizes` — the browser assumes `100vw` and over-downloads.'),
      mistake('تخلط `x` و `w` في نفس الـ `srcset` — ده invalid والمتصفح بيتجاهل الـ attribute.', 'Mixing `x` and `w` in one `srcset` — it is invalid and the browser ignores it.'),
    ]),
    sec('picture', t('`<picture>`: art direction والصيغ الحديثة', '`<picture>`: art direction and modern formats'), [
      p(
        "`<picture>` بيلف `<img>` واحد ومعاه `<source>` واحد أو أكتر. المتصفح بيمشي على الـ sources بالترتيب، وأول واحد ينطبق (`media` و `type`) بيستخدم الـ `srcset` بتاعه **جوه الـ `<img>`**. الـ `<img>` نفسه لازم يكون موجود — هو اللي بيتعرض، وعليه الـ `alt` والـ CSS والـ events.",
        "`<picture>` wraps exactly one `<img>` plus one or more `<source>` elements. The browser checks sources in order, and the first whose `media` and `type` match supplies its `srcset` **to the `<img>`**. The `<img>` is mandatory — it is what renders and it carries `alt`, CSS and events.",
      ),
      h('Art direction', 'Art direction'),
      code('html', `
        <picture>
          <source media="(width >= 64rem)"
                  srcset="hero-wide-1600.jpg 1600w, hero-wide-2400.jpg 2400w"
                  sizes="100vw">
          <source media="(width >= 40rem)"
                  srcset="hero-medium-1000.jpg 1000w, hero-medium-1500.jpg 1500w"
                  sizes="100vw">
          <img src="hero-square-800.jpg"
               srcset="hero-square-500.jpg 500w, hero-square-800.jpg 800w, hero-square-1200.jpg 1200w"
               sizes="100vw"
               width="800" height="800"
               alt="فريق العمل في المكتب">
        </picture>
      `, {
        notes: [
          ['2-4', 'Desktop: صورة بانوراما عريضة 21:9.', 'Desktop: a wide 21:9 panorama crop.'],
          ['8-12', 'الموبايل: crop مربع مركّز على الوشوش. الـ `<img>` هو الـ default.', 'Mobile: a square crop focused on faces. The `<img>` is the default.'],
          [2, 'هنا `media` **أمر** للمتصفح (لازم يلتزم)، عكس `sizes` اللي hint.', 'Here `media` is a **command** the browser must obey, unlike `sizes`, which is a hint.'],
        ],
      }),
      h('Format switching', 'Format switching'),
      code('html', `
        <picture>
          <source type="image/avif" srcset="card-400.avif 400w, card-800.avif 800w" sizes="(width >= 40rem) 50vw, 100vw">
          <source type="image/webp" srcset="card-400.webp 400w, card-800.webp 800w" sizes="(width >= 40rem) 50vw, 100vw">
          <img src="card-800.jpg" srcset="card-400.jpg 400w, card-800.jpg 800w"
               sizes="(width >= 40rem) 50vw, 100vw" width="800" height="600" alt="..." loading="lazy">
        </picture>
      `, {
        notes: [
          [2, 'AVIF أصغر ~50% من JPEG بنفس الجودة. حطه الأول.', 'AVIF is ~50% smaller than JPEG at equal quality. List it first.'],
          [4, 'JPEG fallback لأي متصفح مش بيدعم الاتنين.', 'JPEG fallback for browsers supporting neither.'],
        ],
      }),
      table(
        [t('الصيغة', 'Format'), t('الحجم مقارنة بـ JPEG', 'Size vs JPEG'), t('شفافية', 'Transparency'), t('الدعم', 'Support')],
        ['JPEG', '100%', t('لأ', 'No'), t('الكل', 'All')],
        ['WebP', '~70%', t('أيوه', 'Yes'), t('الكل (2020+)', 'All (2020+)')],
        ['AVIF', '~50%', t('أيوه', 'Yes'), t('الكل (2024+)', 'All (2024+)')],
        ['SVG', t('vector', 'Vector'), t('أيوه', 'Yes'), t('أيقونات ولوجوهات', 'Icons and logos')],
      ),
      tip('لو الـ CDN بتاعك (Cloudinary، imgix، Cloudflare Images، Next.js Image) بيعمل content negotiation على الـ `Accept` header، ممكن تستغنى عن `<source type>` وتخلي السيرفر يبعت AVIF تلقائي.', 'If your CDN (Cloudinary, imgix, Cloudflare Images, Next.js Image) negotiates on the `Accept` header, you can drop `<source type>` and let the server send AVIF automatically.'),
    ]),
    sec('performance', t('الأداء: CLS و LCP و lazy loading', 'Performance: CLS, LCP and lazy loading'), [
      p(
        "**CLS (Cumulative Layout Shift)**: لو الصورة ملهاش أبعاد، المتصفح بيحجز لها 0px، ولما تتحمّل بتزق كل اللي تحتها — والمستخدم يدوس على زرار غلط. الحل بسيط: حط `width` و `height` في الـ HTML. المتصفح بيستخدمهم يحسب `aspect-ratio` تلقائي، ومع `max-width: 100%; height: auto` الصورة بتبقى responsive وبتحجز مكانها الصح.",
        "**CLS (Cumulative Layout Shift)**: an image without dimensions reserves 0px; when it loads it pushes everything below down — and users tap the wrong button. The fix is simple: put `width` and `height` in the HTML. The browser derives an automatic `aspect-ratio`, and with `max-width: 100%; height: auto` the image stays responsive while reserving the right space.",
      ),
      code('css', `
        img { max-width: 100%; height: auto; }

        .thumb {
          width: 100%;
          aspect-ratio: 1;
          object-fit: cover;
          object-position: center top;
        }
      `, {
        notes: [
          [1, '`height: auto` ضروري — وإلا الـ `height` attribute هيثبت الارتفاع والصورة تتمط.', '`height: auto` is essential — otherwise the `height` attribute fixes the height and the image stretches.'],
          ['5-7', 'crop مربع موحد للـ thumbnails من غير ما الصورة تتشوه. `object-position` بيحدد أنهي جزء يفضل ظاهر.', 'A uniform square crop for thumbnails without distortion. `object-position` picks which part stays visible.'],
        ],
      }),
      code('html', `
        <!-- Hero above the fold: load ASAP -->
        <img src="hero.jpg" srcset="..." sizes="100vw" width="1600" height="900"
             fetchpriority="high" alt="...">

        <!-- Below the fold: lazy -->
        <img src="review.jpg" srcset="..." sizes="..." width="600" height="400"
             loading="lazy" decoding="async" alt="...">
      `, {
        notes: [
          [3, '`fetchpriority="high"` بيقول للمتصفح إن دي صورة الـ LCP غالباً — حمّلها قبل الباقي.', '`fetchpriority="high"` tells the browser this is likely the LCP image — fetch it first.'],
          [7, '`loading="lazy"` بيأجل التحميل لحد ما الصورة تقرب من الـ viewport.', '`loading="lazy"` defers fetching until the image nears the viewport.'],
        ],
      }),
      mistake('`loading="lazy"` على صورة الـ hero — بتأخر الـ LCP لأن المتصفح بيستنى الـ layout عشان يعرف إنها ظاهرة.', '`loading="lazy"` on the hero image — it delays LCP because the browser waits for layout to know the image is visible.'),
      mistake('صور خلفية مهمة في CSS (`background-image`) — الـ preload scanner مش بيشوفها، ومفيش `alt`. لو الصورة محتوى، استخدم `<img>`. لو لازم background، استخدم `image-set()`.', 'Important images as CSS `background-image` — the preload scanner cannot see them and there is no `alt`. If the image is content, use `<img>`. If it must be a background, use `image-set()`.'),
      code('css', `
        .banner {
          background-image: image-set(
            url("banner.avif") type("image/avif") 1x,
            url("banner@2x.avif") type("image/avif") 2x,
            url("banner.jpg") 1x
          );
        }
      `),
    ]),
    sec('workflow', t('Workflow عملي', 'A practical workflow'), [
      ol(
        ["حدد الـ layout: الصورة بتتعرض بعرض قد إيه عند كل breakpoint؟ ده الـ `sizes`.", "Decide the layout: how wide is the image at each breakpoint? That is your `sizes`."],
        ["اختار 4–6 عروض بين أصغر عرض × 1 وأكبر عرض × 2 (أغلب المتصفحات بتقف عند 2x عملياً).", "Pick 4–6 widths spanning smallest display × 1 to largest display × 2 (2x is the practical ceiling)."],
        ["ولّدهم أوتوماتيك في الـ build (sharp، `vite-imagetools`) أو من CDN بـ URL params.", "Generate them automatically at build time (sharp, `vite-imagetools`) or from a CDN via URL params."],
        ["AVIF + WebP + JPEG fallback، أو content negotiation من الـ CDN.", "AVIF + WebP + JPEG fallback, or CDN content negotiation."],
        ["`width`/`height` دايماً، `fetchpriority=\"high\"` للـ LCP، `loading=\"lazy\"` للباقي.", "Always `width`/`height`, `fetchpriority=\"high\"` for LCP, `loading=\"lazy\"` for the rest."],
        ["اتأكد في DevTools > Network: اعمل filter على Img وبص على العمود Size مع device mode و DPR مختلف.", "Verify in DevTools > Network: filter by Img and check the Size column in device mode with different DPRs."],
      ),
      code('javascript', `
        // Quick check in the console: which file did the browser pick?
        document.querySelectorAll('img').forEach((img) => {
          console.log(img.currentSrc.split('/').pop(), img.clientWidth + 'css px', img.naturalWidth + 'px file');
        });
      `, {
        notes: [[3, '`currentSrc` = الملف اللي اتختار فعلاً من الـ `srcset`.', '`currentSrc` is the file actually selected from `srcset`.']],
        output: 'shoe-1200.jpg 390css px 1200px file',
      }),
      best('Angular عنده `NgOptimizedImage` و Next.js عنده `<Image>` — بيولّدوا `srcset` و `sizes` وبيفرضوا `width`/`height` وبيحذّروك لو صورة الـ LCP lazy.', 'Angular has `NgOptimizedImage` and Next.js has `<Image>` — they generate `srcset`/`sizes`, enforce `width`/`height`, and warn if the LCP image is lazy.'),
      best('`alt` بيوصف المحتوى، مش \"صورة\". صور الزينة `alt=\"\"`.', '`alt` describes the content, not \"image\". Decorative images get `alt=\"\"`.'),
    ]),
  ],
  quiz: [
    {
      q: t('موبايل viewport 400px و DPR 2، و `sizes="100vw"`، و `srcset` فيه 400w و 800w و 1200w. هيحمّل أنهي ملف غالباً؟', 'A phone with a 400px viewport and DPR 2, `sizes="100vw"`, and `srcset` with 400w, 800w and 1200w. Which file is most likely downloaded?'),
      options: ['400w', '800w', '1200w', t('الـ `src`', 'The `src`')],
      answer: 1,
      explanation: t('400 × 2 = 800 pixel مطلوبين، و 800w بيغطيهم بالظبط.', '400 × 2 = 800 pixels needed, and 800w covers that exactly.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إمتى تستخدم `<picture>` بدل `<img srcset>`؟', 'When should you use `<picture>` instead of `<img srcset>`?'),
      options: [t('دايماً', 'Always'), t('للـ art direction (crop مختلف) أو لاختيار الصيغة', 'For art direction (different crops) or format selection'), t('للصور الصغيرة بس', 'Only for small images'), t('عشان الـ lazy loading', 'For lazy loading')],
      answer: 1,
      explanation: t('لو بس نفس الصورة بمقاسات مختلفة، `srcset` + `sizes` كفاية ويدي المتصفح حرية الاختيار.', 'For the same image at different sizes, `srcset` + `sizes` suffices and leaves the browser free to choose.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه بنحط `width` و `height` على `<img>` responsive؟', 'Why put `width` and `height` on a responsive `<img>`?'),
      options: [t('عشان نثبّت حجمها', 'To fix its size'), t('عشان المتصفح يحسب aspect ratio ويحجز المكان فيقل الـ CLS', 'So the browser derives an aspect ratio and reserves space, reducing CLS'), t('مطلوبين للـ SEO', 'Required for SEO'), t('عشان `srcset` يشتغل', 'So that `srcset` works')],
      answer: 1,
      explanation: t('مع `height: auto` في CSS الصورة لسه responsive، بس المكان محجوز من الأول.', 'With `height: auto` in CSS the image remains responsive, but its space is reserved up front.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه الغلط في `<img srcset="a.jpg 1x, b.jpg 800w">`؟', 'What is wrong with `<img srcset="a.jpg 1x, b.jpg 800w">`?'),
      options: [t('مفيش غلط', 'Nothing'), t('خلط `x` و `w` descriptors — invalid', 'Mixing `x` and `w` descriptors is invalid'), t('لازم 3 ملفات على الأقل', 'At least three files are required'), t('لازم `.webp`', 'Must be `.webp`')],
      answer: 1,
      explanation: t('الـ `srcset` الواحد لازم يكون كله `x` أو كله `w`.', 'A single `srcset` must use only `x` or only `w` descriptors.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صور منتجات في grid', 'Product images in a grid'),
      difficulty: 'intermediate',
      requirements: [
        t('Grid: عمود واحد تحت 40rem، عمودين لحد 64rem، و 3 أعمدة فوق كده، داخل container أقصاه 72rem', 'Grid: one column below 40rem, two up to 64rem, three above, inside a container capped at 72rem'),
        t('الصور متاحة بعروض 360، 720، 1080، 1440 بصيغ AVIF و JPEG', 'Images exist at 360, 720, 1080 and 1440 widths in AVIF and JPEG'),
        t('اكتب الـ markup لصورة منتج واحدة بـ `sizes` دقيقة ومن غير CLS', 'Write the markup for one product image with accurate `sizes` and no CLS'),
      ],
      hints: [t('فوق 72rem الصورة عرضها ثابت تقريباً: 72rem ÷ 3', 'Above 72rem the image is roughly fixed: 72rem ÷ 3'), t('`sizes` بيقبل `calc()`', '`sizes` accepts `calc()`')],
      solution: {
        lang: 'html',
        code: `<picture>
  <source type="image/avif"
          srcset="p-360.avif 360w, p-720.avif 720w, p-1080.avif 1080w, p-1440.avif 1440w"
          sizes="(width >= 72rem) 24rem,
                 (width >= 64rem) calc((100vw - 2rem) / 3),
                 (width >= 40rem) calc((100vw - 2rem) / 2),
                 calc(100vw - 2rem)">
  <img src="p-720.jpg"
       srcset="p-360.jpg 360w, p-720.jpg 720w, p-1080.jpg 1080w, p-1440.jpg 1440w"
       sizes="(width >= 72rem) 24rem,
              (width >= 64rem) calc((100vw - 2rem) / 3),
              (width >= 40rem) calc((100vw - 2rem) / 2),
              calc(100vw - 2rem)"
       width="1440" height="1440" loading="lazy" decoding="async"
       alt="Wireless headphones, matte black">
</picture>`,
      },
      explanation: t('الـ `sizes` بيعكس الـ layout بالظبط (مع تجاهل الـ gap البسيط). الـ AVIF source بيكرر نفس الـ `sizes` لأن كل `<source>` محتاج بتاعه. الأبعاد المربعة بتحجز المكان، و lazy لأن الـ grid غالباً تحت الـ fold.', '`sizes` mirrors the layout (ignoring the small gap). The AVIF source repeats `sizes` because each `<source>` needs its own. Square dimensions reserve space, and lazy loading suits a grid that is usually below the fold.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الفرق بين `srcset` بالـ `w` و `sizes` وبين `<picture>` و `media`.', 'Explain the difference between `srcset` with `w` plus `sizes`, and `<picture>` with `media`.'),
      a: t(
        '`srcset`/`sizes` للـ resolution switching: نفس الصورة بمقاسات مختلفة، وأنا بدي المتصفح hints وهو اللي بيختار حسب الـ DPR والشبكة والـ cache. `<picture>` + `<source media>` للـ art direction: صور مختلفة فعلاً (crop مختلف)، والـ `media` أمر لازم المتصفح يلتزم بيه. و `<source type>` لاختيار الصيغة (AVIF/WebP).',
        '`srcset`/`sizes` handle resolution switching: the same image at different sizes, where I give hints and the browser chooses based on DPR, network and cache. `<picture>` with `<source media>` handles art direction: genuinely different images (different crops), and `media` is a command the browser must follow. `<source type>` selects formats (AVIF/WebP).',
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('ليه المتصفح محتاج `sizes` وعنده الـ CSS؟', 'Why does the browser need `sizes` when it has the CSS?')],
      mistakes: [t('تفتكر إن `sizes` بيغير حجم عرض الصورة', 'Believing `sizes` changes the displayed size of the image')],
    },
    {
      q: t('صفحة منتج الـ LCP بتاعها 4.5 ثانية على الموبايل والصورة الرئيسية هي السبب. هتعمل إيه؟', 'A product page has a 4.5s mobile LCP caused by the main image. What do you do?'),
      a: t(
        'أتأكد إنها `<img>` مش CSS background، وإنها مش `loading="lazy"`. أضيف `fetchpriority="high"`، و `srcset`/`sizes` صح عشان الموبايل ميحمّلش 2400px، وصيغة AVIF/WebP، وأتأكد إنها من نفس الـ origin أو عليها `preconnect`. لو الصورة جاية من JS (client-rendered)، أخليها في الـ HTML الأولي (SSR) أو أعمل `<link rel=\"preload\" as=\"image\" imagesrcset imagesizes>`.',
        'Make sure it is an `<img>`, not a CSS background, and not `loading="lazy"`. Add `fetchpriority="high"`, correct `srcset`/`sizes` so mobile does not download 2400px, use AVIF/WebP, and serve from the same origin or add `preconnect`. If JS injects the image (client rendering), put it in the initial HTML (SSR) or add `<link rel=\"preload\" as=\"image\" imagesrcset imagesizes>`.',
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['responsive-fundamentals', 'responsive-layouts', 'html', 'performance'],
  realWorld: [
    t('مواقع التجارة الإلكترونية زي Amazon و Noon بتقدم كل صورة منتج بـ 5–8 مقاسات وصيغ حديثة من CDN.', 'E-commerce sites like Amazon and Noon serve every product image at 5–8 sizes in modern formats from a CDN.'),
    t('الـ hero images في الـ landing pages بتستخدم `<picture>` لـ crop عمودي على الموبايل وعريض على الـ desktop.', 'Landing-page hero images use `<picture>` for a portrait crop on mobile and a wide crop on desktop.'),
  ],
};

export default lesson;
