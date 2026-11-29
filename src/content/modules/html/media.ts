import { t, p, h, code, diagram, table, tip, info, warn, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const htmlMediaLessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 4
  {
    id: 'html-images-media',
    title: t('الصور والصوت والفيديو والـ iframes', 'Images, Audio, Video and iframes'),
    summary: t(
      'إزاي تحط صور بـ `alt` صح، وتحجز مساحتها عشان الـ layout ميتنططش، وتشغل audio و video، وتعمل embed لصفحات تانية بـ iframe بأمان.',
      'How to add images with correct `alt`, reserve their space so the layout does not jump, play audio and video, and safely embed other pages with iframes.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    prerequisites: ['html-text-content'],
    objectives: [
      t('تكتب `<img>` بـ `alt` و `width`/`height` و `loading` صح', 'Write `<img>` with proper `alt`, `width`/`height` and `loading`'),
      t('تعرف إمتى الـ alt يبقى فاضي وإمتى لازم يوصف', 'Know when `alt` should be empty and when it must describe'),
      t('تستخدم `<figure>` و `<figcaption>`', 'Use `<figure>` and `<figcaption>`'),
      t('تشغل audio و video بـ multiple sources و captions', 'Play audio and video with multiple sources and captions'),
      t('تعمل embed بـ iframe وتأمّنه بـ `sandbox` و `allow`', 'Embed with iframes and lock them down with `sandbox` and `allow`'),
    ],
    sections: [
      sec('img', t('الـ img element', 'The img element'), [
        p(
          "بص، الـ `<img>` void element — ملوش closing tag. أهم 2 attributes: `src` (مسار الصورة) و `alt` (النص البديل). المتصفح بيبدأ يحمل الصورة أول ما الـ parser يقابلها، لكن مش بيستناها عشان يكمل الصفحة.",
          '`<img>` is a void element — it has no closing tag. The two essential attributes are `src` (image path) and `alt` (alternative text). The browser starts downloading as soon as the parser sees it, but does not block the rest of the page on it.',
        ),
        code('html', `
          <img
            src="/images/koshary.jpg"
            alt="طبق كشري عليه صلصة ودقة وبصل مقرمش"
            width="800"
            height="600"
            loading="lazy"
            decoding="async">
        `, {
          notes: [
            [2, 'مسار نسبي من الـ root بتاع الموقع. ممكن يبقى URL كامل.', 'A root-relative path. Can also be an absolute URL.'],
            [3, 'الـ alt بيوصف **معنى** الصورة في السياق ده، مش "صورة لـ...".', 'alt describes the image\'s **meaning** in this context, not "image of…".'],
            ['4-5', 'المقاسات الأصلية: المتصفح بيحسب الـ aspect ratio ويحجز المساحة قبل ما الصورة توصل — ده بيمنع الـ CLS.', 'Intrinsic size: the browser derives the aspect ratio and reserves space before the image arrives — this prevents CLS.'],
            [6, '`lazy` = متحملهاش غير لما تقرب من الشاشة. متستخدموش على صورة الـ hero.', '`lazy` = only fetch when near the viewport. Never use it on the hero image.'],
            [7, 'بيسمح للمتصفح يفك الصورة off the main thread.', 'Lets the browser decode the image off the main thread.'],
          ],
        }),
        h('الـ alt: أهم attribute في الصورة', 'alt: the most important image attribute'),
        table(
          [t('نوع الصورة', 'Image type'), t('الـ alt الصح', 'Correct alt'), t('مثال', 'Example')],
          [t('صورة فيها معلومة', 'Informative'), t('وصف المعلومة', 'Describe the information'), 'alt="Sales grew 40% in 2025"'],
          [t('ديكور بس', 'Purely decorative'), t('alt فاضي `alt=""`', 'Empty `alt=""`'), t('خط زخرفة، خلفية', 'Ornament, divider')],
          [t('صورة جوه link أو button', 'Inside a link/button'), t('وظيفة اللينك', 'The link\'s purpose'), 'alt="Home"'],
          [t('صورة فيها نص', 'Image of text'), t('نفس النص', 'The same text'), 'alt="50% off today"'],
        ),
        mistake(
          "لو شلت الـ `alt` خالص، الـ screen reader ممكن يقرا اسم الملف: \"IMG underscore 2034 dot jpg\". الـ `alt=\"\"` (فاضي) معناه \"اتجاهلها\"، وده مختلف تماماً عن عدم وجوده.",
          'If you omit `alt` entirely, a screen reader may announce the file name: "IMG underscore 2034 dot jpg". `alt=""` (empty) means "ignore this image", which is completely different from a missing alt.',
        ),
        h('figure و figcaption', 'figure and figcaption'),
        code('html', `
          <figure>
            <img src="chart.png" alt="رسم بياني: المبيعات زادت من 10 لـ 14 مليون" width="640" height="360">
            <figcaption>شكل 1 — مبيعات 2025 مقارنة بـ 2024.</figcaption>
          </figure>
        `, {
          notes: [[3, 'الـ caption بيظهر للكل ومربوط بالصورة semantically. مش بديل عن الـ alt.', 'The caption is visible to everyone and semantically tied to the image. It does not replace alt.']],
        }),
        info(
          "الصور الـ responsive (srcset و sizes و `<picture>`) ليها درس كامل في [[responsive-images]].",
          'Responsive images (srcset, sizes and `<picture>`) have a full lesson in [[responsive-images]].',
        ),
      ]),
      sec('formats', t('صيغ الصور وإمتى تستخدم كل واحدة', 'Image formats and when to use each'), [
        table(
          [t('الصيغة', 'Format'), t('مناسبة لـ', 'Best for'), t('ملاحظات', 'Notes')],
          ['JPEG', t('صور فوتوغرافية', 'Photos'), t('lossy، مفيش شفافية', 'Lossy, no transparency')],
          ['PNG', t('screenshots وصور فيها شفافية', 'Screenshots, transparency'), t('lossless، حجمه كبير للصور', 'Lossless, heavy for photos')],
          ['WebP', t('بديل عام لـ JPEG و PNG', 'General replacement for JPEG/PNG'), t('أصغر بحوالي 25–35%', 'Roughly 25–35% smaller')],
          ['AVIF', t('أفضل ضغط للصور', 'Best photo compression'), t('مدعوم في كل المتصفحات الحديثة، الـ encoding أبطأ', 'Supported in all modern browsers; slower to encode')],
          ['SVG', t('لوجوهات وأيقونات', 'Logos and icons'), t('vector، بيتكبر من غير ما يبوظ', 'Vector, scales without loss')],
        ),
        best(
          "للصور الفوتوغرافية استخدم AVIF أو WebP مع fallback لـ JPEG جوه `<picture>`. للأيقونات استخدم SVG. ومتحطش صورة 4000px في مكان عرضه 300px.",
          'For photos use AVIF or WebP with a JPEG fallback inside `<picture>`. Use SVG for icons. Never ship a 4000px image into a 300px slot.',
        ),
      ]),
      sec('audio-video', t('الصوت والفيديو', 'Audio and video'), [
        p(
          "قبل HTML5 كنا محتاجين Flash عشان نشغل فيديو. دلوقتي `<video>` و `<audio>` native، وليهم controls جاهزة، و JavaScript API كامل (`play()`, `pause()`, `currentTime`).",
          'Before HTML5 you needed Flash to play video. Today `<video>` and `<audio>` are native, ship with built-in controls, and expose a full JavaScript API (`play()`, `pause()`, `currentTime`).',
        ),
        code('html', `
          <video controls width="640" height="360" poster="thumb.jpg" preload="metadata">
            <source src="intro.webm" type="video/webm">
            <source src="intro.mp4" type="video/mp4">
            <track kind="captions" src="intro.ar.vtt" srclang="ar" label="العربية" default>
            المتصفح بتاعك مش بيدعم الفيديو. <a href="intro.mp4">حمّله من هنا</a>.
          </video>

          <audio controls src="podcast.mp3"></audio>
        `, {
          notes: [
            [1, '`poster` صورة بتظهر قبل التشغيل. `preload="metadata"` يحمل المدة والمقاس بس مش الفيديو كله.', '`poster` is shown before playback. `preload="metadata"` fetches only duration and size, not the whole file.'],
            ['2-3', 'المتصفح بيختار **أول** source يقدر يشغله، فحط الأخف الأول.', 'The browser picks the **first** source it can play, so list the lighter format first.'],
            [4, 'الـ captions بصيغة WebVTT — ضرورية للـ accessibility وللناس اللي بتتفرج من غير صوت.', 'Captions in WebVTT — essential for accessibility and for people watching muted.'],
            [5, 'المحتوى ده بيظهر بس في المتصفحات القديمة جداً.', 'This fallback only renders in very old browsers.'],
          ],
        }),
        warn(
          "المتصفحات بتمنع **autoplay بالصوت**. لو عايز فيديو يشتغل لوحده (زي خلفية) لازم `autoplay muted playsinline` مع بعض.",
          'Browsers block **autoplay with sound**. For a background video that plays automatically you need `autoplay muted playsinline` together.',
        ),
        playground({
          title: t('جرب الـ Media API', 'Try the media API'),
          html: `
            <audio id="beep" src="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=" controls></audio>
            <p>
              <button id="info">اطبع معلومات العنصر</button>
            </p>
          `,
          js: `
            const a = document.getElementById('beep');
            document.getElementById('info').addEventListener('click', () => {
              console.log('paused:', a.paused);
              console.log('canPlayType mp4:', document.createElement('video').canPlayType('video/mp4') || 'no');
              console.log('canPlayType webm:', document.createElement('video').canPlayType('video/webm') || 'no');
            });
          `,
        }),
      ]),
      sec('iframes', t('الـ iframe وتأمينه', 'iframes and how to secure them'), [
        p(
          "الـ `<iframe>` بيحط صفحة HTML كاملة جوه صفحتك: خريطة Google، فيديو YouTube، payment widget. كل iframe ليه document و window منفصلين، وبيستهلك memory، فمتكترش منه.",
          'An `<iframe>` embeds a full HTML document in your page: a Google Map, a YouTube video, a payment widget. Each iframe has its own document and window and costs memory, so use them sparingly.',
        ),
        code('html', `
          <iframe
            src="https://www.youtube-nocookie.com/embed/VIDEO_ID"
            title="شرح الـ Flexbox في 5 دقايق"
            width="560" height="315"
            loading="lazy"
            allow="encrypted-media; picture-in-picture; fullscreen"
            referrerpolicy="strict-origin-when-cross-origin">
          </iframe>

          <iframe src="/user-widget.html" title="User widget"
                  sandbox="allow-scripts allow-forms"></iframe>
        `, {
          notes: [
            [3, '`title` إجباري عملياً — ده اللي الـ screen reader بيقوله.', '`title` is practically mandatory — it is what screen readers announce.'],
            [5, 'الـ iframes كمان تقدر تبقى lazy.', 'iframes can be lazy-loaded too.'],
            [6, '`allow` = Permissions Policy: بتحدد الـ features اللي الـ iframe يقدر يستخدمها (كاميرا، fullscreen...).', '`allow` is the Permissions Policy: which powerful features (camera, fullscreen…) the frame may use.'],
            [11, '`sandbox` فاضي بيقفل كل حاجة؛ وبعدين تفتح اللي محتاجه بس.', 'An empty `sandbox` disables everything; then you re-enable only what is needed.'],
          ],
        }),
        warn(
          "متحطش `allow-scripts` و `allow-same-origin` مع بعض لمحتوى من نفس الـ origin بتاعك — الـ iframe ساعتها يقدر يشيل الـ sandbox من نفسه.",
          'Never combine `allow-scripts` and `allow-same-origin` for content from your own origin — the frame could then remove its own sandbox.',
        ),
        info(
          "عشان تمنع حد يحط موقعك إنت جوه iframe (clickjacking)، السيرفر بيبعت header `Content-Security-Policy: frame-ancestors 'self'`. ده موضوع [[security]].",
          "To stop others framing *your* site (clickjacking) the server sends `Content-Security-Policy: frame-ancestors 'self'`. See [[security]].",
        ),
        diagram(t(`
          flowchart LR
            P["صفحتك - origin A"] --> F["iframe - origin B"]
            F -. "مش يقدر يقرا DOM بتاعك" .-> P
            P -. "postMessage بس" .-> F
        `, `
          flowchart LR
            P["Your page - origin A"] --> F["iframe - origin B"]
            F -. "cannot read your DOM" .-> P
            P -. "postMessage only" .-> F
        `), t('الـ Same-Origin Policy بتعزل الـ iframe', 'The same-origin policy isolates the iframe')),
      ]),
      sec('object-embed', t('عناصر تانية: svg و canvas و picture', 'Other embedded content: svg, canvas, picture'), [
        table(
          [t('العنصر', 'Element'), t('الاستخدام', 'Use'), t('ملاحظة', 'Note')],
          ['<svg>', t('رسومات vector inline', 'Inline vector graphics'), t('بيتعمله style بالـ CSS', 'Stylable with CSS')],
          ['<canvas>', t('رسم بـ JavaScript (رسوم بيانية، ألعاب)', 'Drawing via JavaScript (charts, games)'), t('pixels بس، مش accessible لوحده', 'Just pixels, not accessible by itself')],
          ['<picture>', t('اختيار صورة حسب الشاشة أو الصيغة', 'Choose an image by screen or format'), t('شوف [[responsive-images]]', 'See [[responsive-images]]')],
          ['<object>/<embed>', t('Plugins قديمة / PDF', 'Legacy plugins / PDF'), t('legacy — تجنبه', 'Legacy — avoid')],
        ),
        code('html', `
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 2 2 22h20z" fill="currentColor"/>
          </svg>
          <span>تحذير</span>
        `, {
          notes: [
            [1, '`aria-hidden` لأن الأيقونة ديكور والنص جنبها كفاية.', '`aria-hidden` because the icon is decorative and the adjacent text suffices.'],
            [2, '`currentColor` = ياخد لون النص، فالأيقونة تتلون مع الـ link.', '`currentColor` inherits the text colour, so the icon follows the link colour.'],
          ],
        }),
      ]),
    ],
    quiz: [
      {
        q: t('صورة ديكور بحتة، الـ alt يبقى إيه؟', 'A purely decorative image should have…'),
        options: [t('مفيش alt خالص', 'No alt attribute'), t('`alt=""`', '`alt=""`'), t('`alt="image"`', '`alt="image"`'), t('`alt="decoration"`', '`alt="decoration"`')],
        answer: 1,
        explanation: t('الـ alt الفاضي بيقول للـ screen reader يتجاهلها. غيابه ممكن يخليه يقرا اسم الملف.', 'An empty alt tells assistive tech to skip it. A missing alt may cause the filename to be read.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه نحط `width` و `height` على الـ img حتى لو الـ CSS بيغير المقاس؟', 'Why set `width`/`height` on img even if CSS resizes it?'),
        options: [t('للـ SEO', 'For SEO'), t('عشان المتصفح يحجز المساحة بالـ aspect ratio ويمنع الـ layout shift', 'So the browser reserves space by aspect ratio and avoids layout shift'), t('عشان الصورة تتحمل أسرع', 'To download faster'), t('مالهاش لازمة', 'No reason')],
        answer: 1,
        explanation: t('المتصفح بيحسب `aspect-ratio` تلقائي منهم، فمفيش CLS.', 'The browser derives `aspect-ratio` from them, so there is no CLS.'),
        difficulty: 'intermediate',
      },
      {
        q: t('فيديو خلفية عايزه يشتغل لوحده على iPhone. محتاج إيه؟', 'A background video must autoplay on iPhone. You need…'),
        options: [t('`autoplay` بس', 'Just `autoplay`'), t('`autoplay muted playsinline`', '`autoplay muted playsinline`'), t('`controls`', '`controls`'), t('JavaScript إجباري', 'JavaScript is mandatory')],
        answer: 1,
        explanation: t('الـ autoplay مسموح بس لو muted، و playsinline يمنع الـ fullscreen الإجباري على iOS.', 'Autoplay is only allowed when muted; playsinline prevents forced fullscreen on iOS.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`<iframe sandbox>` من غير قيمة معناه؟', '`<iframe sandbox>` with no value means…'),
        options: [t('مفيش قيود', 'No restrictions'), t('كل القيود مفعلة: لا scripts ولا forms ولا same-origin', 'All restrictions: no scripts, forms or same-origin'), t('الـ scripts بس مسموحة', 'Only scripts allowed'), t('error', 'An error')],
        answer: 1,
        explanation: t('الـ sandbox بيبدأ مقفول، وكل token بيفتح صلاحية.', 'sandbox starts fully locked; each token re-enables one capability.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('صفحة منتج بميديا كاملة', 'A media-rich product page'),
        difficulty: 'beginner',
        requirements: [
          t('صورة منتج جوه `figure` بـ caption و alt وصفي و width/height.', 'A product image in a `figure` with caption, descriptive alt and width/height.'),
          t('فيديو بـ مصدرين (webm و mp4) و poster و captions عربي.', 'A video with two sources (webm and mp4), a poster and Arabic captions.'),
          t('خريطة في iframe بـ title و lazy loading.', 'A map in an iframe with a title and lazy loading.'),
        ],
        hints: [t('الـ track محتاج `kind="captions"` و `srclang`.', 'track needs `kind="captions"` and `srclang`.')],
        expected: t('صفحة كل الميديا فيها accessible ومبتعملش layout shift.', 'A page whose media is accessible and causes no layout shift.'),
        solution: {
          lang: 'html',
          code: `<figure>
  <img src="headphones.webp" alt="سماعة لاسلكي سودا بوسادات جلد" width="800" height="800">
  <figcaption>سماعة X200 — بطارية 40 ساعة.</figcaption>
</figure>

<video controls width="640" height="360" poster="x200-poster.jpg" preload="metadata">
  <source src="x200.webm" type="video/webm">
  <source src="x200.mp4" type="video/mp4">
  <track kind="captions" src="x200.ar.vtt" srclang="ar" label="العربية" default>
</video>

<iframe src="https://www.google.com/maps/embed?pb=..." title="موقع الفرع في مدينة نصر"
        width="600" height="400" loading="lazy"
        referrerpolicy="no-referrer-when-downgrade"></iframe>`,
        },
        explanation: t('كل عنصر ليه بديل نصي (alt, captions, title) ومقاسات ثابتة تمنع الـ CLS، والـ iframe lazy عشان ميأخرش الصفحة.', 'Every element has a text alternative (alt, captions, title) and fixed dimensions to prevent CLS; the iframe is lazy so it does not delay the page.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `alt` و `title` على الصورة؟', 'What is the difference between `alt` and `title` on an image?'),
        a: t(
          '`alt` بديل للصورة: بيتقري للـ screen reader، وبيظهر لو الصورة فشلت، وجوجل بيستخدمه. `title` مجرد tooltip بيظهر بالـ hover، مش بيظهر على الموبايل، والـ screen readers مش بتقراه بشكل ثابت. يعني الـ alt إجباري، والـ title اختياري ونادراً مفيد.',
          '`alt` is a replacement for the image: read by screen readers, displayed if loading fails, used by search engines. `title` is just a hover tooltip, unavailable on touch devices and inconsistently announced. alt is required; title is optional and rarely useful.',
        ),
        level: 'beginner',
        kind: 'concept',
      },
      {
        q: t('إزاي تقلل تأثير الصور على أداء الصفحة؟', 'How do you reduce the performance impact of images?'),
        a: t(
          'صيغ حديثة (AVIF/WebP)، مقاسات مناسبة عن طريق `srcset`/`sizes`، `width`/`height` لمنع الـ CLS، `loading="lazy"` للصور تحت الشاشة، و `fetchpriority="high"` لصورة الـ LCP، و CDN بيعمل resize و caching.',
          'Modern formats (AVIF/WebP), correctly sized variants via `srcset`/`sizes`, `width`/`height` to prevent CLS, `loading="lazy"` below the fold, `fetchpriority="high"` on the LCP image, and an image CDN for resizing and caching.',
        ),
        level: 'junior',
        kind: 'scenario',
        followUps: [t('ليه lazy على صورة الـ hero غلط؟', 'Why is lazy loading the hero image a mistake?')],
        mistakes: [t('تعمل lazy لكل الصور بما فيها اللي فوق.', 'Lazy-loading every image including above-the-fold ones.')],
      },
      {
        q: t('إيه المخاطر الأمنية في الـ iframe؟', 'What are the security risks of iframes?'),
        a: t(
          'لما **تحط** iframe لطرف تالت: ممكن يشغل scripts أو يعمل navigation للصفحة الأب أو يطلب صلاحيات — الحل `sandbox` و `allow`. لما **حد يحط** موقعك في iframe: clickjacking — الحل `frame-ancestors` في الـ CSP. والتواصل بين الاتنين يكون بـ `postMessage` مع التحقق من `event.origin`.',
          'When you **embed** a third party, it may run scripts, navigate the top window or request permissions — mitigate with `sandbox` and `allow`. When **others embed you**, there is clickjacking — mitigate with CSP `frame-ancestors`. Communication should use `postMessage` while validating `event.origin`.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['html-text-content', 'responsive-images', 'html-accessibility', 'security'],
    realWorld: [
      t('متاجر زي Amazon بتستخدم `<picture>` و AVIF عشان توفر bandwidth على الموبايل.', 'Stores such as Amazon use `<picture>` and AVIF to save mobile bandwidth.'),
      t('بوابات الدفع (Stripe, Paymob) بتحط حقول الكارت في iframe معزول عشان الداتا متعديش على السيرفر بتاعك.', 'Payment gateways (Stripe, Paymob) put card fields in an isolated iframe so card data never touches your server.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 5
  {
    id: 'html-tables',
    title: t('الجداول (Tables)', 'Tables'),
    summary: t(
      'الجداول للداتا الجدولية بس — مش للـ layout. هنشرح thead و tbody و th و scope و caption و colspan/rowspan وإزاي تخليها accessible و responsive.',
      'Tables are for tabular data only — never layout. We cover thead, tbody, th, scope, caption, colspan/rowspan, and how to make tables accessible and responsive.',
    ),
    difficulty: 'beginner',
    minutes: 14,
    prerequisites: ['html-text-content'],
    objectives: [
      t('تبني جدول بهيكل كامل (caption, thead, tbody, tfoot)', 'Build a fully structured table (caption, thead, tbody, tfoot)'),
      t('تستخدم `th` و `scope` عشان الـ screen readers', 'Use `th` and `scope` for screen readers'),
      t('تدمج خلايا بـ colspan و rowspan', 'Merge cells with colspan and rowspan'),
      t('تعرف ليه الجداول مش للـ layout', 'Understand why tables are not for layout'),
    ],
    sections: [
      sec('structure', t('هيكل الجدول', 'Table structure'), [
        p(
          "الجدول مكون من صفوف `<tr>`، وكل صف فيه خلايا: `<th>` للـ header و `<td>` للداتا. وبنقسمه لـ `<thead>` و `<tbody>` و `<tfoot>` عشان المعنى، وعشان المتصفح يكرر الـ header لو طبعت جدول طويل على كذا صفحة.",
          'A table is made of rows `<tr>`, each holding cells: `<th>` for headers and `<td>` for data. We group rows into `<thead>`, `<tbody>` and `<tfoot>` for meaning — and so the header repeats on every printed page of a long table.',
        ),
        code('html', `
          <table>
            <caption>فاتورة طلب رقم 1024</caption>
            <thead>
              <tr>
                <th scope="col">الصنف</th>
                <th scope="col">الكمية</th>
                <th scope="col">السعر</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">كشري كبير</th>
                <td>2</td>
                <td>90 ج</td>
              </tr>
              <tr>
                <th scope="row">رز بلبن</th>
                <td>1</td>
                <td>30 ج</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colspan="2">الإجمالي</th>
                <td>120 ج</td>
              </tr>
            </tfoot>
          </table>
        `, {
          notes: [
            [2, '`caption` هو عنوان الجدول — أول حاجة الـ screen reader بيقولها.', '`caption` is the table title — the first thing a screen reader announces.'],
            [5, '`scope="col"` يعني الـ header ده بيوصف العمود اللي تحته.', '`scope="col"` means this header describes the column below it.'],
            [12, 'أول خلية في الصف ممكن تبقى header للصف بـ `scope="row"`.', 'The first cell in a row can be a row header with `scope="row"`.'],
            [24, '`colspan="2"` بيخلي الخلية تاخد عرض عمودين.', '`colspan="2"` makes the cell span two columns.'],
          ],
        }),
        diagram(`
          flowchart TB
            T["table"] --> C["caption"]
            T --> TH["thead"] --> R1["tr"] --> H1["th scope=col x3"]
            T --> TB["tbody"] --> R2["tr"] --> H2["th scope=row"]
            R2 --> D2["td x2"]
            T --> TF["tfoot"] --> R3["tr"] --> H3["th colspan=2"]
        `, t('هيكل الجدول', 'Table anatomy')),
      ]),
      sec('span', t('دمج الخلايا: colspan و rowspan', 'Merging cells: colspan and rowspan'), [
        playground({
          title: t('جدول مواعيد بخلايا مدموجة', 'Timetable with merged cells'),
          html: `
            <table>
              <caption>جدول المحاضرات</caption>
              <thead>
                <tr><th scope="col">الوقت</th><th scope="col">السبت</th><th scope="col">الأحد</th></tr>
              </thead>
              <tbody>
                <tr><th scope="row">9:00</th><td rowspan="2">HTML (ساعتين)</td><td>CSS</td></tr>
                <tr><th scope="row">10:00</th><td>JavaScript</td></tr>
                <tr><th scope="row">11:00</th><td colspan="2">بريك للكل</td></tr>
              </tbody>
            </table>
          `,
          css: `
            table { border-collapse: collapse; font-family: system-ui; }
            th, td { border: 1px solid #999; padding: 8px 12px; text-align: center; }
            thead th { background: #1e293b; color: white; }
            caption { font-weight: bold; margin-bottom: 8px; }
            td[rowspan] { background: #dbeafe; }
            td[colspan] { background: #fef3c7; }
          `,
        }),
        p(
          "خلي بالك: لما خلية تعمل `rowspan=\"2\"`، الصف اللي بعدها لازم يبقى فيه خلية **أقل** بواحدة، لأن مكانها محجوز. لو نسيت، الجدول هيطلع عمود زيادة.",
          'Careful: when a cell uses `rowspan="2"`, the next row must contain one **fewer** cell because that slot is occupied. Forget this and the table gains a phantom column.',
        ),
        tip(
          "لو الجدول معقد جداً (headers متداخلة)، استخدم `id` على الـ th و `headers=\"id1 id2\"` على الـ td. بس الأحسن غالباً إنك تبسطه لجدولين.",
          'For very complex tables (nested headers) use `id` on th and `headers="id1 id2"` on td. Usually, though, splitting into two simpler tables is better.',
        ),
      ]),
      sec('not-layout', t('ليه الجداول مش للـ layout؟', 'Why tables are not for layout'), [
        p(
          "في التسعينات كان الناس بيبنوا الصفحة كلها جداول متداخلة. ده غلط لأن: الـ screen reader بيقرا \"جدول، 3 أعمدة، صف 1...\" على حاجة مش جدول، والـ layout مش بيبقى responsive، والكود بيبقى مستحيل يتعدل. دلوقتي عندنا [[css-flexbox]] و [[css-grid]].",
          'In the 1990s whole pages were built from nested tables. That is wrong because screen readers announce "table, 3 columns, row 1…" for non-tabular content, the layout cannot adapt to screens, and the markup becomes unmaintainable. Today we have [[css-flexbox]] and [[css-grid]].',
        ),
        table(
          [t('السؤال', 'Question'), t('استخدم table', 'Use table'), t('استخدم CSS Grid', 'Use CSS Grid')],
          [t('الداتا ليها صفوف وأعمدة ليها معنى؟', 'Rows and columns carry meaning?'), '✔', ''],
          [t('عايز تقارن قيم عبر أعمدة؟', 'Comparing values across columns?'), '✔', ''],
          [t('مجرد ترتيب كروت أو أجزاء صفحة؟', 'Just arranging cards or page regions?'), '', '✔'],
        ),
      ]),
      sec('responsive-tables', t('جداول على الموبايل', 'Tables on mobile'), [
        p(
          "الجدول العريض على الموبايل بيكسر الصفحة ويعمل horizontal scroll للصفحة كلها. أبسط وأأمن حل: حطه جوه container بيعمل scroll لوحده.",
          'A wide table on mobile breaks the page and causes whole-page horizontal scrolling. The simplest, safest fix is a container that scrolls on its own.',
        ),
        code('html', `
          <div class="table-wrap" role="region" aria-labelledby="cap1" tabindex="0">
            <table>
              <caption id="cap1">أسعار الباقات</caption>
              <!-- ... -->
            </table>
          </div>
        `, {
          notes: [
            [1, '`tabindex="0"` عشان مستخدم الكيبورد يقدر يعمل scroll، و `role="region"` مع label عشان الـ screen reader يعرف هو فين.', '`tabindex="0"` lets keyboard users scroll it; `role="region"` with a label tells screen readers where they are.'],
          ],
        }),
        code('css', `
          .table-wrap { overflow-x: auto; max-width: 100%; }
          table { border-collapse: collapse; min-width: 600px; }
          th, td { padding: .5rem 1rem; border-bottom: 1px solid #ddd; text-align: start; }
          tbody tr:nth-child(even) { background: #f8fafc; }
        `, {
          notes: [
            [3, '`text-align: start` بيشتغل صح في RTL و LTR، على عكس `left`.', '`text-align: start` works correctly in both RTL and LTR, unlike `left`.'],
            [4, 'zebra stripes بتسهل قراية الصفوف.', 'Zebra stripes make rows easier to follow.'],
          ],
        }),
        mistake(
          "إنك تعمل `display: block` على الـ table أو الـ tr عشان تظبط الموبايل — ده في بعض المتصفحات بيشيل الـ table semantics من الـ accessibility tree.",
          'Setting `display: block` on table or tr to fix mobile — in some browsers this strips the table semantics from the accessibility tree.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('فايدة `scope="col"` على الـ th؟', 'What does `scope="col"` on th do?'),
        options: [t('بيلون العمود', 'Colours the column'), t('بيربط الـ header بخلايا العمود للـ screen readers', 'Associates the header with its column cells for screen readers'), t('بيدمج عمودين', 'Merges two columns'), t('بيعمل sorting', 'Enables sorting')],
        answer: 1,
        explanation: t('الـ screen reader بيقرا اسم العمود قبل كل قيمة.', 'Screen readers announce the column name before each value.'),
        difficulty: 'beginner',
      },
      {
        q: t('عندك صف فيه 4 خلايا، وأول خلية `rowspan="2"`. الصف اللي بعده فيه كام td؟', 'A row has 4 cells and the first has `rowspan="2"`. How many cells does the next row need?'),
        options: [t('4', '4'), t('3', '3'), t('2', '2'), t('5', '5')],
        answer: 1,
        explanation: t('مكان واحد محجوز بالخلية اللي فوق.', 'One slot is already occupied by the cell above.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أحسن مكان لعنوان الجدول؟', 'Best place for a table title?'),
        options: [t('h2 قبل الجدول', 'An h2 before the table'), t('`<caption>` كأول عنصر جوه الجدول', 'A `<caption>` as the first child of table'), t('أول th', 'The first th'), t('title attribute', 'A title attribute')],
        answer: 1,
        explanation: t('الـ caption مربوط بالجدول برمجياً.', 'caption is programmatically associated with the table.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('جدول مقارنة باقات', 'Pricing comparison table'),
        difficulty: 'intermediate',
        requirements: [
          t('3 باقات كأعمدة و 4 مميزات كصفوف بـ th scope مناسب.', '3 plans as columns and 4 features as rows with proper th scopes.'),
          t('صف في الـ tfoot للسعر.', 'A tfoot row for prices.'),
          t('Wrapper بيعمل scroll أفقي على الموبايل.', 'A wrapper that scrolls horizontally on mobile.'),
        ],
        solution: {
          lang: 'html',
          code: `<div class="table-wrap" role="region" aria-labelledby="plans" tabindex="0">
  <table>
    <caption id="plans">مقارنة الباقات</caption>
    <thead>
      <tr><td></td><th scope="col">Basic</th><th scope="col">Pro</th><th scope="col">Team</th></tr>
    </thead>
    <tbody>
      <tr><th scope="row">مشاريع</th><td>3</td><td>غير محدود</td><td>غير محدود</td></tr>
      <tr><th scope="row">مساحة</th><td>5GB</td><td>50GB</td><td>1TB</td></tr>
      <tr><th scope="row">أعضاء</th><td>1</td><td>1</td><td>20</td></tr>
      <tr><th scope="row">دعم فني</th><td>✗</td><td>إيميل</td><td>24/7</td></tr>
    </tbody>
    <tfoot>
      <tr><th scope="row">السعر</th><td>مجاناً</td><td>99 ج</td><td>499 ج</td></tr>
    </tfoot>
  </table>
</div>
<style>
  .table-wrap { overflow-x: auto; }
  table { border-collapse: collapse; min-width: 520px; }
  th, td { padding: .5rem 1rem; border: 1px solid #ccc; text-align: center; }
</style>`,
        },
        explanation: t('كل قيمة ليها header عمود وheader صف، فالـ screen reader يقول مثلاً "Pro، مساحة، 50GB".', 'Every value has both a column and row header, so a screen reader says e.g. "Pro, storage, 50GB".'),
      },
    ],
    interview: [
      {
        q: t('إمتى تستخدم table وإمتى CSS Grid؟', 'When do you use a table versus CSS Grid?'),
        a: t(
          'الـ table لما الداتا نفسها جدولية: كل خلية ليها معنى بالنسبة لـ header صفها وعمودها (فواتير، مقارنات، تقارير). الـ Grid للـ layout البصري. الفرق semantic: الجدول بيدي الـ screen reader تنقل بالصفوف والأعمدة، والـ Grid لأ.',
          'Use a table when the data itself is tabular — each cell is meaningful relative to its row and column headers (invoices, comparisons, reports). Use Grid for visual layout. The difference is semantic: tables give screen readers row/column navigation; Grid does not.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إزاي تخلي جدول accessible؟', 'How do you make a table accessible?'),
        a: t(
          '`caption` للعنوان، `th` للـ headers مع `scope`، تقسيم thead/tbody/tfoot، متستخدمش جداول للـ layout، ولو فيه scroll أفقي تحطه في region ليه label و `tabindex="0"`.',
          'A `caption`, `th` with `scope` for headers, thead/tbody/tfoot grouping, no layout tables, and a labelled scrollable region with `tabindex="0"` if it overflows.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['html-text-content', 'css-grid', 'html-accessibility'],
    realWorld: [
      t('لوحات الـ admin (فواتير، طلبات، مستخدمين) معظمها جداول.', 'Admin dashboards (invoices, orders, users) are mostly tables.'),
      t('مكتبات زي TanStack Table بتطلع في الآخر نفس الـ HTML ده بـ sorting و pagination.', 'Libraries like TanStack Table ultimately render this same markup with sorting and pagination.'),
    ],
  },
];
