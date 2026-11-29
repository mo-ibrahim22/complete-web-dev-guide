import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const htmlAdvancedLessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 8
  {
    id: 'html-seo-meta',
    title: t('الـ Meta Tags وأساسيات الـ SEO', 'Meta Tags and SEO Fundamentals'),
    summary: t(
      'إزاي محركات البحث ومواقع التواصل بتفهم صفحتك: title و description و canonical و robots و Open Graph و structured data، وإزاي الـ HTML السليم نفسه جزء من الـ SEO.',
      'How search engines and social networks understand your page: title, description, canonical, robots, Open Graph and structured data — and how sound HTML itself is part of SEO.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    prerequisites: ['html-semantic-elements'],
    objectives: [
      t('تكتب head كامل لصفحة production', 'Write a complete production-ready head'),
      t('تفهم إزاي Google بيعمل crawl و index و rank', 'Understand how Google crawls, indexes and ranks'),
      t('تستخدم canonical و robots صح', 'Use canonical and robots correctly'),
      t('تضيف Open Graph و JSON-LD', 'Add Open Graph and JSON-LD'),
    ],
    sections: [
      sec('how-search-works', t('محرك البحث بيشتغل إزاي؟', 'How search engines work'), [
        diagram(t(`
          flowchart LR
            C["Crawl: الـ bot بيزور الـ URLs"] --> R["Render: بيشغل JS لو محتاج"]
            R --> I["Index: يفهم المحتوى ويخزنه"]
            I --> K["Rank: يرتب النتايج حسب الصلة والجودة"]
        `, `
          flowchart LR
            C["Crawl: bot fetches URLs"] --> R["Render: runs JS if needed"]
            R --> I["Index: understands and stores content"]
            I --> K["Rank: orders results by relevance and quality"]
        `), t('مراحل محرك البحث', 'Search engine pipeline')),
        p(
          "الـ bot بيقرا الـ HTML. لو المحتوى بيتعمل بـ JavaScript بس (SPA فاضية)، الـ rendering بيتأجل وممكن يتأخر أيام، ومحركات تانية ومواقع التواصل مش بتشغل JS خالص. عشان كده الـ SSR مهم للـ SEO — شوف [[nextjs]].",
          'The bot reads HTML. If content only appears via JavaScript (an empty SPA shell), rendering is deferred — sometimes by days — and other engines and social scrapers do not run JS at all. That is why SSR matters for SEO — see [[nextjs]].',
        ),
      ]),
      sec('essential-head', t('الـ head الأساسي', 'The essential head'), [
        code('html', `
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>كشري أبو طارق — أشهر كشري في وسط البلد</title>
            <meta name="description" content="كشري طازة من 1950. اطلب أونلاين وتوصيل خلال 30 دقيقة في القاهرة.">
            <link rel="canonical" href="https://abotarek.example/">
            <link rel="icon" href="/favicon.svg" type="image/svg+xml">
            <meta name="theme-color" content="#b91c1c">
            <link rel="alternate" hreflang="en" href="https://abotarek.example/en/">
            <link rel="alternate" hreflang="ar" href="https://abotarek.example/">
          </head>
        `, {
          notes: [
            [4, 'الـ title: أهم عنصر on-page. فريد لكل صفحة، ~50–60 حرف، الكلمة المهمة الأول.', 'title: the most important on-page element. Unique per page, ~50–60 chars, key term first.'],
            [5, 'الـ description مش ranking factor مباشر، بس هو النص اللي بيظهر في النتايج — يأثر على الـ CTR.', 'description is not a direct ranking factor but is often the snippet shown — it drives CTR.'],
            [6, 'الـ canonical بيقول "النسخة الأصلية من الصفحة دي هنا" — بيحل مشكلة الـ duplicate content.', 'canonical says "the authoritative version of this page lives here" — solving duplicate content.'],
            ['9-10', '`hreflang` بيربط النسخ اللغوية ببعض.', '`hreflang` links language variants together.'],
          ],
        }),
        mistake(
          "`<meta name=\"keywords\">` — Google بيتجاهله من 2009. متضيعش وقت فيه.",
          '`<meta name="keywords">` — Google has ignored it since 2009. Do not waste time on it.',
        ),
        h('robots: إمتى تمنع الـ indexing', 'robots: when to block indexing'),
        code('html', `
          <!-- صفحات زي نتايج البحث الداخلي، السلة، الـ admin -->
          <meta name="robots" content="noindex, follow">
        `, {
          notes: [[2, '`noindex` متحطهاش في النتايج، `follow` بس اتبع اللينكات اللي فيها.', '`noindex` keeps it out of results; `follow` still follows its links.']],
        }),
        table(
          ['', 'robots.txt', 'meta robots noindex'],
          [t('بيمنع', 'Prevents'), t('الـ crawling', 'Crawling'), t('الـ indexing', 'Indexing')],
          [t('مكانه', 'Location'), t('ملف في الـ root', 'A file at the site root'), t('جوه head الصفحة', 'In the page head')],
          [t('مشكلة شائعة', 'Common pitfall'), t('لو منعت crawl، الـ bot مش هيشوف الـ noindex!', 'If crawling is blocked, the bot never sees noindex!'), '—'],
        ),
      ]),
      sec('social', t('Open Graph و Twitter Cards', 'Open Graph and Twitter Cards'), [
        p(
          "لما حد يشير لينك صفحتك على Facebook أو WhatsApp أو LinkedIn، الـ preview (صورة، عنوان، وصف) بيتاخد من الـ Open Graph tags.",
          'When someone shares your link on Facebook, WhatsApp or LinkedIn, the preview (image, title, description) comes from Open Graph tags.',
        ),
        code('html', `
          <meta property="og:type" content="website">
          <meta property="og:title" content="كشري أبو طارق">
          <meta property="og:description" content="أشهر كشري في وسط البلد من 1950">
          <meta property="og:image" content="https://abotarek.example/og.jpg">
          <meta property="og:url" content="https://abotarek.example/">
          <meta name="twitter:card" content="summary_large_image">
        `, {
          notes: [
            [1, 'لاحظ إنها `property` مش `name`.', 'Note these use `property`, not `name`.'],
            [4, 'URL كامل، والمقاس المثالي 1200×630.', 'An absolute URL; ideal size 1200×630.'],
          ],
        }),
      ]),
      sec('structured-data', t('Structured Data (JSON-LD)', 'Structured data (JSON-LD)'), [
        p(
          "الـ JSON-LD بيوصف المحتوى لـ Google بشكل منظم بمفردات schema.org، وده بيأهل الصفحة لـ rich results: نجوم التقييم، الأسعار، الـ FAQ، مواعيد الفتح.",
          'JSON-LD describes content to Google in a structured way using schema.org vocabulary, making the page eligible for rich results: review stars, prices, FAQs, opening hours.',
        ),
        code('html', `
          <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@type": "Restaurant",
            "name": "كشري أبو طارق",
            "servesCuisine": "Egyptian",
            "priceRange": "$",
            "address": { "@type": "PostalAddress", "addressLocality": "Cairo" },
            "aggregateRating": { "@type": "AggregateRating", "ratingValue": "4.7", "reviewCount": "2310" }
          }
          </script>
        `, {
          notes: [
            [1, 'الـ type ده مش بيتنفذ كـ JavaScript، المتصفح بيتجاهله.', 'This type is not executed as JavaScript; browsers ignore it.'],
            [4, 'الـ `@type` من schema.org: Product, Article, Event, FAQPage...', '`@type` comes from schema.org: Product, Article, Event, FAQPage…'],
          ],
        }),
        tip(
          "اختبر بـ Google Rich Results Test. والداتا لازم تطابق المحتوى الظاهر — غير كده تعتبر spam.",
          'Test with Google\'s Rich Results Test. The data must match visible content, otherwise it counts as spam.',
        ),
      ]),
      sec('on-page', t('الـ SEO جوه الـ HTML نفسه', 'On-page SEO in the markup itself'), [
        ul(
          ['`h1` واحد بيوصف موضوع الصفحة، والـ headings بترتيب منطقي — [[html-text-content]].', 'One `h1` describing the page topic and logically ordered headings — [[html-text-content]].'],
          ['عناصر semantic (`main`, `article`, `nav`) — [[html-semantic-elements]].', 'Semantic elements (`main`, `article`, `nav`) — [[html-semantic-elements]].'],
          ['نص لينكات وصفي ("أسعار الباقات" مش "اضغط هنا").', 'Descriptive link text ("plan pricing", not "click here").'],
          ['`alt` للصور — Google Images مصدر زيارات كبير.', '`alt` text — Google Images is a major traffic source.'],
          ['URLs نظيفة ومقروءة: `/menu/koshary` مش `?id=847`.', 'Clean, readable URLs: `/menu/koshary`, not `?id=847`.'],
          ['أداء كويس: الـ Core Web Vitals (LCP, INP, CLS) جزء من الـ ranking — [[fe-arch]].', 'Good performance: Core Web Vitals (LCP, INP, CLS) are a ranking signal — [[fe-arch]].'],
        ),
        best(
          "الـ SEO الحقيقي = محتوى مفيد + HTML سليم + أداء سريع + mobile-friendly. مفيش tag سحري.",
          'Real SEO = useful content + sound HTML + fast performance + mobile-friendliness. There is no magic tag.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أهم عنصر on-page للـ SEO؟', 'The most important on-page SEO element?'),
        options: [t('meta keywords', 'meta keywords'), t('`<title>`', '`<title>`'), t('meta author', 'meta author'), t('favicon', 'favicon')],
        answer: 1,
        explanation: t('الـ title بيظهر كعنوان النتيجة ومؤشر قوي للموضوع.', 'The title becomes the result headline and is a strong topical signal.'),
        difficulty: 'beginner',
      },
      {
        q: t('نفس المنتج بيظهر على 3 URLs بـ query params مختلفة. الحل؟', 'The same product appears at 3 URLs with different query params. Fix?'),
        options: [t('robots.txt', 'robots.txt'), t('`rel="canonical"` للـ URL الأساسي', '`rel="canonical"` pointing to the main URL'), t('3 titles مختلفة', 'Three different titles'), t('noindex لكلهم', 'noindex all of them')],
        answer: 1,
        explanation: t('الـ canonical بيجمع الإشارات على URL واحد.', 'canonical consolidates signals onto one URL.'),
        difficulty: 'intermediate',
      },
      {
        q: t('صفحة ممنوعة في robots.txt وعليها noindex. هتختفي من Google؟', 'A page is disallowed in robots.txt and has noindex. Will it leave Google?'),
        options: [t('أيوه أكيد', 'Definitely'), t('مش أكيد — الـ bot مش هيشوف الـ noindex لأنه ممنوع يعمل crawl', 'Not necessarily — the bot cannot see noindex because crawling is blocked'), t('هتتمسح من الإنترنت', 'It is deleted from the web'), t('robots.txt بيلغي noindex', 'robots.txt overrides noindex')],
        answer: 1,
        explanation: t('الـ URL ممكن يفضل متأندكس من لينكات خارجية.', 'The URL can remain indexed via external links.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('head لصفحة مقالة', 'A head for an article page'),
        difficulty: 'intermediate',
        requirements: [
          t('title و description و canonical.', 'title, description and canonical.'),
          t('Open Graph كامل بصورة.', 'Full Open Graph with an image.'),
          t('JSON-LD من نوع Article.', 'JSON-LD of type Article.'),
        ],
        solution: {
          lang: 'html',
          code: `<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>إزاي تتعلم CSS Grid في يوم — مدونة كود</title>
  <meta name="description" content="دليل عملي لـ CSS Grid بأمثلة: grid-template، fr، minmax وauto-fit.">
  <link rel="canonical" href="https://blog.example/css-grid-in-a-day">
  <meta property="og:type" content="article">
  <meta property="og:title" content="إزاي تتعلم CSS Grid في يوم">
  <meta property="og:description" content="دليل عملي لـ CSS Grid بأمثلة.">
  <meta property="og:image" content="https://blog.example/og/css-grid.jpg">
  <meta property="og:url" content="https://blog.example/css-grid-in-a-day">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": "إزاي تتعلم CSS Grid في يوم",
    "datePublished": "2026-11-01",
    "author": { "@type": "Person", "name": "Mona Adel" },
    "image": "https://blog.example/og/css-grid.jpg"
  }
  </script>
</head>`,
        },
        explanation: t('العنوان فريد ووصفي، والـ canonical بيمنع التكرار، والـ OG بيحسن الـ sharing، والـ JSON-LD بيأهل للـ rich results.', 'A unique, descriptive title, canonical to avoid duplicates, OG for sharing, and JSON-LD for rich-result eligibility.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تخلي SPA معمولة بـ React مفهومة للـ SEO؟', 'How do you make a React SPA SEO-friendly?'),
        a: t(
          'أحسن حل SSR أو SSG (Next.js) عشان الـ HTML يوصل فيه المحتوى. لو مش ممكن: prerendering للصفحات المهمة، title و meta مختلفين لكل route، URLs حقيقية (history API مش hash)، و sitemap.',
          'Best is SSR or SSG (e.g. Next.js) so the HTML arrives with content. Otherwise prerender key routes, set unique title/meta per route, use real URLs (History API, not hashes) and provide a sitemap.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('إيه فايدة الـ canonical tag؟', 'What is the canonical tag for?'),
        a: t(
          'بيحدد النسخة الأصلية لما نفس المحتوى يبقى على كذا URL (params، http/https، www)، فالـ ranking signals تتجمع على URL واحد بدل ما تتقسم.',
          'It names the authoritative URL when the same content is reachable at several URLs (params, http/https, www), so ranking signals consolidate instead of splitting.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['html-semantic-elements', 'html-document-structure', 'nextjs', 'fe-arch'],
    realWorld: [
      t('المتاجر بتستخدم Product JSON-LD عشان السعر والتقييم يظهروا في نتايج Google.', 'Stores use Product JSON-LD so price and rating show in Google results.'),
      t('الـ previews في WhatsApp و LinkedIn بتيجي من og:image — من غيرها اللينك شكله فاضي.', 'WhatsApp and LinkedIn previews come from og:image — without it the link looks empty.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 9
  {
    id: 'html-accessibility',
    title: t('الـ Accessibility في الـ HTML', 'Accessibility in HTML'),
    summary: t(
      'إزاي تبني صفحات يقدر يستخدمها الكل: مستخدمي screen readers والكيبورد وضعاف النظر. هنشرح الـ accessibility tree، و ARIA وقواعدها، والـ focus، والـ skip links.',
      'How to build pages everyone can use: screen reader users, keyboard users and people with low vision. We cover the accessibility tree, ARIA and its rules, focus management and skip links.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['html-semantic-elements', 'html-forms'],
    objectives: [
      t('تفهم الـ accessibility tree و role/name/state', 'Understand the accessibility tree and role/name/state'),
      t('تطبق قواعد ARIA الخمسة', 'Apply the five rules of ARIA'),
      t('تخلي الصفحة شغالة بالكيبورد بالكامل', 'Make a page fully keyboard-operable'),
      t('تختبر بأدوات حقيقية', 'Test with real tools'),
    ],
    sections: [
      sec('why', t('ليه الـ Accessibility؟', 'Why accessibility?'), [
        p(
          "حوالي 16% من الناس عندهم إعاقة بشكل ما (WHO). وكمان: حد إيده مكسورة، حد بيستخدم الموبايل في الشمس، حد كبير في السن. الـ a11y كمان شرط قانوني في أماكن كتير (ADA في أمريكا، European Accessibility Act من 2025)، والمعيار هو **WCAG 2.2** مستوى AA.",
          'About 16% of people live with some disability (WHO). Add temporary and situational cases: a broken arm, a phone in bright sun, an older user. Accessibility is also a legal requirement in many places (ADA in the US, the European Accessibility Act from 2025), and the benchmark is **WCAG 2.2** level AA.',
        ),
        table(
          [t('مبدأ WCAG (POUR)', 'WCAG principle (POUR)'), t('معناه', 'Meaning'), t('مثال', 'Example')],
          ['Perceivable', t('تقدر تدرك المحتوى', 'Content can be perceived'), t('alt، captions، contrast', 'alt, captions, contrast')],
          ['Operable', t('تقدر تستخدمه', 'UI can be operated'), t('كيبورد، وقت كافي', 'Keyboard, enough time')],
          ['Understandable', t('مفهوم', 'Understandable'), t('labels، رسائل خطأ واضحة', 'Labels, clear errors')],
          ['Robust', t('يشتغل مع الأدوات المساعدة', 'Works with assistive tech'), t('HTML سليم و ARIA صح', 'Valid HTML, correct ARIA')],
        ),
      ]),
      sec('a11y-tree', t('الـ Accessibility Tree', 'The accessibility tree'), [
        p(
          "المتصفح بيبني من الـ DOM شجرة تانية اسمها accessibility tree، وهي اللي الـ screen reader بيقراها. كل node فيها ليه **role** (button, link, heading)، و **name** (النص اللي بيتقري)، و **state** (checked, expanded, disabled).",
          'From the DOM, the browser builds a second tree — the accessibility tree — which screen readers consume. Each node has a **role** (button, link, heading), a **name** (what is announced) and **state** (checked, expanded, disabled).',
        ),
        diagram(t(`
          flowchart LR
            D["DOM: button class=buy - اشتري"] --> A["A11y node: role=button, name=اشتري"]
            A --> SR["Screen reader: اشتري، button"]
            D2["DOM: div onclick - اشتري"] --> A2["A11y node: role=generic"]
            A2 --> SR2["Screen reader: اشتري - بس، مفيش role"]
        `, `
          flowchart LR
            D["DOM: button class=buy - Buy"] --> A["A11y node: role=button, name=Buy"]
            A --> SR["Screen reader: Buy, button"]
            D2["DOM: div onclick - Buy"] --> A2["A11y node: role=generic"]
            A2 --> SR2["Screen reader: Buy - no role"]
        `), t('الـ native HTML بيدي role ببلاش', 'Native HTML gives you a role for free')),
        tip(
          "افتح DevTools → Elements → تاب Accessibility عشان تشوف الـ role والـ name لأي عنصر.",
          'Open DevTools → Elements → Accessibility pane to inspect any element\'s role and name.',
        ),
      ]),
      sec('aria', t('ARIA وقواعده', 'ARIA and its rules'), [
        p(
          "الـ ARIA (Accessible Rich Internet Applications) attributes بتعدل الـ accessibility tree بس — **مش بتضيف أي سلوك**. `role=\"button\"` مش هيخلي الـ div يشتغل بالكيبورد.",
          'ARIA (Accessible Rich Internet Applications) attributes only modify the accessibility tree — **they add no behaviour**. `role="button"` does not make a div keyboard-operable.',
        ),
        ol(
          ['**القاعدة الأولى:** لو فيه عنصر HTML native بيعمل اللي إنت عايزه، استخدمه بدل ARIA.', '**Rule 1:** If a native HTML element does what you need, use it instead of ARIA.'],
          ['متغيرش الـ semantics الأصلية إلا لو مضطر (`<h2 role=\"tab\">` غلط).', 'Do not change native semantics unless you must (`<h2 role="tab">` is wrong).'],
          ['كل عنصر ARIA تفاعلي لازم يشتغل بالكيبورد.', 'All interactive ARIA controls must be keyboard-operable.'],
          ['متحطش `aria-hidden=\"true\"` أو `role=\"presentation\"` على عنصر بياخد focus.', 'Never put `aria-hidden="true"` or `role="presentation"` on a focusable element.'],
          ['كل عنصر تفاعلي لازم يكون ليه accessible name.', 'Every interactive element must have an accessible name.'],
        ),
        warn(
          "\"No ARIA is better than bad ARIA\" — الإحصائيات (WebAIM Million) بتقول إن الصفحات اللي فيها ARIA فيها أخطاء accessibility **أكتر** في المتوسط.",
          '"No ARIA is better than bad ARIA" — data from the WebAIM Million shows pages using ARIA average **more** accessibility errors.',
        ),
        h('أشهر استخدامات ARIA الصحيحة', 'Common legitimate ARIA uses'),
        code('html', `
          <!-- 1. اسم لزرار أيقونة -->
          <button aria-label="إغلاق"><svg aria-hidden="true">...</svg></button>

          <!-- 2. حالة expanded لقائمة -->
          <button aria-expanded="false" aria-controls="menu">القائمة</button>
          <ul id="menu" hidden>...</ul>

          <!-- 3. رسائل ديناميكية (live region) -->
          <div aria-live="polite" id="status"></div>

          <!-- 4. الصفحة الحالية في الـ nav -->
          <a href="/orders" aria-current="page">طلباتي</a>
        `, {
          notes: [
            [2, 'الزرار مفيهوش نص، فالـ aria-label هو الـ name.', 'The button has no text, so aria-label provides its name.'],
            [5, 'لازم تحدث `aria-expanded` بالـ JS لما القائمة تفتح.', 'Update `aria-expanded` from JS when the menu opens.'],
            [9, 'أي نص يتحط هنا الـ screen reader بيقوله من غير ما الـ focus يتنقل — مثلاً "اتضاف للسلة".', 'Any text inserted here is announced without moving focus — e.g. "Added to cart".'],
          ],
        }),
      ]),
      sec('keyboard', t('الكيبورد والـ Focus', 'Keyboard and focus'), [
        p(
          "جرب تستخدم موقعك بالـ Tab و Shift+Tab و Enter و Space و Esc بس. لازم تشوف دايماً فين الـ focus، والترتيب منطقي، ومفيش حاجة تحبسك (focus trap) إلا الـ modal المقصود.",
          'Try using your site with only Tab, Shift+Tab, Enter, Space and Esc. You should always see where focus is, the order should be logical, and nothing should trap you except an intentional modal.',
        ),
        table(
          ['tabindex', t('المعنى', 'Meaning')],
          ['0', t('ضيفه لترتيب الـ Tab الطبيعي', 'Add to the natural tab order')],
          ['-1', t('مش في الـ Tab بس ينفع `.focus()` بالـ JS', 'Not in tab order but focusable via `.focus()`')],
          [t('موجب (1+)', 'Positive (1+)'), t('**متستخدموش** — بيكسر الترتيب', '**Never use** — breaks the order')],
        ),
        code('html', `
          <body>
            <a class="skip-link" href="#main">اتنقل للمحتوى</a>
            <header>... 40 لينك في الـ nav ...</header>
            <main id="main" tabindex="-1">...</main>
          </body>
        `, {
          notes: [
            [2, 'الـ skip link أول حاجة بتاخد focus — بيوفر على مستخدم الكيبورد 40 ضغطة Tab.', 'The skip link is the first focus stop, saving keyboard users 40 Tab presses.'],
          ],
        }),
        playground({
          title: t('Skip link و focus-visible — دوس Tab', 'Skip link and focus-visible — press Tab'),
          html: `
            <a class="skip" href="#main">اتنقل للمحتوى</a>
            <nav><a href="#">الرئيسية</a> <a href="#">المنيو</a> <a href="#">العروض</a> <a href="#">اتصل بينا</a></nav>
            <main id="main" tabindex="-1"><h1>المحتوى الأساسي</h1><button>اطلب</button></main>
          `,
          css: `
            body { font-family: system-ui; }
            .skip { position: absolute; inset-inline-start: 8px; top: -40px; background: #111; color: #fff; padding: 8px; }
            .skip:focus { top: 8px; }
            a, button { padding: 4px; }
            :focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }
          `,
        }),
        mistake(
          "`*:focus { outline: none; }` من غير بديل — ده بيخلي مستخدم الكيبورد أعمى حرفياً. استخدم `:focus-visible` عشان تظهر بس مع الكيبورد.",
          '`*:focus { outline: none; }` with no replacement leaves keyboard users literally blind. Use `:focus-visible` to show focus rings only for keyboard interaction.',
        ),
        version(
          "الـ `<dialog>` مع `showModal()` بيعمل focus trap و Esc و inert للخلفية تلقائي — مدعوم في كل المتصفحات الحديثة. والـ `inert` attribute بيشيل منطقة كاملة من الـ focus والـ a11y tree.",
          '`<dialog>` with `showModal()` handles focus trapping, Esc and inert background automatically — supported in all modern browsers. The `inert` attribute removes a whole region from focus and the accessibility tree.',
        ),
      ]),
      sec('visual', t('الألوان والنص والحركة', 'Colour, text and motion'), [
        ul(
          ['**Contrast:** 4.5:1 للنص العادي و 3:1 للنص الكبير وعناصر الـ UI (WCAG AA).', '**Contrast:** 4.5:1 for body text, 3:1 for large text and UI components (WCAG AA).'],
          ['متعتمدش على اللون لوحده (حقل أحمر من غير رسالة).', 'Never rely on colour alone (a red field with no message).'],
          ['الصفحة لازم تشتغل بـ zoom 200% من غير ما حاجة تتقطع — استخدم `rem`.', 'The page must work at 200% zoom without clipping — use `rem`.'],
          ['احترم `prefers-reduced-motion` — شوف [[css-transitions-animations]].', 'Respect `prefers-reduced-motion` — see [[css-transitions-animations]].'],
          ['الـ touch targets على الأقل 24×24px (WCAG 2.2)، ويُفضل 44×44.', 'Touch targets at least 24×24px (WCAG 2.2), ideally 44×44.'],
        ),
      ]),
      sec('testing', t('الاختبار', 'Testing'), [
        ol(
          ['Lighthouse أو axe DevTools — بيمسك ~30–40% من المشاكل تلقائياً.', 'Lighthouse or axe DevTools — automatically catches ~30–40% of issues.'],
          ['اختبار بالكيبورد بس.', 'Keyboard-only pass.'],
          ['Screen reader: NVDA (Windows، مجاني)، VoiceOver (Mac/iOS)، TalkBack (Android).', 'Screen reader: NVDA (Windows, free), VoiceOver (Mac/iOS), TalkBack (Android).'],
          ['Zoom 200% و high contrast mode.', '200% zoom and high-contrast mode.'],
        ),
        best(
          "ابدأ بـ HTML semantic صح — ده بيحل 80% من مشاكل الـ accessibility قبل ما تكتب أي ARIA.",
          'Start with correct semantic HTML — it solves ~80% of accessibility issues before you write any ARIA.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`<div role="button">` بيشتغل بالكيبورد تلقائياً؟', 'Is `<div role="button">` keyboard-operable automatically?'),
        options: [t('أيوه', 'Yes'), t('لأ — ARIA مش بيضيف سلوك', 'No — ARIA adds no behaviour'), t('في Chrome بس', 'Only in Chrome'), t('لو فيه onclick', 'If it has onclick')],
        answer: 1,
        explanation: t('محتاج tabindex و keydown handlers. استخدم button.', 'It needs tabindex and keydown handlers. Use button.'),
        difficulty: 'intermediate',
      },
      {
        q: t('زرار فيه أيقونة X بس. إزاي تديله اسم؟', 'An icon-only X button. How do you name it?'),
        options: [t('`title="X"`', '`title="X"`'), t('`aria-label="إغلاق"`', '`aria-label="Close"`'), t('`alt` على الزرار', '`alt` on the button'), t('مش محتاج', 'Not needed')],
        answer: 1,
        explanation: t('الـ aria-label بيدي accessible name.', 'aria-label supplies the accessible name.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنسب طريقة تخفي الـ focus ring للماوس بس؟', 'Best way to hide focus rings for mouse users only?'),
        options: [t('`outline: none`', '`outline: none`'), t('`:focus-visible`', '`:focus-visible`'), t('`tabindex="-1"`', '`tabindex="-1"`'), t('JS', 'JavaScript')],
        answer: 1,
        explanation: t('المتصفح بيقرر يظهره حسب طريقة الإدخال.', 'The browser shows it based on input modality.'),
        difficulty: 'intermediate',
      },
      {
        q: t('Contrast ratio المطلوب للنص العادي في WCAG AA؟', 'Required contrast for body text at WCAG AA?'),
        options: ['3:1', '4.5:1', '7:1', '2:1'].map((x) => t(x, x)),
        answer: 1,
        explanation: t('7:1 ده AAA.', '7:1 is AAA.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صلّح المكون ده', 'Fix this component'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك: `<div class="btn" onclick="openMenu()"><img src="menu.svg"></div>` و `<div id="m" style="display:none">...</div>`.', 'Given: `<div class="btn" onclick="openMenu()"><img src="menu.svg"></div>` and `<div id="m" style="display:none">...</div>`.'),
          t('خليه accessible بالكامل: role، name، state، كيبورد.', 'Make it fully accessible: role, name, state, keyboard.'),
        ],
        hints: [t('استخدم button و aria-expanded.', 'Use button and aria-expanded.')],
        solution: {
          lang: 'html',
          code: `<button type="button" aria-expanded="false" aria-controls="m" id="menu-btn">
  <img src="menu.svg" alt="" width="24" height="24">
  <span class="visually-hidden">القائمة</span>
</button>
<nav id="m" hidden>...</nav>
<script>
  const btn = document.getElementById('menu-btn');
  const menu = document.getElementById('m');
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    menu.hidden = open;
  });
</script>
<style>
  .visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden;
    clip-path: inset(50%); white-space: nowrap; }
</style>`,
        },
        explanation: t('الـ button بيدي role وكيبورد ببلاش، الأيقونة ديكور (alt فاضي)، النص المخفي بصرياً هو الـ name، و aria-expanded بيوصف الحالة.', 'button gives role and keyboard support; the icon is decorative (empty alt); visually hidden text names it; aria-expanded conveys state.'),
      },
    ],
    interview: [
      {
        q: t('إيه أول قاعدة في ARIA؟', 'What is the first rule of ARIA?'),
        a: t(
          'متستخدمش ARIA لو فيه عنصر HTML native بيعمل نفس الحاجة. الـ native بيجيب semantics وسلوك وكيبورد ببلاش، والـ ARIA بيغير الـ semantics بس.',
          'Do not use ARIA if a native element provides the semantics and behaviour. Native elements bring role, behaviour and keyboard support for free; ARIA changes semantics only.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إزاي تعمل modal accessible؟', 'How do you build an accessible modal?'),
        a: t(
          'استخدم `<dialog>` و `showModal()`: بيعمل focus trap، Esc يقفل، والخلفية inert. ادّيله اسم بـ `aria-labelledby`، وانقل الـ focus لأول عنصر جواه، ورجّع الـ focus للزرار اللي فتحه لما يتقفل.',
          'Use `<dialog>` with `showModal()`: it traps focus, closes on Esc and makes the background inert. Name it via `aria-labelledby`, move focus inside on open and return focus to the trigger on close.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إيه الـ inert attribute؟', 'What is the inert attribute?')],
      },
      {
        q: t('aria-label vs aria-labelledby vs aria-describedby؟', 'aria-label vs aria-labelledby vs aria-describedby?'),
        a: t(
          '`aria-label` اسم كنص مباشر. `aria-labelledby` الاسم من عنصر تاني ظاهر (أحسن لأنه بيتترجم مع الصفحة). `aria-describedby` وصف إضافي بيتقري بعد الاسم (تلميح، رسالة خطأ).',
          '`aria-label` provides a name as a literal string. `aria-labelledby` takes the name from another visible element (preferred, since it translates with the page). `aria-describedby` adds a description read after the name (hint, error).',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['html-semantic-elements', 'html-forms', 'html-form-validation', 'css-architecture'],
    realWorld: [
      t('GOV.UK و BBC بيختبروا كل component بـ screen readers قبل الـ release.', 'GOV.UK and the BBC test every component with screen readers before release.'),
      t('مكتبات زي Radix و Angular CDK بتطبق الـ ARIA patterns دي جاهزة.', 'Libraries such as Radix and Angular CDK ship these ARIA patterns ready-made.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 10
  {
    id: 'html-scripts-and-data',
    title: t('تحميل الـ Scripts (async/defer) والـ Data Attributes', 'Script Loading (async/defer) and Data Attributes'),
    summary: t(
      'إزاي `<script>` بيوقف الـ parser، والفرق بين العادي و async و defer و type=module، وإزاي تستخدم preload و preconnect، وإزاي `data-*` بيربط الـ HTML بالـ JS والـ CSS.',
      'How `<script>` blocks the parser, the difference between classic, async, defer and type=module, using preload and preconnect, and how `data-*` connects HTML to JS and CSS.',
    ),
    difficulty: 'intermediate',
    minutes: 16,
    prerequisites: ['html-document-structure', 'web-browser-rendering'],
    objectives: [
      t('تشرح ليه الـ script العادي render-blocking', 'Explain why a classic script is render-blocking'),
      t('تختار بين async و defer و module', 'Choose between async, defer and module'),
      t('تستخدم resource hints', 'Use resource hints'),
      t('تستخدم data attributes و dataset', 'Use data attributes and dataset'),
    ],
    sections: [
      sec('blocking', t('ليه الـ script بيوقف الصفحة؟', 'Why scripts block the page'), [
        p(
          "الـ HTML parser بيقرا من فوق لتحت. لما يقابل `<script src>` عادي، **بيقف** — بيحمل الملف وينفذه، وبعدين يكمل. ليه؟ لأن الـ script ممكن يعمل `document.write` ويغير الـ HTML اللي جاي. يعني script تقيل في الـ head = شاشة بيضا.",
          'The HTML parser reads top to bottom. When it meets a classic `<script src>`, it **stops** — downloads and executes the file, then resumes. Why? Because the script might call `document.write` and change the upcoming HTML. A heavy script in the head means a blank screen.',
        ),
        diagram(`
          gantt
            dateFormat X
            axisFormat %s
            section classic
            parse HTML       :a1, 0, 3
            download script  :crit, a2, 3, 6
            execute          :crit, a3, 6, 8
            parse rest       :a4, 8, 11
            section async
            parse HTML       :b1, 0, 5
            download in bg   :b2, 1, 5
            execute - parser paused :crit, b3, 5, 7
            parse rest       :b4, 7, 11
            section defer
            parse HTML       :c1, 0, 10
            download in bg   :c2, 1, 5
            execute after parse :c3, 10, 12
        `, t('مقارنة classic و async و defer', 'classic vs async vs defer')),
      ]),
      sec('compare', t('async vs defer vs module', 'async vs defer vs module'), [
        table(
          ['', t('عادي', 'Classic'), 'async', 'defer', 'type="module"'],
          [t('بيوقف الـ parser وقت التحميل؟', 'Blocks parsing while downloading?'), t('أيوه', 'Yes'), t('لأ', 'No'), t('لأ', 'No'), t('لأ', 'No')],
          [t('إمتى بيتنفذ؟', 'Runs when?'), t('فوراً', 'Immediately'), t('أول ما يوصل', 'As soon as downloaded'), t('بعد الـ parsing، قبل DOMContentLoaded', 'After parsing, before DOMContentLoaded'), t('زي defer', 'Like defer')],
          [t('الترتيب مضمون؟', 'Order preserved?'), t('أيوه', 'Yes'), t('لأ', 'No'), t('أيوه', 'Yes'), t('أيوه', 'Yes')],
          [t('مناسب لـ', 'Use for'), t('نادراً', 'Rarely'), t('analytics، ads مستقلة', 'Independent analytics/ads'), t('كود التطبيق', 'App code'), t('كود حديث بـ import', 'Modern code using import')],
        ),
        code('html', `
          <head>
            <script src="/app.js" defer></script>
            <script src="https://analytics.example/a.js" async></script>
            <script type="module" src="/main.js"></script>
            <script nomodule src="/legacy.js"></script>
          </head>
        `, {
          notes: [
            [2, 'الـ default الصح لكود التطبيق: بيحتاج الـ DOM كامل وبيحافظ على الترتيب.', 'The right default for app code: needs the full DOM and keeps order.'],
            [3, 'async: مستقل، ميهمناش ترتيبه.', 'async: independent, order does not matter.'],
            [4, 'الـ module بيبقى deferred تلقائياً و strict mode و ليه scope خاص.', 'Modules are deferred automatically, run in strict mode and have their own scope.'],
            [5, 'nomodule بيتنفذ بس في المتصفحات القديمة اللي مبتفهمش modules (legacy).', 'nomodule only runs in legacy browsers that lack module support.'],
          ],
        }),
        playground({
          title: t('شوف ترتيب التنفيذ', 'Observe execution order'),
          html: `
            <p id="out">loading...</p>
            <script>console.log('1. inline classic script — DOM so far:', document.querySelectorAll('p').length, 'p');</script>
            <script type="module">console.log('3. module (deferred) — #late exists?', !!document.getElementById('late'));</script>
            <p id="late">late paragraph</p>
          `,
          js: `
            document.addEventListener('DOMContentLoaded', () => console.log('4. DOMContentLoaded'));
            console.log('2. playground js');
          `,
        }),
        mistake(
          "تحط `async` على scripts معتمدين على بعض (jQuery وبعده plugin) — ممكن الـ plugin يوصل الأول ويضرب error.",
          'Putting `async` on interdependent scripts (jQuery then a plugin) — the plugin may arrive first and throw.',
        ),
        info(
          "الـ CSS كمان render-blocking: المتصفح مش بيرسم حاجة قبل ما الـ stylesheets اللي في الـ head توصل. والـ script العادي بيستنى الـ CSS اللي قبله يخلص. التفاصيل في [[web-browser-rendering]].",
          'CSS is render-blocking too: nothing paints until head stylesheets arrive, and a classic script waits for preceding CSS. Details in [[web-browser-rendering]].',
        ),
      ]),
      sec('hints', t('Resource Hints', 'Resource hints'), [
        code('html', `
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
          <link rel="preload" href="/fonts/cairo.woff2" as="font" type="font/woff2" crossorigin>
          <link rel="modulepreload" href="/chunks/cart.js">
          <img src="hero.avif" fetchpriority="high" alt="...">
          <link rel="dns-prefetch" href="https://cdn.example">
        `, {
          notes: [
            [1, 'preconnect: DNS + TCP + TLS بدري لـ origin هتحتاجه أكيد.', 'preconnect: DNS + TCP + TLS early for an origin you will definitely use.'],
            [2, 'preload: حمّل الملف ده دلوقتي بأولوية عالية (الخطوط مستخبية جوه الـ CSS فالمتصفح بيكتشفها متأخر).', 'preload: fetch this now with high priority (fonts hide inside CSS, so they are discovered late).'],
            [4, '`fetchpriority="high"` لصورة الـ LCP.', '`fetchpriority="high"` for the LCP image.'],
          ],
        }),
        warn(
          "متعملش preload لكل حاجة — كل preload بينافس على الـ bandwidth، ولو مستخدمتوش في 3 ثواني Chrome بيطلع warning.",
          'Do not preload everything — each preload competes for bandwidth, and Chrome warns if a preload is unused within ~3 seconds.',
        ),
      ]),
      sec('data-attributes', t('الـ Data Attributes', 'Data attributes'), [
        p(
          "الـ `data-*` attributes بتخليك تخزن داتا مخصصة على أي عنصر من غير ما تخترع attributes مش valid. في JS بتوصلها من `element.dataset` (والـ kebab-case بيتحول لـ camelCase)، وفي CSS بالـ attribute selector.",
          '`data-*` attributes let you store custom data on any element without inventing invalid attributes. In JS read them via `element.dataset` (kebab-case becomes camelCase); in CSS target them with attribute selectors.',
        ),
        playground({
          title: t('dataset و CSS attribute selectors', 'dataset and CSS attribute selectors'),
          html: `
            <ul id="menu">
              <li data-id="12" data-price="45" data-spicy-level="2" data-status="available">كشري صغير</li>
              <li data-id="13" data-price="70" data-spicy-level="0" data-status="sold-out">كشري كبير</li>
            </ul>
          `,
          css: `
            body { font-family: system-ui; }
            li { cursor: pointer; padding: 4px; }
            li[data-status="sold-out"] { text-decoration: line-through; color: #999; }
            li::after { content: " — " attr(data-price) " ج"; color: #2563eb; }
          `,
          js: `
            document.getElementById('menu').addEventListener('click', (e) => {
              const li = e.target.closest('li');
              if (!li) return;
              const { id, price, spicyLevel, status } = li.dataset;
              console.log({ id, price: Number(price), spicyLevel, status });
            });
          `,
        }),
        ul(
          ['القيم دايماً strings — حوّل بـ `Number()` أو `JSON.parse`.', 'Values are always strings — convert with `Number()` or `JSON.parse`.'],
          ['الـ `data-spicy-level` بيبقى `dataset.spicyLevel`.', '`data-spicy-level` → `dataset.spicyLevel`.'],
          ['مناسبة لـ: IDs، حالات للـ CSS، hooks للـ tests (`data-testid`).', 'Good for: IDs, CSS state hooks, test hooks (`data-testid`).'],
        ),
        mistake(
          "تخزن داتا حساسة أو كبيرة في data attributes — أي حد يشوفها في View Source، ومش بديل عن الـ state management.",
          'Storing sensitive or large data in data attributes — anyone can read it in View Source, and it is no substitute for state management.',
        ),
        h('template و noscript', 'template and noscript'),
        code('html', `
          <template id="row-tpl">
            <li class="item"><span class="name"></span></li>
          </template>
          <noscript>الموقع ده محتاج JavaScript.</noscript>
        `, {
          notes: [[1, 'محتوى الـ template مش بيترندر ولا بيتنفذ لحد ما تعمله clone بالـ JS.', 'template content is neither rendered nor executed until cloned via JS.']],
        }),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي واحد بيضمن الترتيب ومش بيوقف الـ parser؟', 'Which preserves order and does not block parsing?'),
        options: [t('عادي', 'Classic'), 'async', 'defer', t('inline', 'Inline')].map((x) => (typeof x === 'string' ? t(x, x) : x)),
        answer: 2,
        explanation: t('defer بيتنفذ بالترتيب بعد الـ parsing.', 'defer executes in order after parsing.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`<script type="module">` سلوكه الافتراضي؟', 'Default behaviour of `<script type="module">`?'),
        options: [t('blocking', 'Blocking'), t('deferred', 'Deferred'), t('async', 'Async'), t('مش بيتنفذ', 'Not executed')],
        answer: 1,
        explanation: t('الـ modules deferred تلقائياً (إلا لو حطيت async).', 'Modules are deferred by default (unless marked async).'),
        difficulty: 'intermediate',
      },
      {
        q: t('`data-user-id="7"` بتوصله في JS إزاي؟', 'How do you read `data-user-id="7"` in JS?'),
        options: ['el.dataset.userId', 'el.dataset["user-id"]', 'el.data.userId', 'el.userId'].map((x) => t(x, x)),
        answer: 0,
        explanation: t('الـ kebab-case بيتحول camelCase، والقيمة string "7".', 'kebab-case maps to camelCase; the value is the string "7".'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('حسّن تحميل صفحة', 'Optimise a page\'s loading'),
        difficulty: 'intermediate',
        requirements: [
          t('الـ head فيه: jquery.js، slider.js (معتمد على jquery)، analytics.js، وخط Cairo من Google Fonts. كلهم classic.', 'The head has jquery.js, slider.js (depends on jquery), analytics.js and the Cairo font from Google Fonts — all classic.'),
          t('اعمل rewrite عشان الـ parser ميتوقفش والترتيب يتحافظ عليه.', 'Rewrite so parsing is never blocked and order is preserved.'),
        ],
        solution: {
          lang: 'html',
          code: `<head>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo&display=swap">
  <script src="/jquery.js" defer></script>
  <script src="/slider.js" defer></script>
  <script src="https://analytics.example/analytics.js" async></script>
</head>`,
        },
        explanation: t('defer للاتنين المعتمدين على بعض عشان الترتيب، async للـ analytics المستقل، و preconnect لأصلين الخطوط، و `display=swap` يمنع النص الخفي.', 'defer for the dependent pair to keep order, async for independent analytics, preconnect for the font origins, and `display=swap` avoids invisible text.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين async و defer.', 'Explain async vs defer.'),
        a: t(
          'الاتنين بيحملوا في الخلفية من غير ما يوقفوا الـ parser. async بيتنفذ أول ما يوصل (ممكن يقاطع الـ parsing) ومن غير ترتيب. defer بيستنى لحد ما الـ parsing يخلص وينفذ بالترتيب قبل DOMContentLoaded. defer لكود التطبيق، async للسكربتات المستقلة.',
          'Both download in the background without blocking the parser. async executes as soon as it arrives (possibly interrupting parsing) with no ordering guarantee. defer waits until parsing finishes and executes in document order before DOMContentLoaded. Use defer for app code and async for independent scripts.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('وإيه سلوك type=module؟', 'And type=module?')],
        mistakes: [t('تقول إن async بيستنى الـ DOM.', 'Claiming async waits for the DOM.')],
      },
      {
        q: t('ليه زمان كنا بنحط الـ scripts في آخر الـ body؟', 'Why did we use to put scripts at the end of body?'),
        a: t(
          'عشان الـ parser يخلص الـ HTML ويعرض المحتوى قبل ما الـ script يوقفه، والـ DOM يبقى جاهز. دلوقتي `defer` في الـ head أحسن لأن التحميل بيبدأ بدري جداً بالتوازي مع الـ parsing.',
          'So the parser finished and rendered content before scripts blocked it, and the DOM was ready. Today `defer` in the head is better because downloading starts much earlier, in parallel with parsing.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['html-document-structure', 'web-browser-rendering', 'browser', 'js-basics'],
    realWorld: [
      t('Vite و Angular CLI بيطلعوا `<script type="module">` تلقائياً في الـ build.', 'Vite and the Angular CLI emit `<script type="module">` automatically in builds.'),
      t('Playwright و Testing Library بيعتمدوا على `data-testid` كـ selectors ثابتة.', 'Playwright and Testing Library rely on `data-testid` as stable selectors.'),
    ],
  },
];
