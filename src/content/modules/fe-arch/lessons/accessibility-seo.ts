import { t, p, ul, code, table, tip, info, warn, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'fe-arch-accessibility-seo',
  title: t('الـ Accessibility والـ SEO في تطبيقات الـ SPA', 'Accessibility and SEO in SPAs'),
  summary: t(
    'إزاي تبني واجهة يقدر يستخدمها الكل (keyboard، screen readers، تباين) حسب WCAG، وإزاي تخلي تطبيق JavaScript يتفهرس صح في محركات البحث (rendering، metadata، structured data).',
    'How to build UIs everyone can use (keyboard, screen readers, contrast) per WCAG, and how to make a JavaScript app index correctly in search engines (rendering, metadata, structured data).',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الجودة والأمان', 'Quality and Security'),
  prerequisites: ['fe-arch-component-architecture', 'fe-arch-web-vitals'],
  objectives: [
    t('تطبق مبادئ WCAG الأساسية: semantic HTML، keyboard، focus، labels، contrast', 'Apply core WCAG principles: semantic HTML, keyboard, focus, labels, contrast'),
    t('تعرف إمتى تستخدم ARIA وإمتى لأ', 'Know when to use ARIA and when not to'),
    t('تحل مشاكل الـ SPA: إعلان تغيير الصفحة و إدارة الـ focus', 'Solve SPA issues: announcing route changes and managing focus'),
    t('تجهز الـ SEO: rendering strategy، metadata، canonical، structured data', 'Prepare SEO: rendering strategy, metadata, canonical, structured data'),
  ],
  sections: [
    sec('why', t('ليه a11y؟', 'Why a11y?'), [
      p(
        "حوالي 15% من الناس عندهم نوع من الإعاقة — بصرية، حركية، سمعية، أو إدراكية. وكمان: حد إيده مكسورة بيستخدم الكيبورد بس، حد في الشمس مش شايف الألوان الباهتة. والـ a11y في دول كتير **قانون** (ADA، European Accessibility Act من 2025). والجميل إن الـ semantic HTML اللي بيساعد screen readers هو نفسه اللي بيساعد Google.",
        "About 15% of people have some disability — visual, motor, hearing or cognitive. Also: someone with a broken arm uses only the keyboard, someone in sunlight cannot see faint colors. In many countries a11y is **law** (ADA, European Accessibility Act from 2025). And the semantic HTML that helps screen readers is the same that helps Google.",
      ),
      table(
        [t('مبدأ WCAG (POUR)', 'WCAG principle (POUR)'), t('معناه', 'Meaning'), t('مثال', 'Example')],
        ['Perceivable', t('المحتوى ممكن يتدرك', 'Content can be perceived'), t('`alt` للصور، captions، contrast 4.5:1', '`alt` text, captions, 4.5:1 contrast')],
        ['Operable', t('ممكن يتشغل بأي وسيلة', 'Operable by any input'), t('كل حاجة بالكيبورد، focus ظاهر', 'Everything via keyboard, visible focus')],
        ['Understandable', t('مفهوم ومتوقع', 'Understandable and predictable'), t('رسائل خطأ واضحة، `lang`', 'Clear error messages, `lang`')],
        ['Robust', t('بيشتغل مع الـ assistive tech', 'Works with assistive tech'), t('HTML صحيح، ARIA صح', 'Valid HTML, correct ARIA')],
      ),
    ]),
    sec('semantic', t('الـ Semantic HTML أولًا', 'Semantic HTML first'), [
      code('html', `
        <!-- bad: invisible to keyboard and screen readers -->
        <div class="btn" onclick="save()">Save</div>
        <div class="input-wrap"><span>Email</span><input /></div>

        <!-- good: free keyboard, focus, role and name -->
        <button type="button" onclick="save()">Save</button>
        <label for="email">Email</label>
        <input id="email" type="email" autocomplete="email" aria-describedby="email-err" aria-invalid="true" />
        <p id="email-err">Enter a valid email like name@example.com</p>

        <header>…</header><nav aria-label="Main">…</nav><main id="main">…</main><footer>…</footer>
      `, {
        notes: [
          [2, 'الـ div مش بياخد focus ولا بيشتغل بـ Enter/Space ومالوش role.', 'A div is not focusable, ignores Enter/Space and has no role.'],
          [6, '`<button>` بيدّيك كل ده ببلاش.', '`<button>` gives you all of that for free.'],
          [8, '`aria-describedby` بيربط رسالة الخطأ بالحقل فالـ screen reader يقراها.', '`aria-describedby` ties the error to the field so screen readers announce it.'],
          [11, 'الـ landmarks بتخلي مستخدم الـ screen reader ينط بين أجزاء الصفحة.', 'Landmarks let screen-reader users jump between page regions.'],
        ],
      }),
      warn(
        "القاعدة الأولى للـ ARIA: **ما تستخدمش ARIA** لو فيه عنصر HTML بيعمل نفس الحاجة. ARIA غلط أسوأ من مفيش ARIA (زي `role=\"button\"` على div من غير keyboard handling).",
        "The first rule of ARIA: **do not use ARIA** when a native HTML element does the job. Wrong ARIA is worse than none (e.g. `role=\"button\"` on a div without keyboard handling).",
      ),
    ]),
    sec('spa', t('مشاكل خاصة بالـ SPA', 'SPA-specific problems'), [
      p(
        "في موقع عادي، كل navigation بيعمل page load فالـ screen reader بيقرا العنوان الجديد والـ focus بيرجع لأول الصفحة. في الـ SPA الـ URL بيتغير بس من غير ما حد يعرف — المستخدم الكفيف ممكن ما يعرفش إن الصفحة اتغيرت.",
        "On a classic site every navigation is a page load: the screen reader reads the new title and focus returns to the top. In an SPA only the URL changes silently — a blind user may not know the page changed.",
      ),
      code('tsx', `
        function RouteAnnouncer() {
          const location = useLocation();
          const [message, setMessage] = useState('');
          useEffect(() => {
            const h1 = document.querySelector('main h1') as HTMLElement | null;
            document.title = \`\${h1?.textContent ?? 'Page'} | Shop\`;
            setMessage(\`Navigated to \${h1?.textContent ?? document.title}\`);
            h1?.setAttribute('tabindex', '-1');
            h1?.focus();
          }, [location.pathname]);
          return <div aria-live="polite" className="sr-only">{message}</div>;
        }
      `, {
        notes: [
          [6, 'حدّث الـ title — مهم للـ a11y والـ SEO والـ tabs.', 'Update the title — important for a11y, SEO and tabs.'],
          [9, 'انقل الـ focus للعنوان الجديد عشان مستخدم الكيبورد يبدأ من أول المحتوى.', 'Move focus to the new heading so keyboard users start at the content.'],
          [11, '`aria-live` region بيخلي الـ screen reader يعلن الرسالة.', 'An `aria-live` region makes the screen reader announce the message.'],
        ],
      }),
      info(
        "Next.js و Angular Router فيهم route announcer مدمج (Angular بيحدث الـ title من `title` في الـ route). React Router محتاج تعمله بنفسك.",
        "Next.js and the Angular Router include route announcement (Angular updates the title from the route `title`). React Router needs you to build it.",
      ),
      ul(
        ["Modals: focus trap جوه، `Esc` يقفل، والـ focus يرجع للزرار اللي فتحه. `<dialog>` الأصلي بيعمل أغلب ده.", "Modals: trap focus inside, `Esc` closes, focus returns to the trigger. Native `<dialog>` does most of this."],
        ["Skip link: `<a href=\"#main\">Skip to content</a>` أول عنصر في الصفحة.", "Skip link: `<a href=\"#main\">Skip to content</a>` as the first element."],
        ["متشيلش الـ outline: استخدم `:focus-visible` بستايل واضح.", "Never remove outlines: style `:focus-visible` clearly."],
        ["Toasts وتحديثات async: `aria-live=\"polite\"` أو `role=\"status\"`.", "Toasts and async updates: `aria-live=\"polite\"` or `role=\"status\"`."],
      ),
    ]),
    sec('testing-a11y', t('اختبار الـ a11y', 'Testing a11y'), [
      ul(
        ["أوتوماتيك: axe DevTools، Lighthouse، `eslint-plugin-jsx-a11y`، `@axe-core/playwright` في الـ CI — بيمسكوا حوالي 30-40% من المشاكل.", "Automated: axe DevTools, Lighthouse, `eslint-plugin-jsx-a11y`, `@axe-core/playwright` in CI — they catch roughly 30-40% of issues."],
        ["يدوي: اقفل الماوس وامشي في الـ flow كله بـ Tab/Shift+Tab/Enter/Esc.", "Manual: unplug the mouse and walk the whole flow with Tab/Shift+Tab/Enter/Esc."],
        ["Screen reader: NVDA (Windows)، VoiceOver (Mac/iOS)، TalkBack (Android).", "Screen readers: NVDA (Windows), VoiceOver (Mac/iOS), TalkBack (Android)."],
        ["Zoom 200% و الوضع الـ high contrast.", "Zoom to 200% and high-contrast mode."],
      ),
      code('typescript', `
        import AxeBuilder from '@axe-core/playwright';
        test('checkout has no a11y violations', async ({ page }) => {
          await page.goto('/checkout');
          const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
          expect(results.violations).toEqual([]);
        });
      `),
    ]),
    sec('seo', t('الـ SEO لتطبيقات JavaScript', 'SEO for JavaScript apps'), [
      p(
        "Google بيشغل JavaScript، بس على مرحلتين (crawl ثم render في queue) وده ممكن يتأخر، ومحركات تانية و social previews مش بتشغل JS خالص. عشان كده الصفحات العامة المهمة لازم يوصل HTML كامل من السيرفر: SSR أو SSG (شوف [[nextjs]] و [[angular]]).",
        "Google runs JavaScript, but in two phases (crawl then a queued render) that can lag, and other engines and social previews do not run JS at all. So important public pages must deliver complete HTML from the server: SSR or SSG (see [[nextjs]] and [[angular]]).",
      ),
      code('html', `
        <head>
          <title>Running Sneakers X1 – 1,250 EGP | Shop</title>
          <meta name="description" content="Lightweight running sneakers with free delivery in Cairo." />
          <link rel="canonical" href="https://shop.com/products/sneakers-x1" />
          <link rel="alternate" hreflang="ar" href="https://shop.com/ar/products/sneakers-x1" />
          <meta property="og:title" content="Running Sneakers X1" />
          <meta property="og:image" content="https://shop.com/og/sneakers-x1.jpg" />
          <script type="application/ld+json">
            { "@context": "https://schema.org", "@type": "Product", "name": "Running Sneakers X1",
              "offers": { "@type": "Offer", "price": "1250", "priceCurrency": "EGP", "availability": "https://schema.org/InStock" } }
          </script>
        </head>
      `, {
        notes: [
          [2, 'title فريد لكل صفحة وفيه الكلمة المهمة.', 'A unique title per page containing the key term.'],
          [4, 'الـ canonical بيمنع duplicate content من query params (`?utm=...`).', 'Canonical prevents duplicate content from query params (`?utm=...`).'],
          [8, 'الـ structured data بيدّي rich results (السعر والتقييم في نتائج البحث).', 'Structured data enables rich results (price and rating in search results).'],
        ],
      }),
      ul(
        ["روابط حقيقية `<a href>` مش `onClick` على div — الـ crawler بيتبع الـ href بس.", "Real `<a href>` links, not `onClick` on divs — crawlers only follow hrefs."],
        ["URLs نضيفة وثابتة (`/products/sneakers-x1`) مش `#/product?id=42`.", "Clean stable URLs (`/products/sneakers-x1`), not `#/product?id=42`."],
        ["`sitemap.xml` و `robots.txt`، و status codes صح (404 حقيقي مش 200 بصفحة \"مش موجود\").", "`sitemap.xml` and `robots.txt`, and correct status codes (a real 404, not a 200 \"not found\" page)."],
        ["الأداء (Core Web Vitals) جزء من الترتيب.", "Performance (Core Web Vitals) is a ranking signal."],
      ),
      mistake(
        "SPA بيرجع 200 لكل URL حتى لو المنتج اتمسح — Google بيفهرس صفحات \"soft 404\". في SSR رجّع 404 فعلي، أو `noindex` في الـ CSR.",
        "An SPA returning 200 for every URL even for deleted products — Google indexes \"soft 404\" pages. With SSR return a real 404, or `noindex` in CSR.",
      ),
      best(
        "اعمل a11y و SEO جزء من الـ Definition of Done وجزء من الـ design system — مش مرحلة في الآخر.",
        "Make a11y and SEO part of the Definition of Done and of the design system — not a final phase.",
      ),
      tip(
        "الـ `alt` text بيخدم الاتنين: screen readers و Google Images. اوصف الصورة بمعناها في السياق، والصور الديكور `alt=\"\"`.",
        "`alt` text serves both: screen readers and Google Images. Describe the image's meaning in context; decorative images get `alt=\"\"`.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أقل نسبة تباين لنص عادي حسب WCAG AA؟', 'Minimum contrast ratio for normal text under WCAG AA?'),
      options: ['4.5:1', '3:1', '7:1'],
      answer: 0,
      explanation: t('3:1 للنص الكبير، 7:1 لمستوى AAA.', '3:1 for large text, 7:1 for AAA.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه المشكلة في `<div onClick>` كزرار؟', 'What is wrong with `<div onClick>` as a button?'),
      options: [t('مش focusable ومالوش role ولا keyboard', 'Not focusable, no role, no keyboard support'), t('أبطأ', 'Slower'), t('مش بيشتغل في Safari', 'Does not work in Safari')],
      answer: 0,
      explanation: t('`<button>` بيدي كل ده تلقائي.', '`<button>` provides all of it automatically.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه SSR مهم للـ SEO رغم إن Google بيشغل JS؟', 'Why does SSR matter for SEO even though Google runs JS?'),
      options: [t('الـ render متأخر ومحركات و previews تانية مش بتشغل JS', 'Rendering is delayed and other engines/previews do not run JS'), t('Google ما بيشغلش JS', 'Google does not run JS'), t('SSR أرخص', 'SSR is cheaper')],
      answer: 0,
      explanation: t('HTML كامل من أول request أضمن.', 'Complete HTML on the first request is safer.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صلّح modal مش accessible', 'Fix an inaccessible modal'),
      difficulty: 'intermediate',
      requirements: [
        t('Modal معمول بـ div، ما بيقفلش بـ Esc، والـ focus بيهرب ورا', 'A div-based modal that ignores Esc and lets focus escape behind it'),
        t('استخدم `<dialog>` ورجّع الـ focus للزرار', 'Use `<dialog>` and return focus to the trigger'),
      ],
      solution: {
        lang: 'tsx',
        code: `function ConfirmDialog({ open, onClose, title, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const trigger = useRef<Element | null>(null);

  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) { trigger.current = document.activeElement; d.showModal(); }
    if (!open && d.open) { d.close(); (trigger.current as HTMLElement | null)?.focus(); }
  }, [open]);

  return (
    <dialog ref={ref} aria-labelledby="dlg-title" onClose={onClose} onCancel={onClose}>
      <h2 id="dlg-title">{title}</h2>
      {children}
      <button type="button" onClick={onClose}>Cancel</button>
    </dialog>
  );
}`,
      },
      explanation: t(
        '`showModal()` بيعمل focus trap و inert للخلفية وبيقفل بـ Esc (event `cancel`). `aria-labelledby` بيدي الـ dialog اسم، وبنرجّع الـ focus للعنصر اللي فتحه.',
        '`showModal()` traps focus, makes the background inert and closes on Esc (`cancel` event). `aria-labelledby` names the dialog, and focus returns to the opener.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تخلي SPA accessible؟', 'How do you make an SPA accessible?'),
      a: t(
        "Semantic HTML و landmarks، كل حاجة بالكيبورد مع `:focus-visible`، labels للفورم وأخطاء مربوطة بـ `aria-describedby`، إعلان تغيير الـ route وتحريك الـ focus، modals بـ focus trap، `aria-live` للتحديثات، contrast كفاية، واختبار بـ axe في الـ CI ويدوي بالكيبورد و screen reader.",
        "Semantic HTML and landmarks, full keyboard support with `:focus-visible`, form labels and errors linked via `aria-describedby`, route-change announcements and focus moves, focus-trapped modals, `aria-live` for updates, sufficient contrast, and axe tests in CI plus manual keyboard and screen-reader checks.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تحسن الـ SEO لتطبيق React؟', 'How do you improve SEO for a React app?'),
      a: t(
        "SSR/SSG للصفحات العامة (Next.js)، metadata فريدة لكل صفحة، canonical و hreflang، structured data، روابط `<a href>` حقيقية، sitemap، status codes صح، و Core Web Vitals كويسة.",
        "SSR/SSG for public pages (Next.js), unique metadata per page, canonical and hreflang, structured data, real `<a href>` links, a sitemap, correct status codes, and good Core Web Vitals.",
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['fe-arch-design-systems', 'fe-arch-web-vitals', 'fe-arch-testing-strategies', 'html', 'nextjs'],
  realWorld: [
    t('مواقع حكومية وبنوك ملزمة بـ WCAG 2.1 AA.', 'Government and bank sites are legally bound to WCAG 2.1 AA.'),
    t('Rich results للمنتجات بتزود الـ click-through rate.', 'Product rich results raise click-through rates.'),
  ],
};

export default lesson;
