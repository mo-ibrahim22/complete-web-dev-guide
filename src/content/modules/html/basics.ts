import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const htmlBasicsLessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1
  {
    id: 'html-document-structure',
    title: t('يعني إيه HTML؟ وهيكل الصفحة', 'What is HTML? Document Structure'),
    summary: t(
      'الـ HTML لغة markup بتوصف معنى المحتوى. هنشرح الـ DOCTYPE والـ head والـ body والعناصر والـ attributes والـ void elements.',
      'HTML is a markup language that describes the meaning of content. We cover DOCTYPE, head, body, elements, attributes and void elements.',
    ),
    difficulty: 'beginner',
    minutes: 15,
    prerequisites: ['web-internet-and-www'],
    objectives: [
      t('تكتب هيكل صفحة HTML5 صحيح من الذاكرة', 'Write a valid HTML5 document skeleton from memory'),
      t('تفهم الـ DOCTYPE و standards mode', 'Understand DOCTYPE and standards mode'),
      t('تفرق بين الـ element والـ tag والـ attribute', 'Distinguish elements, tags and attributes'),
      t('تعرف الـ void elements وقواعد الـ nesting', 'Know void elements and nesting rules'),
    ],
    sections: [
      sec('what', t('يعني إيه HTML؟', 'What is HTML?'), [
        p(
          "الـ **HTML** (HyperText Markup Language) مش لغة برمجة — مفيهاش if ولا loops. هي لغة **markup**: بتحط \"علامات\" حوالين المحتوى عشان تقول معناه: ده عنوان، ده paragraph، ده link، ده زرار. المتصفح بيقرا العلامات دي ويبني منها الـ DOM. افتكر الـ HTML هو الهيكل الخرساني للبيت، والـ CSS هو الدهان والديكور، والـ JavaScript هو الكهربا والأجهزة.",
          '**HTML** (HyperText Markup Language) is not a programming language — it has no ifs or loops. It is a **markup** language: it wraps content in "tags" that state its meaning: this is a heading, this a paragraph, this a link, this a button. The browser reads these tags and builds the DOM. Picture HTML as the concrete structure of a house, CSS as the paint and decor, and JavaScript as the electricity and appliances.',
        ),
        code('html', `
          <a href="https://example.com" target="_blank">Visit us</a>
        `, {
          notes: [
            [1, '`<a ...>` هو الـ opening tag، و `</a>` الـ closing tag، و\"Visit us\" هو الـ content. الكل مع بعض اسمه **element**.', '`<a ...>` is the opening tag, `</a>` the closing tag, "Visit us" the content. Together they form an **element**.'],
            [1, '`href` و `target` دول **attributes**: معلومات إضافية بشكل `name=\"value\"`.', '`href` and `target` are **attributes**: extra information as `name="value"`.'],
          ],
        }),
      ]),
      sec('skeleton', t('هيكل الصفحة', 'The document skeleton'), [
        code('html', `
          <!DOCTYPE html>
          <html lang="ar" dir="rtl">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>مطعم أبو طارق | المنيو</title>
              <link rel="stylesheet" href="styles.css">
            </head>
            <body>
              <h1>أهلاً بيك</h1>
              <p>أحسن كشري في مصر.</p>
              <script src="app.js" defer></script>
            </body>
          </html>
        `, {
          notes: [
            [1, 'بيقول للمتصفح يستخدم **standards mode**. من غيره المتصفح يدخل **quirks mode** ويقلد سلوك متصفحات التسعينات (box model مختلف مثلاً).', 'Tells the browser to use **standards mode**. Without it the browser falls into **quirks mode**, emulating 1990s behaviour (e.g. a different box model).'],
            [2, '`lang` مهم لقارئات الشاشة ومحركات البحث، و `dir=\"rtl\"` بيقلب اتجاه الصفحة للعربي.', '`lang` matters for screen readers and search engines; `dir="rtl"` flips direction for Arabic.'],
            [4, 'الـ encoding — لازم يبقى في أول 1024 byte عشان العربي ميطلعش رموز غريبة.', 'Character encoding — must appear in the first 1024 bytes so Arabic text is not garbled.'],
            [5, 'من غيره الموبايل هيعرض الصفحة كأنها desktop بعرض 980px ويصغرها — شوف [[responsive-fundamentals]].', 'Without it mobile browsers render at a 980px desktop width and zoom out — see [[responsive-fundamentals]].'],
            [6, 'العنوان اللي بيظهر في التاب ونتايج جوجل.', 'Shown in the tab and in search results.'],
            [12, '`defer` يخلي السكربت يتنفذ بعد الـ parsing — شوف [[html-scripts-and-data]].', '`defer` runs the script after parsing — see [[html-scripts-and-data]].'],
          ],
        }),
        diagram(t(`
          flowchart TB
            DOC["Document"] --> DT["DOCTYPE html"]
            DOC --> HTML["html lang dir"]
            HTML --> HEAD["head: معلومات عن الصفحة - مش ظاهرة"]
            HTML --> BODY["body: المحتوى الظاهر"]
            HEAD --> M1["meta charset"]
            HEAD --> M2["meta viewport"]
            HEAD --> TI["title"]
            HEAD --> LI["link stylesheet"]
            BODY --> HD["header / nav"]
            BODY --> MA["main"]
            BODY --> FO["footer"]
            BODY --> SC["script defer"]
            MA --> H1["h1"]
            MA --> AR["article / section"]
        `, `
          flowchart TB
            DOC["Document"] --> DT["DOCTYPE html"]
            DOC --> HTML["html lang dir"]
            HTML --> HEAD["head: metadata - not rendered"]
            HTML --> BODY["body: visible content"]
            HEAD --> M1["meta charset"]
            HEAD --> M2["meta viewport"]
            HEAD --> TI["title"]
            HEAD --> LI["link stylesheet"]
            BODY --> HD["header / nav"]
            BODY --> MA["main"]
            BODY --> FO["footer"]
            BODY --> SC["script defer"]
            MA --> H1["h1"]
            MA --> AR["article / section"]
        `), t('شجرة الـ HTML document', 'The HTML document tree')),
        table(
          [t('الجزء', 'Part'), t('بيحتوي على', 'Contains'), t('ظاهر؟', 'Visible?')],
          ['<head>', 'meta, title, link, style, script, base', t('لأ', 'No')],
          ['<body>', t('كل المحتوى: نصوص، صور، forms...', 'All content: text, images, forms…'), t('أيوه', 'Yes')],
        ),
      ]),
      sec('elements-attributes', t('العناصر والـ attributes', 'Elements and attributes'), [
        p(
          "فيه **global attributes** ينفع تحطها على أي عنصر: `id` (فريد في الصفحة)، `class` (لتجميع العناصر للـ CSS)، `style`، `title`، `lang`، `dir`، `hidden`، `tabindex`، و `data-*`. وفيه attributes خاصة بعناصر معينة زي `href` للـ `<a>` و `src` للـ `<img>`.",
          '**Global attributes** work on any element: `id` (unique per page), `class` (groups elements for CSS), `style`, `title`, `lang`, `dir`, `hidden`, `tabindex` and `data-*`. Other attributes are element-specific, like `href` on `<a>` and `src` on `<img>`.',
        ),
        p(
          "**Boolean attributes** وجودها لوحده معناه `true`: `<input disabled>`. خلي بالك: `disabled=\"false\"` برضه معناها disabled! عشان تلغيها لازم تشيل الـ attribute خالص.",
          '**Boolean attributes** mean `true` by their mere presence: `<input disabled>`. Careful: `disabled="false"` is still disabled! To turn it off, remove the attribute entirely.',
        ),
        h('الـ Void elements', 'Void elements'),
        p(
          "فيه عناصر مينفعش يبقى جواها محتوى، فملهاش closing tag: `<br>`، `<hr>`، `<img>`، `<input>`، `<meta>`، `<link>`، `<source>`، `<track>`، `<area>`، `<col>`، `<embed>`، `<wbr>`. كتابة `<br />` بالـ slash مسموحة في HTML5 بس ملهاش أي تأثير (موروثة من XHTML، و JSX بيطلبها).",
          'Some elements can never have content, so they have no closing tag: `<br>`, `<hr>`, `<img>`, `<input>`, `<meta>`, `<link>`, `<source>`, `<track>`, `<area>`, `<col>`, `<embed>`, `<wbr>`. Writing `<br />` is allowed in HTML5 but has no effect (an XHTML legacy; JSX requires it).',
        ),
        mistake(
          "تكتب `<div />` فاكر إنه self-closing. في HTML الـ slash بيتجاهل والـ div فاضل مفتوح، فكل اللي بعده يدخل جواه! الـ self-closing موجود بس في الـ void elements و SVG و JSX.",
          'Writing `<div />` expecting self-closing. In HTML the slash is ignored and the div stays open, swallowing everything after it! Self-closing only exists for void elements, SVG and JSX.',
        ),
        h('قواعد الـ nesting', 'Nesting rules'),
        code('html', `
          <!-- ❌ overlapping tags -->
          <p><strong>Hot <em>offer</strong></em></p>

          <!-- ✅ close in reverse order -->
          <p><strong>Hot <em>offer</em></strong></p>

          <!-- ❌ block inside p: the browser auto-closes the p -->
          <p>Menu <div>Koshary</div></p>
        `, {
          notes: [
            [8, 'الـ parser هيقفل الـ `<p>` قبل الـ `<div>` ويعمل `<p></p>` فاضي في الآخر — الـ DOM مش هيبقى زي ما كتبت.', 'The parser closes the `<p>` before the `<div>` and creates an empty `<p></p>` at the end — the DOM will not match your markup.'],
          ],
        }),
        playground({
          title: t('جرب: عدل الصفحة وشوف النتيجة', 'Try it: edit the page and see the result'),
          html: `
            <h1>مطعم أبو طارق</h1>
            <p>أحسن <strong>كشري</strong> في <em>وسط البلد</em>.</p>
            <p>Line one<br>Line two</p>
            <hr>
            <a href="#menu" title="Jump to menu">See the menu</a>
            <p id="menu" class="note" hidden>This paragraph is hidden by the hidden attribute.</p>
          `,
          css: `
            body { font-family: system-ui, sans-serif; padding: 16px; }
            .note { color: crimson; }
          `,
          js: `
            const p = document.getElementById('menu');
            console.log('hidden?', p.hidden);
            console.log('tagName:', p.tagName, '| class:', p.className);
          `,
        }),
      ]),
      sec('comments-validity', t('الـ comments والـ validation والـ HTML5', 'Comments, validation and HTML5'), [
        code('html', `
          <!-- This is a comment: visible in View Source, not rendered -->
        `),
        warn(
          "الـ comments بتتبعت للمستخدم وتتشاف في View Source. متكتبش فيها passwords أو ملاحظات داخلية.",
          'Comments are shipped to the user and visible in View Source. Never put passwords or internal notes in them.',
        ),
        p(
          "الـ HTML المكتوب غلط غالباً هيشتغل لأن المتصفح بيصلحه، لكن التصليح ده ممكن يكون مختلف عن اللي إنت عايزه، ويأثر على الـ CSS والـ JS والـ accessibility. استخدم **W3C Validator** أو إضافة زي HTMLHint.",
          'Invalid HTML usually still renders because browsers repair it, but the repair may differ from your intent and affect CSS, JS and accessibility. Use the **W3C Validator** or a linter such as HTMLHint.',
        ),
        version(
          "الـ HTML حالياً **Living Standard** بيتطور باستمرار من WHATWG — مفيش HTML6. \"HTML5\" بقى اسم عام للـ HTML الحديث: semantic elements، audio/video، form types جديدة، canvas، و APIs زي localStorage.",
          'HTML is now a **Living Standard** maintained by WHATWG — there is no HTML6. "HTML5" is a general label for modern HTML: semantic elements, audio/video, new form types, canvas and APIs like localStorage.',
        ),
        best(
          "ابدأ أي ملف بـ snippet ثابت: DOCTYPE، `lang`، `charset`، `viewport`، `title`. في VS Code اكتب `!` ودوس Tab.",
          'Start every file with the fixed snippet: DOCTYPE, `lang`, `charset`, `viewport`, `title`. In VS Code type `!` and press Tab.',
        ),
        tip(
          "الـ `id` لازم يبقى unique في الصفحة. لو كررته، `getElementById` هيرجع أول واحد بس والـ labels والـ anchors هتبوظ.",
          '`id` must be unique per page. Duplicates make `getElementById` return only the first match and break labels and anchors.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي بيحصل لو شلت `<!DOCTYPE html>`؟', 'What happens if you remove `<!DOCTYPE html>`?'),
        options: [t('الصفحة مش هتفتح', 'The page will not open'), t('المتصفح يدخل quirks mode', 'The browser enters quirks mode'), t('مفيش أي فرق', 'No difference'), t('الـ JavaScript يقف', 'JavaScript stops')],
        answer: 1,
        explanation: t('Quirks mode بيغير سلوك حاجات زي الـ box model وحسابات الارتفاع.', 'Quirks mode changes behaviours such as the box model and height calculations.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي واحد void element؟', 'Which is a void element?'),
        options: [t('<div>', '<div>'), t('<img>', '<img>'), t('<p>', '<p>'), t('<span>', '<span>')],
        answer: 1,
        explanation: t('`<img>` ملوش محتوى ولا closing tag.', '`<img>` has no content and no closing tag.'),
        difficulty: 'beginner',
      },
      {
        q: t('`<button disabled=\"false\">` هيبقى؟', '`<button disabled="false">` will be…'),
        options: [t('enabled', 'Enabled'), t('disabled', 'Disabled'), t('error', 'An error'), t('مخفي', 'Hidden')],
        answer: 1,
        explanation: t('الـ boolean attribute وجوده يعني true أياً كانت القيمة.', 'A boolean attribute is true by presence, regardless of value.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `<meta charset=\"UTF-8\">` لازم يبقى بدري في الـ head؟', 'Why must `<meta charset="UTF-8">` come early in head?'),
        options: [t('عشان SEO', 'For SEO'), t('لازم في أول 1024 byte عشان المتصفح يفك النص صح', 'It must be within the first 1024 bytes so text decodes correctly'), t('عشان الـ CSS', 'For CSS'), t('مش لازم', 'It need not be')],
        answer: 1,
        explanation: t('المتصفح بيحدد الـ encoding بدري؛ لو اتأخر ممكن يعيد الـ parsing أو العربي يبوظ.', 'The browser determines encoding early; if late it may re-parse or garble Arabic.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('ابني صفحة مطعم بسيطة', 'Build a simple restaurant page'),
        difficulty: 'beginner',
        requirements: [
          t('هيكل HTML5 كامل بالعربي (`lang=\"ar\" dir=\"rtl\"`).', 'A complete HTML5 skeleton in Arabic (`lang="ar" dir="rtl"`).'),
          t('عنوان `h1`، وفقرتين، وخط فاصل `hr`، ولينك لرقم تليفون `tel:`.', 'An `h1`, two paragraphs, an `hr`, and a `tel:` phone link.'),
          t('اعمل validate في W3C Validator من غير أخطاء.', 'Validate with the W3C Validator with zero errors.'),
        ],
        hints: [t('اللينك: `<a href=\"tel:+201001234567\">`.', 'Link: `<a href="tel:+201001234567">`.')],
        expected: t('صفحة RTL سليمة 100% في الـ validator.', 'A valid RTL page with no validator errors.'),
        solution: {
          lang: 'html',
          code: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>مطعم أبو طارق</title>
</head>
<body>
  <h1>مطعم أبو طارق</h1>
  <p>كشري طازة كل يوم من سنة 1950.</p>
  <hr>
  <p>للطلب: <a href="tel:+201001234567">0100 123 4567</a></p>
</body>
</html>`,
        },
        explanation: t('كل عنصر في مكانه: metadata في الـ head، محتوى في الـ body، و `tel:` بيفتح الاتصال على الموبايل.', 'Everything in its place: metadata in head, content in body; `tel:` opens the dialer on mobile.'),
      },
    ],
    interview: [
      {
        q: t('إيه وظيفة الـ DOCTYPE؟', 'What does the DOCTYPE do?'),
        a: t(
          'في HTML5 وظيفته الوحيدة إنه يخلي المتصفح يستخدم standards mode بدل quirks mode. مش بيحمل DTD ولا بيعمل validation. من غيره بتحصل اختلافات في الـ box model والـ table layout وحسابات النسب المئوية للارتفاع.',
          'In HTML5 its sole purpose is to trigger standards mode instead of quirks mode. It does not load a DTD or validate anything. Without it, the box model, table layout and percentage heights can behave differently.',
        ),
        level: 'beginner',
        kind: 'concept',
      },
      {
        q: t('إيه الفرق بين element و tag؟', 'What is the difference between an element and a tag?'),
        a: t(
          'الـ tag هو الـ syntax المكتوب (`<p>` و `</p>`). الـ element هو الكيان الكامل: opening tag + المحتوى + closing tag، وبعد الـ parsing بيبقى node في الـ DOM. الـ void elements عندها tag واحد بس.',
          'A tag is the written syntax (`<p>` and `</p>`). An element is the whole unit — opening tag, content, closing tag — which becomes a DOM node after parsing. Void elements have only a single tag.',
        ),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('اذكر 4 void elements.', 'Name four void elements.')],
      },
    ],
    related: ['html-text-content', 'html-semantic-elements', 'web-browser-rendering'],
    realWorld: [
      t('كل framework (React, Angular, Laravel Blade) في الآخر بيطلع HTML بنفس الهيكل ده.', 'Every framework (React, Angular, Laravel Blade) ultimately outputs HTML with this structure.'),
      t('المواقع العربية لازم `dir=\"rtl\"` و `lang=\"ar\"` عشان النطق والاتجاه الصح.', 'Arabic sites need `dir="rtl"` and `lang="ar"` for correct direction and pronunciation.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 2
  {
    id: 'html-text-content',
    title: t('النصوص واللينكات والقوائم و Block vs Inline', 'Text, Links, Lists and Block vs Inline'),
    summary: t(
      'الـ headings والـ paragraphs والـ links بكل أنواعها والـ lists والـ entities، والفرق بين العناصر الـ block والـ inline.',
      'Headings, paragraphs, all kinds of links, lists and entities, plus the difference between block and inline elements.',
    ),
    difficulty: 'beginner',
    minutes: 16,
    prerequisites: ['html-document-structure'],
    objectives: [
      t('تستخدم h1–h6 كهيكل منطقي مش كمقاسات خط', 'Use h1–h6 as a logical outline, not font sizes'),
      t('تعمل links داخلية وخارجية و mailto و tel و download بأمان', 'Create internal, external, mailto, tel and download links safely'),
      t('تختار بين ul و ol و dl', 'Choose between ul, ol and dl'),
      t('تفرق بين block و inline وتستخدم الـ entities', 'Tell block from inline and use entities'),
    ],
    sections: [
      sec('headings', t('الـ Headings والـ Paragraphs', 'Headings and paragraphs'), [
        p(
          "الـ `h1` لحد `h6` بيعملوا **outline** للصفحة زي فهرس الكتاب. قارئات الشاشة بتخلي المستخدم يتنقل بين العناوين، وجوجل بيفهم منها الموضوع. القاعدة: `h1` واحد للموضوع الرئيسي، ومتنطش مستويات (من `h2` لـ `h4` على طول).",
          '`h1` through `h6` form the page **outline**, like a book\'s table of contents. Screen readers let users jump between headings, and search engines infer topics from them. Rule: one `h1` for the main topic, and do not skip levels (`h2` straight to `h4`).',
        ),
        code('html', `
          <h1>دليل المطاعم في الإسكندرية</h1>
            <h2>مأكولات بحرية</h2>
              <h3>قدورة</h3>
              <h3>شعبان</h3>
            <h2>حلويات</h2>
              <h3>محمد أحمد</h3>
          <p>الـ paragraph بيتجمع فيه الكلام، والمسافات المتكررة
             والسطور الجديدة   بتتحول لمسافة واحدة.</p>
        `, {
          notes: [
            ['1-6', 'المسافات الزيادة قبل العناوين للتوضيح بس — HTML مبيهتمش بيها.', 'Indentation is only for readability — HTML ignores it.'],
            ['7-8', 'الـ **whitespace collapsing**: أي مسافات أو newlines متتالية = مسافة واحدة. عايز سطر جديد؟ `<br>` أو paragraph تاني.', '**Whitespace collapsing**: consecutive spaces/newlines become one space. Need a line break? Use `<br>` or another paragraph.'],
          ],
        }),
        mistake(
          "تستخدم `h3` عشان \"عايز خط صغير\". المقاس شغلة CSS؛ اختار مستوى العنوان حسب مكانه في الهيكل.",
          'Using `h3` because you "want smaller text". Size is a CSS concern; choose the heading level by its place in the outline.',
        ),
        h('عناصر النص الـ inline', 'Inline text semantics'),
        table(
          [t('العنصر', 'Element'), t('المعنى', 'Meaning'), t('مش زي', 'Not the same as')],
          ['<strong>', t('أهمية قوية', 'Strong importance'), t('`<b>`: لفت نظر من غير أهمية', '`<b>`: attention without importance')],
          ['<em>', t('تأكيد بيغير المعنى', 'Stress emphasis that changes meaning'), t('`<i>`: صوت مختلف (مصطلح أجنبي، اسم سفينة)', '`<i>`: alternate voice (foreign term, ship name)')],
          ['<mark>', t('تظليل للمطابقة (نتايج بحث)', 'Highlight for relevance (search hits)'), '-'],
          ['<code> / <kbd> / <pre>', t('كود / مفتاح كيبورد / نص بمسافاته', 'Code / keyboard input / preformatted text'), '-'],
          ['<abbr title>', t('اختصار', 'Abbreviation'), '-'],
          ['<time datetime>', t('تاريخ/وقت قابل للقراءة آلياً', 'Machine-readable date/time'), '-'],
          ['<q> / <blockquote>', t('اقتباس inline / block', 'Inline / block quotation'), '-'],
          ['<small>', t('ملاحظات جانبية (حقوق، شروط)', 'Side comments (legal, fine print)'), '-'],
        ),
      ]),
      sec('links', t('الـ Links', 'Links'), [
        p(
          "الـ `<a>` (anchor) هو اللي عمل الويب \"web\". الـ `href` ممكن يبقى:",
          'The `<a>` (anchor) is what makes the web a "web". Its `href` can be:',
        ),
        code('html', `
          <a href="https://www.talabat.com">Absolute URL</a>
          <a href="/menu/koshary">Root-relative</a>
          <a href="../about.html">Relative to current file</a>
          <a href="#reviews">Same-page fragment</a>
          <a href="mailto:info@example.com?subject=Order">Email</a>
          <a href="tel:+201001234567">Call</a>
          <a href="/files/menu.pdf" download="menu-2026.pdf">Download menu</a>
          <a href="https://partner.com" target="_blank" rel="noopener noreferrer">Partner</a>
        `, {
          notes: [
            [2, 'بيبدأ من root الدومين — أأمن من الـ relative في المواقع الكبيرة.', 'Starts at the domain root — sturdier than relative paths on large sites.'],
            [4, 'بيعمل scroll للعنصر اللي `id=\"reviews\"`.', 'Scrolls to the element with `id="reviews"`.'],
            [7, '`download` بيحمل الملف بدل ما يفتحه (لنفس الـ origin بس).', '`download` saves instead of navigating (same-origin only).'],
            [8, '`target=\"_blank\"` يفتح تاب جديد. `noopener` بيمنع الصفحة التانية توصل لـ `window.opener`. المتصفحات الحديثة بتعمله تلقائي، بس كتابته صريحة أوضح.', '`target="_blank"` opens a new tab. `noopener` stops the new page from accessing `window.opener`; modern browsers imply it, but being explicit is clearer.'],
          ],
        }),
        mistake(
          "تعمل links بنص زي \"اضغط هنا\" أو \"المزيد\". قارئ الشاشة بيعرض قايمة بكل اللينكات، فهتلاقي 10 \"اضغط هنا\" مالهمش معنى. اكتب نص بيوصف الوجهة: \"اقرا سياسة الاسترجاع\".",
          'Using link text like "click here" or "more". Screen readers list all links, yielding ten meaningless "click here"s. Describe the destination: "Read the refund policy".',
        ),
        warn(
          "اللينك (`<a>`) للتنقل لصفحة/مكان، والزرار (`<button>`) لعمل أكشن. متعملش `<a href=\"#\" onclick=...>` كزرار.",
          'Links (`<a>`) navigate; buttons (`<button>`) perform actions. Do not use `<a href="#" onclick=...>` as a button.',
        ),
      ]),
      sec('lists', t('القوائم', 'Lists'), [
        code('html', `
          <ul>
            <li>Koshary</li>
            <li>Ful</li>
          </ul>

          <ol start="3" reversed>
            <li>Boil the pasta</li>
            <li>Fry the onions</li>
          </ol>

          <dl>
            <dt>Koshary</dt>
            <dd>Rice, lentils, pasta and tomato sauce.</dd>
            <dt>Hawawshi</dt>
            <dd>Bread stuffed with spiced minced meat.</dd>
          </dl>
        `, {
          notes: [
            [1, '`ul`: الترتيب مش مهم (مكونات، روابط navbar).', '`ul`: order does not matter (ingredients, nav links).'],
            [6, '`ol`: الترتيب مهم (خطوات). `start` و `reversed` و `type` بيتحكموا في الترقيم.', '`ol`: order matters (steps). `start`, `reversed` and `type` control numbering.'],
            [11, '`dl`: أزواج مصطلح/تعريف (FAQ، specs).', '`dl`: term/description pairs (FAQ, specs).'],
          ],
        }),
        tip(
          "الـ navbar في أغلب المواقع عبارة عن `<nav><ul><li><a>` — قارئ الشاشة بيقول \"list, 5 items\" فالمستخدم يعرف عدد الروابط.",
          'Most navbars are `<nav><ul><li><a>` — screen readers announce "list, 5 items" so users know the count.',
        ),
        mistake(
          "تحط أي حاجة غير `<li>` كابن مباشر لـ `<ul>`/`<ol>` (زي `<div>` أو `<a>`). ده HTML غلط.",
          'Placing anything other than `<li>` as a direct child of `<ul>`/`<ol>` (e.g. `<div>` or `<a>`). That is invalid HTML.',
        ),
      ]),
      sec('block-inline', t('Block vs Inline', 'Block vs inline'), [
        p(
          "كل عنصر ليه `display` افتراضي. العناصر الـ **block** (`div`، `p`، `h1`، `ul`، `section`) بتبدأ في سطر جديد وبتاخد العرض كله. العناصر الـ **inline** (`span`، `a`، `strong`، `em`، `img`) بتمشي جوه السطر وعرضها على قد محتواها، و `width`/`height` و margin الرأسي مش بيأثروا عليها (ما عدا الـ replaced elements زي `img`).",
          'Every element has a default `display`. **Block** elements (`div`, `p`, `h1`, `ul`, `section`) start on a new line and take the full width. **Inline** elements (`span`, `a`, `strong`, `em`, `img`) flow within the line, size to their content, and ignore `width`/`height` and vertical margins (except replaced elements like `img`).',
        ),
        playground({
          title: t('شوف الفرق بعينك', 'See the difference'),
          html: `
            <div class="b">div (block)</div>
            <div class="b">another div</div>
            <span class="i">span (inline)</span>
            <span class="i">another span</span>
            <a class="i" href="#">a link</a>
            <p>Text with <span class="i sized">a sized span</span> inside a paragraph.</p>
          `,
          css: `
            body { font-family: system-ui; padding: 12px; }
            .b { background: #dbeafe; border: 2px solid #3b82f6; margin: 4px 0; }
            .i { background: #fde68a; border: 2px solid #f59e0b; }
            /* width/height & vertical margin are ignored on inline elements: */
            .sized { width: 300px; height: 80px; margin: 40px; }
            /* Try: .sized { display: inline-block; } */
          `,
        }),
        info(
          "الـ HTML5 مبقاش يقسم العناصر رسمياً لـ block و inline؛ بقى عنده **content categories** (flow, phrasing, interactive...). بس عملياً الـ `display` الافتراضي هو اللي بيفرق — وتقدر تغيره بـ CSS. التفاصيل في [[css-box-model]].",
          'HTML5 no longer officially splits elements into block/inline; it uses **content categories** (flow, phrasing, interactive…). Practically, the default `display` is what matters — and CSS can change it. Details in [[css-box-model]].',
        ),
      ]),
      sec('entities', t('الـ HTML Entities', 'HTML entities'), [
        p(
          "بعض الحروف ليها معنى خاص في HTML (`<` بتبدأ tag، و `&` بتبدأ entity). عشان تعرضها كنص لازم تكتبها كـ **entity**:",
          'Some characters are special in HTML (`<` starts a tag, `&` starts an entity). To display them as text, write them as **entities**:',
        ),
        table(
          [t('الحرف', 'Character'), 'Entity', t('ملاحظة', 'Note')],
          ['<', '&lt;', t('لازم في النص', 'Required in text')],
          ['>', '&gt;', t('مستحسن', 'Recommended')],
          ['&', '&amp;', t('لازم لو بعدها اسم entity', 'Required when followed by an entity name')],
          ['"', '&quot;', t('جوه attribute بين `\"`', 'Inside double-quoted attributes')],
          [t('مسافة مش بتتكسر', 'Non-breaking space'), '&nbsp;', t('تمنع كسر السطر بين \"100\" و \"EGP\"', 'Keeps "100" and "EGP" together')],
          ['©  →  ™', '&copy; &rarr; &trade;', t('أو اكتب الحرف نفسه مع UTF-8', 'Or type the character directly with UTF-8')],
        ),
        code('html', `
          <p>Use the &lt;p&gt; tag for paragraphs.</p>
          <p>Price: 100&nbsp;EGP &mdash; Tom &amp; Jerry &copy; 2026</p>
        `, { output: 'Use the <p> tag for paragraphs.\nPrice: 100 EGP — Tom & Jerry © 2026' }),
        best(
          "مع UTF-8 اكتب الرموز مباشرة (© — ←)، واستخدم entities بس لـ `&lt;` و `&amp;` و `&nbsp;`. ومتستخدمش `&nbsp;` كتير عشان تعمل مسافات — دي شغلة CSS (`margin`، `gap`).",
          'With UTF-8 type symbols directly (© — ←) and use entities only for `&lt;`, `&amp;` and `&nbsp;`. Do not chain `&nbsp;` for spacing — that is CSS work (`margin`, `gap`).',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنسب عنصر لخطوات وصفة؟', 'Best element for recipe steps?'),
        options: [t('<ul>', '<ul>'), t('<ol>', '<ol>'), t('<dl>', '<dl>'), t('<div>', '<div>')],
        answer: 1,
        explanation: t('الترتيب مهم في الخطوات.', 'Order matters for steps.'),
        difficulty: 'beginner',
      },
      {
        q: t('`width: 200px` على `<span>` عادي؟', '`width: 200px` on a plain `<span>`?'),
        options: [t('بيشتغل', 'Works'), t('مبيأثرش لأنه inline', 'Has no effect because it is inline'), t('بيعمل error', 'Errors'), t('بيحوله block', 'Turns it into block')],
        answer: 1,
        explanation: t('العناصر الـ inline العادية بتتجاهل width/height.', 'Non-replaced inline elements ignore width/height.'),
        difficulty: 'beginner',
      },
      {
        q: t('عايز تعرض `<div>` كنص في الصفحة. تكتب إيه؟', 'How do you display `<div>` literally as text?'),
        options: [t('<div>', '<div>'), t('&lt;div&gt;', '&lt;div&gt;'), t('\\<div\\>', '\\<div\\>'), t('"<div>"', '"<div>"')],
        answer: 1,
        explanation: t('`&lt;` و `&gt;` بيتعرضوا كعلامات من غير ما يتفسروا tag.', '`&lt;` and `&gt;` render as brackets without being parsed as a tag.'),
        difficulty: 'beginner',
      },
      {
        q: t('الفرق بين `<strong>` و `<b>`؟', 'Difference between `<strong>` and `<b>`?'),
        options: [t('مفيش', 'None'), t('`strong` معناه أهمية، `b` شكل بس من غير معنى إضافي', '`strong` conveys importance; `b` is stylistic attention only'), t('`b` أحدث', '`b` is newer'), t('`strong` بيظهر أكبر', '`strong` renders larger')],
        answer: 1,
        explanation: t('الاتنين بيظهروا bold افتراضياً، بس المعنى مختلف.', 'Both render bold by default, but their semantics differ.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('صفحة FAQ لمحل', 'Shop FAQ page'),
        difficulty: 'beginner',
        requirements: [
          t('عنوان `h1` واحد وقسمين `h2` (التوصيل، الدفع).', 'One `h1` and two `h2` sections (Delivery, Payment).'),
          t('استخدم `dl` للأسئلة والأجوبة.', 'Use `dl` for questions and answers.'),
          t('لينك `mailto` ولينك خارجي بيفتح في تاب جديد بأمان.', 'A `mailto` link and an external link opening safely in a new tab.'),
          t('اكتب سعر بـ `&nbsp;` بين الرقم والعملة.', 'Write a price with `&nbsp;` between number and currency.'),
        ],
        expected: t('هيكل عناوين سليم ولينكات وصفية.', 'A clean heading outline and descriptive links.'),
        solution: {
          lang: 'html',
          code: `<h1>Frequently asked questions</h1>

<h2>Delivery</h2>
<dl>
  <dt>How long does delivery take?</dt>
  <dd>45 minutes inside Nasr City.</dd>
  <dt>Is delivery free?</dt>
  <dd>Free for orders above 200&nbsp;EGP.</dd>
</dl>

<h2>Payment</h2>
<dl>
  <dt>Which payment methods do you accept?</dt>
  <dd>Cash, cards and <a href="https://www.instapay.eg" target="_blank" rel="noopener noreferrer">InstaPay</a>.</dd>
</dl>

<p>Still need help? <a href="mailto:support@shop.example?subject=Question">Email our support team</a>.</p>`,
        },
        explanation: t('`dl` هو العنصر المعمول للأزواج سؤال/جواب، والعناوين بتعمل outline منطقي.', '`dl` is built for question/answer pairs, and headings form a logical outline.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين العناصر الـ block والـ inline؟', 'What is the difference between block and inline elements?'),
        a: t(
          'الـ block بيبدأ سطر جديد، بياخد العرض المتاح، وبيقبل width/height و margin/padding في كل الاتجاهات. الـ inline بيمشي مع النص، عرضه على قد محتواه، وبيتجاهل width/height والـ margin الرأسي. الـ inline-block بيمشي inline بس بيقبل الأبعاد. ده سلوك `display` الافتراضي ونقدر نغيره بـ CSS.',
          'Block elements start on a new line, fill available width and honour width/height and margins on all sides. Inline elements flow with text, size to content and ignore width/height and vertical margins. inline-block flows inline but accepts dimensions. These are default `display` values that CSS can change.',
        ),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('ليه `<img>` inline بس بيقبل width؟', 'Why does inline `<img>` accept width?')],
      },
      {
        q: t('ليه `rel=\"noopener\"` مهم مع `target=\"_blank\"`؟', 'Why does `rel="noopener"` matter with `target="_blank"`?'),
        a: t(
          'من غيره (في المتصفحات القديمة) الصفحة الجديدة تقدر توصل لـ `window.opener` وتعمل `opener.location = \"phishing\"` — اسمها **reverse tabnabbing**. الـ noopener بيقطع العلاقة. المتصفحات الحديثة بتطبقه افتراضياً، و `noreferrer` كمان بيخفي الـ Referer.',
          'Without it (in older browsers) the new page could access `window.opener` and set `opener.location` to a phishing page — **reverse tabnabbing**. noopener severs that link. Modern browsers apply it by default; `noreferrer` additionally hides the Referer.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['html-document-structure', 'html-semantic-elements', 'css-box-model'],
    realWorld: [
      t('الـ CMS زي WordPress بيطلع المقالات كـ h2/h3/p/ul عشان الـ SEO.', 'CMSs like WordPress output articles as h2/h3/p/ul for SEO.'),
      t('الـ breadcrumbs و الـ navbars مبنية بـ ol/ul جوه nav.', 'Breadcrumbs and navbars are built from ol/ul inside nav.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 3
  {
    id: 'html-semantic-elements',
    title: t('الـ Semantic HTML وميزات HTML5', 'Semantic HTML and HTML5 Features'),
    summary: t(
      'ليه `<nav>` أحسن من `<div class=\"nav\">`؟ الـ landmarks، و article vs section، والـ details والـ dialog وباقي ميزات HTML5.',
      'Why `<nav>` beats `<div class="nav">`: landmarks, article vs section, details, dialog and other HTML5 features.',
    ),
    difficulty: 'beginner',
    minutes: 16,
    prerequisites: ['html-text-content'],
    objectives: [
      t('تفرق بين semantic و non-semantic وتعرف فايدة كل واحد', 'Differentiate semantic and non-semantic elements and their purposes'),
      t('تبني layout صفحة بالـ landmarks الصح', 'Build a page layout with correct landmarks'),
      t('تختار بين article و section و div', 'Choose between article, section and div'),
      t('تستخدم details و dialog و figure بدل JavaScript', 'Use details, dialog and figure instead of JavaScript'),
    ],
    sections: [
      sec('why', t('ليه Semantic؟', 'Why semantics?'), [
        p(
          "العنصر الـ **semantic** بيوصف *معنى* المحتوى: `<nav>` يعني روابط تنقل، `<button>` يعني زرار. العنصر الـ **non-semantic** زي `<div>` و `<span>` مالوش معنى — مجرد صندوق. شكلهم ممكن يبقى واحد بالـ CSS، بس الفرق في اللي مش شايفه بعينك:",
          'A **semantic** element describes the *meaning* of content: `<nav>` means navigation links, `<button>` means a button. **Non-semantic** elements like `<div>` and `<span>` mean nothing — just boxes. CSS can make them look identical; the difference is in what you cannot see:',
        ),
        ul(
          ['**Accessibility**: قارئ الشاشة بيقول \"navigation\" و \"main\" ويخلي المستخدم ينط بينهم. الـ `<button>` بيتعمله focus بالـ Tab وبيشتغل بـ Enter و Space ببلاش.', '**Accessibility**: screen readers announce "navigation" and "main" and let users jump between them. `<button>` is focusable via Tab and activates with Enter and Space for free.'],
          ['**SEO**: محركات البحث بتفهم إن `<article>` هو المحتوى الأساسي و `<aside>` محتوى جانبي.', '**SEO**: search engines understand that `<article>` is primary content and `<aside>` is secondary.'],
          ['**Maintainability**: `<header>` أوضح بكتير من `<div class=\"top-wrapper-2\">`.', '**Maintainability**: `<header>` is far clearer than `<div class="top-wrapper-2">`.'],
          ['**Reader mode** و الـ extensions بتعتمد عليها.', '**Reader mode** and browser extensions rely on it.'],
        ),
        code('html', `
          <!-- ❌ div soup -->
          <div class="header"><div class="nav">...</div></div>
          <div class="content"><div class="post">...</div></div>
          <div class="btn" onclick="buy()">Buy</div>

          <!-- ✅ semantic -->
          <header><nav>...</nav></header>
          <main><article>...</article></main>
          <button type="button" onclick="buy()">Buy</button>
        `, {
          notes: [
            [4, 'الـ div ده مش هياخد focus بالكيبورد ومش هيتقري كزرار ومش هيشتغل بـ Enter.', 'This div is not keyboard-focusable, not announced as a button and ignores Enter.'],
            [9, 'كل ده ببلاش مع `<button>`.', 'All of that comes free with `<button>`.'],
          ],
        }),
      ]),
      sec('landmarks', t('الـ Landmarks وهيكل الصفحة', 'Landmarks and page layout'), [
        table(
          [t('العنصر', 'Element'), t('الاستخدام', 'Use'), 'ARIA role'],
          ['<header>', t('مقدمة الصفحة أو الـ section (لوجو، عنوان)', 'Intro of page or section (logo, title)'), t('banner (لو على مستوى الصفحة)', 'banner (page level)')],
          ['<nav>', t('مجموعة روابط تنقل رئيسية', 'Major navigation links'), 'navigation'],
          ['<main>', t('المحتوى الأساسي — واحد بس ظاهر في الصفحة', 'Primary content — only one visible per page'), 'main'],
          ['<article>', t('محتوى مستقل ينفع يتنشر لوحده (بوست، منتج، كومنت)', 'Self-contained, independently distributable (post, product, comment)'), 'article'],
          ['<section>', t('جزء موضوعي من الصفحة ليه عنوان', 'Thematic grouping with a heading'), t('region (لو ليه اسم)', 'region (when named)')],
          ['<aside>', t('محتوى جانبي (sidebar، إعلانات، روابط ذات صلة)', 'Tangential content (sidebar, ads, related links)'), 'complementary'],
          ['<footer>', t('نهاية الصفحة أو الـ section', 'End of page or section'), t('contentinfo (مستوى الصفحة)', 'contentinfo (page level)')],
        ),
        diagram(`
          flowchart TB
            subgraph BODY["body"]
              H["header: logo + nav"]
              subgraph M["main"]
                A1["article: post"]
                A2["section: comments"]
              end
              AS["aside: related posts"]
              F["footer: copyright, links"]
            end
            H --> M --> F
            M -.- AS
        `),
        playground({
          title: t('Layout semantic كامل', 'A full semantic layout'),
          html: `
            <header>
              <strong>Koshary Blog</strong>
              <nav><ul><li><a href="#">Home</a></li><li><a href="#">Recipes</a></li></ul></nav>
            </header>
            <main>
              <article>
                <h1>The perfect koshary</h1>
                <p><time datetime="2026-11-01">1 Nov 2026</time></p>
                <figure>
                  <div class="img">🍲</div>
                  <figcaption>Koshary with extra daqqa.</figcaption>
                </figure>
                <section>
                  <h2>Ingredients</h2>
                  <p>Rice, lentils, pasta…</p>
                </section>
              </article>
              <aside><h2>Related</h2><p>Ful medames recipe</p></aside>
            </main>
            <footer><small>© 2026 Koshary Blog</small></footer>
          `,
          css: `
            body { font-family: system-ui; margin: 0; }
            header, footer { background: #1e293b; color: white; padding: 12px; }
            header { display: flex; justify-content: space-between; align-items: center; }
            nav ul { display: flex; gap: 12px; list-style: none; margin: 0; padding: 0; }
            nav a { color: #93c5fd; }
            main { display: grid; grid-template-columns: 1fr 180px; gap: 16px; padding: 16px; }
            aside { background: #f1f5f9; padding: 8px; border-radius: 8px; }
            .img { font-size: 64px; text-align: center; background: #fef3c7; }
            figcaption { font-size: 14px; color: #64748b; }
          `,
        }),
      ]),
      sec('article-section-div', t('article vs section vs div', 'article vs section vs div'), [
        p(
          "اسأل نفسك بالترتيب: (1) هل المحتوى ده ينفع يتاخد لوحده ويتحط في RSS feed أو موقع تاني ويبقى مفهوم؟ ← `<article>`. (2) هل هو جزء موضوعي من حاجة أكبر وليه عنوان؟ ← `<section>`. (3) محتاجه بس عشان الـ styling أو الـ layout؟ ← `<div>`.",
          'Ask in order: (1) Could this content be lifted out and placed in an RSS feed or another site and still make sense? → `<article>`. (2) Is it a thematic part of something larger, with a heading? → `<section>`. (3) Do you only need it for styling or layout? → `<div>`.',
        ),
        mistake(
          "تبدل كل `div` بـ `section` عشان \"semantic\". الـ section من غير عنوان ملوش معنى ويعمل noise لقارئات الشاشة. الـ div مش غلط — هو الاختيار الصح للـ wrappers.",
          'Replacing every `div` with `section` "for semantics". A section without a heading is meaningless and adds screen-reader noise. `div` is not wrong — it is the right choice for wrappers.',
        ),
      ]),
      sec('html5-features', t('ميزات HTML5 اللي بتوفر JavaScript', 'HTML5 features that save JavaScript'), [
        h('details / summary — accordion من غير JS', 'details / summary — an accordion without JS'),
        playground({
          html: `
            <details name="faq" open>
              <summary>How long is delivery?</summary>
              <p>About 45 minutes.</p>
            </details>
            <details name="faq">
              <summary>Do you accept cards?</summary>
              <p>Yes, all major cards.</p>
            </details>

            <button id="open">Open dialog</button>
            <dialog id="dlg">
              <form method="dialog">
                <p>Confirm your order?</p>
                <button value="cancel">Cancel</button>
                <button value="ok">Confirm</button>
              </form>
            </dialog>
          `,
          css: `
            body { font-family: system-ui; padding: 12px; }
            details { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px; margin-bottom: 8px; }
            summary { cursor: pointer; font-weight: 600; }
            dialog::backdrop { background: rgb(0 0 0 / .4); }
          `,
          js: `
            const dlg = document.getElementById('dlg');
            document.getElementById('open').onclick = () => dlg.showModal();
            dlg.addEventListener('close', () => console.log('returnValue:', dlg.returnValue));
          `,
        }),
        ul(
          ['`<details>/<summary>`: accordion قابل للفتح بالكيبورد. الـ `name` المشترك بيخليهم exclusive (واحد مفتوح بس).', '`<details>/<summary>`: a keyboard-accessible accordion. A shared `name` makes them exclusive (one open at a time).'],
          ['`<dialog>` + `showModal()`: modal حقيقي بـ focus trap و Escape و `::backdrop` ومش محتاج z-index.', '`<dialog>` + `showModal()`: a true modal with focus trapping, Escape support, `::backdrop` and no z-index fights.'],
          ['`<form method=\"dialog\">`: الأزرار بتقفل الـ dialog وتحط قيمتها في `returnValue`.', '`<form method="dialog">`: buttons close the dialog and set `returnValue`.'],
          ['`<figure>/<figcaption>`: صورة/كود/جدول مع تعليق مرتبط بيها.', '`<figure>/<figcaption>`: an image/code/table with an associated caption.'],
          ['`<time datetime>`، `<mark>`، `<progress>`، `<meter>`، `<output>`، `<template>`، `<picture>`، `<canvas>`، `<video>`، `<audio>`.', '`<time datetime>`, `<mark>`, `<progress>`, `<meter>`, `<output>`, `<template>`, `<picture>`, `<canvas>`, `<video>`, `<audio>`.'],
          ['APIs جديدة: localStorage، Geolocation، Web Workers، drag and drop، History API.', 'New APIs: localStorage, Geolocation, Web Workers, drag and drop, the History API.'],
        ),
        version(
          "الـ `name` على `<details>` (accordion exclusive) مدعوم في كل المتصفحات الحديثة من 2024. الـ `<dialog>` مدعوم بالكامل من 2022.",
          'The `name` attribute on `<details>` (exclusive accordion) is supported in all modern browsers since 2024. `<dialog>` has been fully supported since 2022.',
        ),
        best(
          "قبل ما تكتب component بـ JavaScript، دور هل فيه عنصر native بيعمله. الـ native أسرع، accessible، وبيشتغل حتى لو الـ JS فشل.",
          'Before writing a JavaScript component, check for a native element that does it. Native is faster, accessible and works even when JS fails.',
        ),
        info(
          "عناصر قديمة اتشالت أو بقت obsolete: `<center>`، `<font>`، `<marquee>`، `<frame>`. لو شفتها في كود قديم استبدلها بـ CSS.",
          'Obsolete legacy elements: `<center>`, `<font>`, `<marquee>`, `<frame>`. Replace them with CSS when you meet them in old code.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('كومنت تحت بوست، أنسب عنصر؟', 'A comment under a blog post — best element?'),
        options: [t('<section>', '<section>'), t('<article>', '<article>'), t('<aside>', '<aside>'), t('<div>', '<div>')],
        answer: 1,
        explanation: t('الكومنت محتوى مستقل له كاتب وتاريخ؛ `article` جوه `article` مسموح.', 'A comment is self-contained with author and date; nested articles are allowed.'),
        difficulty: 'intermediate',
      },
      {
        q: t('كام `<main>` ظاهر ينفع في الصفحة؟', 'How many visible `<main>` elements per page?'),
        options: [t('واحد', 'One'), t('اتنين', 'Two'), t('أي عدد', 'Any number'), t('صفر', 'Zero')],
        answer: 0,
        explanation: t('`main` واحد بس ظاهر (التانيين لازم `hidden`).', 'Only one visible `main` (others must be `hidden`).'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `<button>` أحسن من `<div onclick>`؟', 'Why is `<button>` better than `<div onclick>`?'),
        options: [t('أسرع في الـ rendering', 'Renders faster'), t('بياخد focus وبيشتغل بالكيبورد وبيتقري كزرار تلقائي', 'Focusable, keyboard-operable and announced as a button automatically'), t('شكله أحلى', 'Looks nicer'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('الـ div محتاج tabindex و role و keydown handlers عشان يقرب للـ button.', 'A div needs tabindex, role and keydown handlers to approach a button.'),
        difficulty: 'beginner',
      },
      {
        q: t('أسهل طريقة لعمل modal accessible؟', 'Easiest accessible modal?'),
        options: [t('div + z-index', 'div + z-index'), t('<dialog> + showModal()', '<dialog> + showModal()'), t('alert()', 'alert()'), t('iframe', 'iframe')],
        answer: 1,
        explanation: t('`dialog` بيدي focus trap و Escape و backdrop ببلاش.', '`dialog` provides focus trapping, Escape and a backdrop for free.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('حول div soup لـ semantic', 'Convert div soup to semantic HTML'),
        difficulty: 'intermediate',
        requirements: [
          t('حول الكود ده: `<div class=\"top\"><div class=\"menu\"><a>Home</a></div></div><div class=\"posts\"><div class=\"post\"><div class=\"title\">Hi</div></div></div><div class=\"bottom\">©</div>`.', 'Convert: `<div class="top"><div class="menu"><a>Home</a></div></div><div class="posts"><div class="post"><div class="title">Hi</div></div></div><div class="bottom">©</div>`.'),
          t('استخدم landmarks و heading مناسب، وصلح الـ `<a>` اللي من غير href.', 'Use landmarks and a proper heading, and fix the `<a>` without href.'),
        ],
        expected: t('header/nav/main/article/h2/footer.', 'header/nav/main/article/h2/footer.'),
        solution: {
          lang: 'html',
          code: `<header>
  <nav aria-label="Main">
    <ul><li><a href="/">Home</a></li></ul>
  </nav>
</header>
<main>
  <h1>Latest posts</h1>
  <article>
    <h2>Hi</h2>
  </article>
</main>
<footer><small>©</small></footer>`,
        },
        explanation: t('كل div اتحول لعنصر بيوصف دوره، و `<a>` من غير `href` مش بياخد focus فضفنا `href`.', 'Each div became an element describing its role; an `<a>` without `href` is not focusable, so we added one.'),
      },
    ],
    interview: [
      {
        q: t('إيه هو semantic HTML وليه مهم؟', 'What is semantic HTML and why does it matter?'),
        a: t(
          'استخدام العناصر حسب معناها مش شكلها. بيحسن الـ accessibility (الـ landmarks والـ roles بتتعرض للـ assistive tech)، الـ SEO، وقابلية الصيانة، وبيدي سلوك مجاني زي keyboard support في `button` و validation في `input type=email`.',
          'Using elements for their meaning, not appearance. It improves accessibility (landmarks and roles exposed to assistive tech), SEO and maintainability, and grants free behaviour such as keyboard support on `button` and validation on `input type=email`.',
        ),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('امتى تستخدم div؟', 'When is a div appropriate?')],
      },
      {
        q: t('الفرق بين article و section؟', 'article vs section?'),
        a: t(
          '`article` محتوى مستقل منطقياً وينفع يتوزع لوحده (بوست، منتج، كومنت). `section` تجميع موضوعي جوه حاجة أكبر وعادة ليه heading. ممكن article فيه sections، أو section فيه articles (قسم \"أحدث المقالات\").',
          '`article` is independently meaningful and distributable (post, product, comment). `section` is a thematic grouping within something larger, usually with a heading. Articles may contain sections and sections may contain articles (a "Latest posts" section).',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['html-accessibility', 'html-seo-meta', 'html-text-content'],
    realWorld: [
      t('مواقع الأخبار بتستخدم article لكل خبر عشان Google News يفهمها.', 'News sites wrap each story in article so Google News can parse it.'),
      t('الـ design systems الحديثة (زي GOV.UK) بتعتمد على عناصر native زي details و dialog.', 'Modern design systems (e.g. GOV.UK) rely on native elements like details and dialog.'),
    ],
  },
];
