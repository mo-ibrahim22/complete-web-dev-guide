import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'responsive-layouts',
  title: t('Layouts Responsive بالـ Flexbox والـ Grid', 'Responsive Layouts with Flexbox and Grid'),
  summary: t(
    'إزاي تبني layouts بتتأقلم لوحدها من غير breakpoints كتير: Flexbox wrap، الـ Grid بـ `auto-fit` و `minmax()`، إعادة ترتيب الصفحة بـ `grid-template-areas`، وأشهر الـ layout patterns الجاهزة.',
    'Build layouts that adapt on their own with few breakpoints: Flexbox wrapping, Grid with `auto-fit` and `minmax()`, rearranging pages with `grid-template-areas`, and the most useful ready-made layout patterns.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  prerequisites: ['responsive-media-queries', 'css-flexbox', 'css-grid'],
  objectives: [
    t('تفرّق بين الـ layout اللي بيعتمد على breakpoints والـ intrinsic layout', 'Distinguish breakpoint-driven layouts from intrinsic layouts'),
    t('تستخدم `flex-wrap` و `flex-basis` عشان العناصر تنزل سطر جديد لوحدها', 'Use `flex-wrap` and `flex-basis` so items wrap on their own'),
    t('تكتب grid responsive بسطر واحد: `repeat(auto-fit, minmax(min(100%, 16rem), 1fr))`', 'Write a one-line responsive grid: `repeat(auto-fit, minmax(min(100%, 16rem), 1fr))`'),
    t('تعيد ترتيب صفحة كاملة بـ `grid-template-areas` جوه media query', 'Rearrange an entire page with `grid-template-areas` inside a media query'),
    t('تتجنب مشاكل الـ overflow و `100vh` والـ source order', 'Avoid overflow, `100vh` and source-order pitfalls'),
  ],
  sections: [
    sec('intrinsic', t('من الـ breakpoints للـ Intrinsic Layout', 'From breakpoints to intrinsic layout'), [
      p(
        "زمان كنا بنعمل الـ layout كده: 4 أعمدة على الـ desktop، media query عند 1024px تخليهم 3، وواحدة عند 768px تخليهم 2، وواحدة عند 480px تخليهم 1. المشكلة إن الـ breakpoints دي مربوطة بعرض **الشاشة**، مش بالمساحة اللي العنصر محتاجها فعلاً. لو حطيت نفس الـ grid جوه sidebar، الحسابات كلها بتبوظ.",
        "The classic approach: four columns on desktop, a media query at 1024px for three, another at 768px for two, and one at 480px for one. The problem is that those breakpoints are tied to the **screen** width, not to the space the content actually needs. Put the same grid inside a sidebar and all the math breaks.",
      ),
      p(
        "الـ **Intrinsic layout** (المصطلح بتاع Jen Simmons) فكرته إنك تقول للمتصفح **القواعد** (\"الكارت مايقلش عن 16rem، ووزّع المساحة الباقية بالتساوي\")، وهو يحسب عدد الأعمدة بنفسه. Flexbox و Grid معمولين للحسابات دي. الـ media queries بتفضل موجودة، بس للتغييرات **الكبيرة** في الهيكل (الـ sidebar ينتقل تحت، الـ navigation يتحول لـ menu)، مش لكل عدد أعمدة.",
        "**Intrinsic layout** (Jen Simmons' term) means giving the browser **rules** (\"a card is never narrower than 16rem; share the leftover space equally\") and letting it compute the column count itself. Flexbox and Grid were built for exactly that math. Media queries remain, but for **big** structural changes (the sidebar moves below, the nav becomes a menu), not for every column count.",
      ),
      diagram(t(`
        flowchart LR
          A["محتاج layout responsive"] --> B{"التغيير ده إيه؟"}
          B -->|"عدد أعمدة / التفاف عناصر"| C["Flexbox wrap أو Grid auto-fit — من غير media query"]
          B -->|"تغيير هيكل الصفحة"| D["Media query + grid-template-areas"]
          B -->|"الكومبوننت نفسه بيتغير حسب المكان"| E["Container query"]
      `, `
        flowchart LR
          A["Need a responsive layout"] --> B{"What kind of change?"}
          B -->|"Column count / item wrapping"| C["Flexbox wrap or Grid auto-fit — no media query"]
          B -->|"Page structure change"| D["Media query + grid-template-areas"]
          B -->|"Component changes by its slot"| E["Container query"]
      `), t('اختار الأداة حسب نوع التغيير', 'Pick the tool by the kind of change')),
      info('الـ container queries ليها درس لوحدها: [[responsive-container-queries]]. هنا هنركز على اللي Flexbox و Grid يقدروا يعملوه لوحدهم.', 'Container queries have their own lesson: [[responsive-container-queries]]. Here we focus on what Flexbox and Grid can do by themselves.'),
    ]),
    sec('flex-wrap', t('Flexbox: التفاف العناصر لوحدها', 'Flexbox: letting items wrap themselves'), [
      p(
        "السر في Flexbox هو التلاتة مع بعض: `flex-wrap: wrap` + `flex-basis` (العرض المفضّل) + `flex-grow` (اكبر عشان تملى الفاضي). لما مفيش مكان لعنصر بعرضه المفضّل، بينزل السطر اللي بعده، والعناصر اللي في السطر بتكبر تملى المساحة.",
        "The Flexbox secret is the trio: `flex-wrap: wrap` + `flex-basis` (preferred width) + `flex-grow` (expand to fill free space). When there is no room for an item at its preferred width, it wraps to the next line, and the items on each line grow to fill it.",
      ),
      code('css', `
        .tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .features {
          display: flex;
          flex-wrap: wrap;
          gap: 1.5rem;
        }
        .features > * {
          flex: 1 1 15rem;
        }
      `, {
        title: t('Cluster و Feature row', 'Cluster and feature row'),
        notes: [
          ['1-5', 'الـ **cluster**: tags أو أزرار بعرض المحتوى، بتلف لما المكان يخلص. مفيش ولا breakpoint.', 'The **cluster**: tags or buttons at content width that wrap when space runs out. Zero breakpoints.'],
          [13, '`flex: 1 1 15rem` = grow 1، shrink 1، basis 15rem. على شاشة 1200px هتلاقي 4 في السطر، على موبايل 360px واحد في السطر.', '`flex: 1 1 15rem` = grow 1, shrink 1, basis 15rem. On a 1200px screen you get four per row; on a 360px phone, one per row.'],
        ],
      }),
      h('الـ Sidebar pattern من غير media query', 'The sidebar pattern without a media query'),
      p(
        "ده من أذكى الـ patterns: الـ sidebar ليه عرض ثابت تقريباً، والـ main بياخد الباقي، ولما الـ main يبقى أضيق من حد معين، الاتنين ينزلوا تحت بعض. الحيلة إن الـ main عنده `flex-grow` ضخم جداً، و `min-inline-size` بنسبة مئوية.",
        "One of the cleverest patterns: the sidebar keeps a roughly fixed width, the main takes the rest, and once the main would get narrower than a threshold, the two stack. The trick is a huge `flex-grow` on the main plus a percentage `min-inline-size`.",
      ),
      code('css', `
        .with-sidebar {
          display: flex;
          flex-wrap: wrap;
          gap: 2rem;
        }
        .with-sidebar > aside {
          flex-basis: 16rem;
          flex-grow: 1;
        }
        .with-sidebar > main {
          flex-basis: 0;
          flex-grow: 999;
          min-inline-size: 60%;
        }
      `, {
        notes: [
          [7, 'العرض المفضّل للـ sidebar.', 'The sidebar\'s preferred width.'],
          ['11-12', 'basis صفر + grow 999 = الـ main بياخد كل المساحة الفاضية تقريباً، فالـ sidebar يفضل قريب من 16rem.', 'Zero basis plus grow 999 means the main takes nearly all free space, so the sidebar stays close to 16rem.'],
          [13, 'لو الـ main هيبقى أقل من 60% من الـ container، مايقدرش يفضل في نفس السطر، فيلف — والـ sidebar ياخد السطر كله.', 'If the main would drop below 60% of the container it cannot stay on the line, so it wraps — and the sidebar then fills a full row.'],
        ],
      }),
      tip('الـ pattern ده بيشتغل حسب عرض **الـ container** مش الشاشة، فلو حطيته في عمود ضيق هيتصرف صح لوحده. ده نوع من الـ container queries قبل ما تبقى موجودة.', 'This pattern responds to the **container** width, not the screen, so it behaves correctly inside a narrow column. It was a container query before container queries existed.'),
    ]),
    sec('grid-auto', t('Grid: `auto-fit` و `minmax()` — الـ grid اللي في سطر واحد', 'Grid: `auto-fit` and `minmax()` — the one-line grid'), [
      p(
        "ده أشهر سطر CSS في الـ responsive design، وبيعرف باسم **RAM** (Repeat, Auto, Minmax). بيعمل grid عدد أعمدته بيتغير لوحده حسب المساحة، وكل الأعمدة نفس العرض.",
        "This is the most famous line of CSS in responsive design, known as **RAM** (Repeat, Auto, Minmax). It produces a grid whose column count changes on its own with available space, with equal-width columns.",
      ),
      code('css', `
        .cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
          gap: 1.5rem;
        }
      `, {
        notes: [
          [3, '`minmax(16rem, 1fr)`: العمود مايقلش عن 16rem ويكبر لحد ما ياخد نصيبه من الباقي. `auto-fit`: اعمل أكبر عدد أعمدة ممكن يدخل.', '`minmax(16rem, 1fr)`: a column is at least 16rem and grows to its share of the rest. `auto-fit`: create as many columns as fit.'],
          [3, '`min(100%, 16rem)` بيمنع overflow أفقي لو الـ container نفسه أضيق من 16rem (موبايل 320px مع padding).', '`min(100%, 16rem)` prevents horizontal overflow when the container itself is narrower than 16rem (a 320px phone with padding).'],
        ],
      }),
      p(
        "إزاي المتصفح بيحسب؟ لو الـ container عرضه 900px والـ gap 24px: كام عمود بعرض 256px (16rem) يدخلوا؟ 3 أعمدة = 3×256 + 2×24 = 816px ✓، و 4 = 1096px ✗. يبقى 3 أعمدة، والـ 84px الفاضيين يتوزعوا عليهم بالـ `1fr`.",
        "How does the browser compute it? With a 900px container and a 24px gap: how many 256px (16rem) columns fit? Three = 3×256 + 2×24 = 816px ✓, four = 1096px ✗. So three columns, and the 84px leftover is shared through `1fr`.",
      ),
      h('`auto-fit` ضد `auto-fill`', '`auto-fit` vs `auto-fill`'),
      p(
        "الفرق بيبان بس لما العناصر **قليلة** ومش مالية السطر. `auto-fill` بيعمل الأعمدة الفاضية ويسيبها فاضية (العناصر بتفضل بعرض الـ minimum). `auto-fit` بيعمل الأعمدة برضه بس **يقفل** الفاضي منها لعرض صفر، فالعناصر الموجودة تكبر وتملى السطر.",
        "The difference only shows when there are **few** items that do not fill a row. `auto-fill` creates the empty tracks and keeps them (items stay near the minimum width). `auto-fit` creates them too but **collapses** empty tracks to zero, so the existing items stretch to fill the row.",
      ),
      table(
        [t('الحالة', 'Situation'), '`auto-fill`', '`auto-fit`'],
        [t('عناصر كتير تملى السطور', 'Many items filling rows'), t('نفس النتيجة', 'Same result'), t('نفس النتيجة', 'Same result')],
        [t('عنصرين بس في container عريض', 'Only two items in a wide container'), t('العنصرين صغيرين وفي مكان فاضي على اليمين', 'Two small items with empty space on the right'), t('العنصرين بيتمدوا ويملوا العرض', 'The two items stretch to fill the width')],
        [t('امتى أستخدمه', 'When to use'), t('كتالوج منتجات — عايز الكروت نفس الحجم دايماً', 'Product catalog — cards always the same size'), t('Features أو stats — عايز السطر يتملى', 'Features or stats — fill the row')],
      ),
      playground({
        title: t('جرب `auto-fit` و `auto-fill` — كبّر وصغّر الـ preview', 'Try `auto-fit` and `auto-fill` — resize the preview'),
        html: `
          <p>auto-fit</p>
          <div class="grid fit"><div>1</div><div>2</div></div>
          <p>auto-fill</p>
          <div class="grid fill"><div>1</div><div>2</div></div>
        `,
        css: `
          body { font-family: system-ui; padding: 1rem; }
          .grid { display: grid; gap: 0.75rem; margin-bottom: 1rem; outline: 2px dashed #94a3b8; }
          .fit  { grid-template-columns: repeat(auto-fit,  minmax(min(100%, 8rem), 1fr)); }
          .fill { grid-template-columns: repeat(auto-fill, minmax(min(100%, 8rem), 1fr)); }
          .grid > div { background: #6366f1; color: white; padding: 1.5rem; border-radius: 8px; text-align: center; }
        `,
      }),
    ]),
    sec('grid-areas', t('إعادة ترتيب الصفحة بـ `grid-template-areas`', 'Rearranging the page with `grid-template-areas`'), [
      p(
        "لما الهيكل نفسه بيتغير (الموبايل: كل حاجة تحت بعض؛ التابلت: sidebar جنب الـ main؛ الـ desktop: 3 أعمدة)، `grid-template-areas` بيخليك ترسم الـ layout كأنه خريطة، وتغير الخريطة بس جوه الـ media query. الـ HTML ثابت.",
        "When the structure itself changes (mobile: everything stacked; tablet: sidebar next to main; desktop: three columns), `grid-template-areas` lets you draw the layout like a map and swap only the map inside media queries. The HTML stays the same.",
      ),
      code('css', `
        .page {
          display: grid;
          min-block-size: 100dvh;
          grid-template-rows: auto 1fr auto auto;
          grid-template-areas:
            "header"
            "main"
            "aside"
            "footer";
          gap: 1rem;
        }
        .page > header { grid-area: header; }
        .page > main   { grid-area: main; }
        .page > aside  { grid-area: aside; }
        .page > footer { grid-area: footer; }

        @media (width >= 48rem) {
          .page {
            grid-template-columns: 16rem 1fr;
            grid-template-rows: auto 1fr auto;
            grid-template-areas:
              "header header"
              "aside  main"
              "footer footer";
          }
        }

        @media (width >= 80rem) {
          .page {
            grid-template-columns: 16rem minmax(0, 1fr) 20rem;
            grid-template-areas:
              "header header header"
              "aside  main   extra"
              "footer footer footer";
          }
        }
      `, {
        notes: [
          [3, '`100dvh` (dynamic viewport height) بدل `100vh` عشان شريط العنوان في الموبايل — تحت تفاصيل.', '`100dvh` (dynamic viewport height) instead of `100vh` because of the mobile address bar — details below.'],
          ['4-9', 'Mobile-first: عمود واحد، والـ main ياخد `1fr` من الارتفاع فالـ footer ينزل لتحت (الـ \"sticky footer\").', 'Mobile-first: one column, and main gets `1fr` of the height so the footer sits at the bottom (the \"sticky footer\").'],
          ['20-23', 'من التابلت: الـ aside جنب الـ main. لاحظ إن الشكل مرسوم حرفياً في الـ CSS.', 'From tablet: aside beside main. Notice the layout is literally drawn in the CSS.'],
          [29, '`minmax(0, 1fr)` بدل `1fr` عشان لو جوه الـ main code block أو جدول عريض مايفرتكش الـ grid.', '`minmax(0, 1fr)` instead of `1fr` so a wide code block or table inside main cannot blow out the grid.'],
        ],
      }),
      warn(
        "`grid-template-areas` و `order` بيغيروا الترتيب **البصري** بس. الـ screen readers وزرار Tab بيمشوا على ترتيب الـ HTML. لو الموبايل بيعرض الـ aside قبل الـ main بصرياً والـ HTML عكس كده، مستخدم الكيبورد هيتلخبط. خلي ترتيب الـ HTML منطقي ويكون هو الترتيب الأهم.",
        "`grid-template-areas` and `order` only change the **visual** order. Screen readers and the Tab key follow the HTML order. If mobile visually shows the aside before main while the HTML is the reverse, keyboard users get confused. Keep the HTML order logical and make it the order that matters most.",
      ),
    ]),
    sec('patterns', t('كتالوج الـ Layout Patterns', 'A catalog of layout patterns'), [
      p(
        "أغلب الصفحات اللي هتعملها مكونة من شوية patterns بتتكرر. لو حفظتهم، هتبني أي layout في دقايق ومن غير breakpoints تقريباً.",
        "Most pages you build are composed of a handful of recurring patterns. Memorize them and you can build almost any layout in minutes with nearly no breakpoints.",
      ),
      table(
        [t('الـ Pattern', 'Pattern'), t('الـ CSS الأساسي', 'Core CSS'), t('بيستخدم في', 'Used for')],
        ['Stack', '`display: flex; flex-direction: column; gap`', t('محتوى فورم، كارت، مقال', 'Form content, cards, articles')],
        ['Cluster', '`display: flex; flex-wrap: wrap; gap`', t('Tags، أزرار، روابط الـ navbar', 'Tags, buttons, navbar links')],
        ['RAM grid', '`repeat(auto-fit, minmax(min(100%, X), 1fr))`', t('كروت منتجات، معرض صور', 'Product cards, galleries')],
        ['Sidebar', t('flex wrap + `flex-grow: 999` + `min-inline-size: 60%`', 'flex wrap + `flex-grow: 999` + `min-inline-size: 60%`'), t('Dashboard، docs', 'Dashboards, docs')],
        ['Pancake stack', '`grid-template-rows: auto 1fr auto`', t('Header/main/footer مع footer تحت دايماً', 'Header/main/footer with footer always at bottom')],
        ['Center', '`max-inline-size: 65ch; margin-inline: auto; padding-inline`', t('صفحة مقال، فورم', 'Article page, forms')],
        ['Full-bleed', t('Grid بـ named lines', 'Grid with named lines'), t('مقال فيه صور بعرض الشاشة', 'Articles with edge-to-edge images')],
      ),
      h('الـ Full-bleed layout', 'The full-bleed layout'),
      code('css', `
        .article {
          display: grid;
          grid-template-columns:
            [full-start] minmax(1rem, 1fr)
            [content-start] min(65ch, 100% - 2rem) [content-end]
            minmax(1rem, 1fr) [full-end];
        }
        .article > * { grid-column: content; }
        .article > .full-bleed { grid-column: full; }
      `, {
        notes: [
          ['3-6', '3 أعمدة: هامش مرن، عمود محتوى أقصاه 65ch، هامش مرن. الأسماء `content-start`/`content-end` بتعمل area اسمها `content` تلقائي.', 'Three columns: flexible gutter, a content column capped at 65ch, flexible gutter. Naming lines `content-start`/`content-end` creates an implicit `content` area.'],
          [8, 'كل الأولاد في عمود المحتوى المقروء.', 'All children sit in the readable content column.'],
          [9, 'الصورة أو الـ banner يمتد من أول الشاشة لآخرها — من غير negative margins ولا `100vw` (اللي بيعمل scroll أفقي بسبب الـ scrollbar).', 'An image or banner spans edge to edge — no negative margins and no `100vw` (which causes horizontal scroll because of the scrollbar).'],
        ],
      }),
      playground({
        title: t('Dashboard كامل: Sidebar pattern + RAM grid + Cluster', 'A full dashboard: sidebar pattern + RAM grid + cluster'),
        html: `
          <div class="with-sidebar">
            <aside>
              <h3>القائمة</h3>
              <nav class="cluster"><a href="#">Orders</a><a href="#">Users</a><a href="#">Reports</a></nav>
            </aside>
            <main>
              <div class="cards">
                <div class="card">Revenue<br><b>120K</b></div>
                <div class="card">Orders<br><b>842</b></div>
                <div class="card">Users<br><b>3.1K</b></div>
                <div class="card">Refunds<br><b>12</b></div>
              </div>
            </main>
          </div>
        `,
        css: `
          body { font-family: system-ui; margin: 0; padding: 1rem; }
          .with-sidebar { display: flex; flex-wrap: wrap; gap: 1rem; }
          .with-sidebar > aside { flex-basis: 12rem; flex-grow: 1; background: #f1f5f9; padding: 1rem; border-radius: 8px; }
          .with-sidebar > main { flex-basis: 0; flex-grow: 999; min-inline-size: 60%; }
          .cluster { display: flex; flex-wrap: wrap; gap: 0.5rem; }
          .cluster a { background: #e0e7ff; padding: 0.25rem 0.75rem; border-radius: 999px; text-decoration: none; }
          .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr)); gap: 0.75rem; }
          .card { background: #6366f1; color: white; padding: 1rem; border-radius: 8px; }
          .card b { font-size: 1.5rem; }
        `,
      }),
      tip('صغّر الـ preview ببطء: هتلاقي الكروت تقل من 4 لـ 2 لـ 1، والـ sidebar ينزل فوق الـ main — وكل ده من غير ولا media query.', 'Shrink the preview slowly: cards go from four to two to one, and the sidebar moves above main — all without a single media query.'),
    ]),
    sec('mistakes-best', t('مشاكل شائعة وأفضل الممارسات', 'Common problems and best practices'), [
      h('1. الـ overflow الأفقي', '1. Horizontal overflow'),
      p(
        "أشهر bug في الـ responsive: الصفحة بتعمل scroll أفقي على الموبايل. الأسباب المعتادة: عنصر عرضه ثابت (`width: 500px`)، صورة من غير `max-width: 100%`، `100vw` (بيشمل عرض الـ scrollbar)، كلمة أو URL طويل مابيتكسرش، أو flex/grid item مابيصغرش بسبب `min-width: auto`.",
        "The most common responsive bug: the page scrolls horizontally on mobile. Usual causes: a fixed-width element (`width: 500px`), an image without `max-width: 100%`, `100vw` (it includes the scrollbar width), a long unbreakable word or URL, or a flex/grid item that refuses to shrink because of `min-width: auto`.",
      ),
      code('css', `
        /* Flex/grid items default to min-width: auto = never smaller than their content */
        .row > .content { min-width: 0; }
        .grid { grid-template-columns: 16rem minmax(0, 1fr); }

        /* Long URLs and words */
        .prose { overflow-wrap: anywhere; }

        /* Debug: outline everything to find the culprit */
        * { outline: 1px solid rgb(255 0 0 / 0.3); }
      `, {
        notes: [
          [2, 'من غير السطر ده، `<pre>` طويل جوه الـ flex item هيزق الـ layout كله برة الشاشة.', 'Without this, a long `<pre>` inside the flex item pushes the whole layout off-screen.'],
          [3, 'نفس المشكلة في Grid: `1fr` معناها `minmax(auto, 1fr)`، و `minmax(0, 1fr)` بيحلها.', 'Same problem in Grid: `1fr` means `minmax(auto, 1fr)`; `minmax(0, 1fr)` fixes it.'],
          [9, 'Trick مؤقت للـ debugging بس — احذفه بعدين.', 'A temporary debugging trick — remove it afterwards.'],
        ],
      }),
      h('2. `100vh` على الموبايل', '2. `100vh` on mobile'),
      p(
        "في متصفحات الموبايل، `100vh` = ارتفاع الشاشة لما شريط العنوان **مستخبي**، فلما الشريط يكون ظاهر، الـ hero بتاعك بيتقص من تحت. الحل الحديث: `dvh` (بيتغير مع الشريط)، `svh` (أصغر ارتفاع — آمن للـ hero)، `lvh` (أكبر ارتفاع).",
        "In mobile browsers `100vh` equals the height with the address bar **hidden**, so when the bar is visible your hero is cut off at the bottom. The modern fix: `dvh` (tracks the bar), `svh` (smallest height — safe for heroes), `lvh` (largest height).",
      ),
      version('`dvh` و `svh` و `lvh` مدعومين في كل المتصفحات الحديثة من 2023 (Safari 15.4+، Chrome 108+، Firefox 101+). حط `100vh` قبلهم كـ fallback لو محتاج متصفحات أقدم.', '`dvh`, `svh` and `lvh` are supported in all modern browsers since 2023 (Safari 15.4+, Chrome 108+, Firefox 101+). Put `100vh` before them as a fallback if you need older browsers.'),
      mistake('تحط `height` ثابت على كروت أو sections. المحتوى في الموبايل بيبقى أطول (النص بيلف أكتر)، فبيعمل overflow فوق اللي تحته. استخدم `min-height` أو سيب الارتفاع يتحسب من المحتوى.', 'Putting a fixed `height` on cards or sections. Content is taller on mobile (text wraps more), so it overflows onto whatever is below. Use `min-height` or let the height come from content.'),
      mistake('تستخدم `order` أو `flex-direction: row-reverse` عشان تغير الترتيب المنطقي. ده بيكسر ترتيب الـ focus للكيبورد ومعيار WCAG 1.3.2.', 'Using `order` or `flex-direction: row-reverse` to change the logical order. It breaks keyboard focus order and WCAG 1.3.2.'),
      best('ابدأ بالـ layout patterns (stack، cluster، RAM، sidebar) وضيف media query بس لما الهيكل نفسه محتاج يتغير. أقل breakpoints = أقل bugs.', 'Start with layout patterns (stack, cluster, RAM, sidebar) and add a media query only when the structure itself must change. Fewer breakpoints, fewer bugs.'),
      best('استخدم `gap` بدل margins على الأولاد — مفيش مشاكل margin زيادة في آخر عنصر في السطر لما العناصر تلف.', 'Use `gap` instead of margins on children — no stray margin on the last item of a line when items wrap.'),
      best('استخدم الـ logical properties (`margin-inline`، `padding-block`، `inline-size`) عشان الـ layout يشتغل في العربي (RTL) والإنجليزي من غير CSS زيادة.', 'Use logical properties (`margin-inline`, `padding-block`, `inline-size`) so the layout works in Arabic (RTL) and English without extra CSS.'),
      ul(
        ["Flexbox: للـ layout في **اتجاه واحد** والعناصر بعرض المحتوى (navbar، tags، toolbar).", "Flexbox: for **one-dimensional** layout with content-sized items (navbars, tags, toolbars)."],
        ["Grid: للـ layout في **اتجاهين** أو لما عايز الأعمدة متساوية ومتظبطة (cards، page shell).", "Grid: for **two-dimensional** layout or when columns must be equal and aligned (cards, page shells)."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))` مع container عرضه 650px و gap صفر. كام عمود؟', '`grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))` in a 650px container with zero gap. How many columns?'),
      options: ['2', '3', '4', t('عمود واحد', 'One')],
      answer: 1,
      explanation: t('3×200 = 600 ≤ 650، و 4×200 = 800 > 650. يبقى 3 أعمدة، والـ 50px الزيادة تتوزع بالـ `1fr` فكل عمود ~216px.', '3×200 = 600 ≤ 650 and 4×200 = 800 > 650. So three columns, and the extra 50px is shared via `1fr`, about 216px each.'),
      difficulty: 'intermediate',
    },
    {
      q: t('امتى يبان الفرق بين `auto-fit` و `auto-fill`؟', 'When does the difference between `auto-fit` and `auto-fill` become visible?'),
      options: [
        t('دايماً', 'Always'),
        t('لما عدد العناصر أقل من عدد الأعمدة اللي ممكن تدخل', 'When there are fewer items than columns that could fit'),
        t('بس على الموبايل', 'Only on mobile'),
        t('لما تستخدم `gap`', 'When using `gap`'),
      ],
      answer: 1,
      explanation: t('`auto-fit` بيقفل الأعمدة الفاضية فالعناصر تتمد؛ `auto-fill` بيسيبها فاضية. لو العناصر مالية السطور، النتيجة واحدة.', '`auto-fit` collapses empty tracks so items stretch; `auto-fill` keeps them empty. When items fill the rows, the result is identical.'),
      difficulty: 'intermediate',
    },
    {
      q: t('flex item جواه `<pre>` طويل بيزق الصفحة برة الشاشة. إيه الحل؟', 'A flex item containing a long `<pre>` pushes the page off-screen. What is the fix?'),
      options: ['`flex-shrink: 0`', '`min-width: 0`', '`width: 100vw`', '`flex-wrap: nowrap`'],
      answer: 1,
      explanation: t('الـ flex items عندها `min-width: auto` افتراضياً فمش بتصغر عن المحتوى. `min-width: 0` بيسمحلها تصغر، والـ `<pre>` يعمل scroll جوه نفسه (مع `overflow-x: auto`).', 'Flex items default to `min-width: auto`, so they never shrink below their content. `min-width: 0` allows shrinking, and the `<pre>` scrolls inside itself (with `overflow-x: auto`).'),
      difficulty: 'advanced',
    },
    {
      q: t('غيّرت ترتيب الـ sidebar بـ `grid-template-areas` على الموبايل. إيه اللي **مش** هيتغير؟', 'You reordered the sidebar with `grid-template-areas` on mobile. What does **not** change?'),
      options: [
        t('مكانه على الشاشة', 'Its position on screen'),
        t('ترتيب الـ Tab والـ screen reader', 'Tab and screen reader order'),
        t('عرضه', 'Its width'),
        t('ارتفاعه', 'Its height'),
      ],
      answer: 1,
      explanation: t('الـ Grid بيغير الترتيب البصري بس؛ الـ accessibility tree والـ focus order ماشيين على ترتيب الـ DOM.', 'Grid only changes the visual order; the accessibility tree and focus order follow DOM order.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Blog layout من غير ولا media query', 'A blog layout with zero media queries'),
      difficulty: 'intermediate',
      requirements: [
        t('Header و footer، والـ footer يفضل تحت الشاشة حتى لو المحتوى قليل', 'Header and footer, with the footer at the bottom of the screen even with little content'),
        t('Main فيه قائمة مقالات (كروت) بتتوزع أعمدة حسب المساحة، الكارت مايقلش عن 18rem', 'Main contains a list of article cards in auto columns, each at least 18rem'),
        t('Sidebar جنب الـ main على الشاشات الكبيرة وينزل تحته على الصغيرة', 'A sidebar beside main on large screens that stacks on small ones'),
        t('مفيش scroll أفقي على شاشة 320px', 'No horizontal scroll at 320px'),
      ],
      hints: [
        t('Pancake stack للصفحة، Sidebar pattern للمنتصف، RAM grid للكروت', 'Pancake stack for the page, sidebar pattern for the middle, RAM grid for the cards'),
        t('افتكر `min(100%, 18rem)`', 'Remember `min(100%, 18rem)`'),
      ],
      expected: t('صغّر المتصفح من 1400px لـ 320px: الكروت تقل تدريجياً، الـ sidebar ينزل، ومفيش ولا scrollbar أفقي.', 'Resize from 1400px to 320px: cards reduce gradually, the sidebar stacks, and no horizontal scrollbar appears.'),
      solution: {
        lang: 'css',
        code: `body {
  margin: 0;
  min-block-size: 100dvh;
  display: grid;
  grid-template-rows: auto 1fr auto;
}

.layout {
  display: flex;
  flex-wrap: wrap;
  gap: 2rem;
  padding: 1rem;
}
.layout > aside {
  flex-basis: 18rem;
  flex-grow: 1;
}
.layout > main {
  flex-basis: 0;
  flex-grow: 999;
  min-inline-size: 60%;
}

.posts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 1.5rem;
}

img { max-inline-size: 100%; block-size: auto; }`,
      },
      explanation: t('الـ body بقى pancake stack (`auto 1fr auto`) فالـ footer تحت دايماً. الـ sidebar pattern بيقرر بنفسه امتى ينزل حسب عرض الـ container، والـ RAM grid بيحسب عدد الأعمدة. `min(100%, ...)` و `max-inline-size` على الصور بيمنعوا الـ overflow.', 'The body is a pancake stack (`auto 1fr auto`) so the footer stays at the bottom. The sidebar pattern decides when to stack based on container width, and the RAM grid computes the column count. `min(100%, ...)` and `max-inline-size` on images prevent overflow.'),
    },
    {
      title: t('صلّح الـ layout المكسور', 'Fix the broken layout'),
      difficulty: 'advanced',
      requirements: [
        t('عندك `.shell { display: grid; grid-template-columns: 250px 1fr; }` والـ main فيه جدول عريض. على الموبايل الصفحة بتعمل scroll أفقي', 'You have `.shell { display: grid; grid-template-columns: 250px 1fr; }` and main holds a wide table. On mobile the page scrolls horizontally'),
        t('صلحه بحيث: الموبايل عمود واحد، والجدول يعمل scroll جوه نفسه بس', 'Fix it so mobile is one column and the table scrolls only inside itself'),
      ],
      solution: {
        lang: 'css',
        code: `.shell {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
}

@media (width >= 48rem) {
  .shell { grid-template-columns: 250px minmax(0, 1fr); }
}

.table-wrap {
  overflow-x: auto;
}`,
      },
      explanation: t('مشكلتين: الـ 250px ثابتة على الموبايل (اتحلت بـ mobile-first وعمود واحد)، و `1fr` = `minmax(auto, 1fr)` فالعمود بيكبر قد الجدول. `minmax(0, 1fr)` بيقفل العمود على المساحة المتاحة، والـ wrapper بـ `overflow-x: auto` يحصر الـ scroll في الجدول.', 'Two problems: the fixed 250px on mobile (fixed by mobile-first with a single column), and `1fr` meaning `minmax(auto, 1fr)` so the column grows to the table\'s width. `minmax(0, 1fr)` caps the column at the available space, and an `overflow-x: auto` wrapper confines the scroll to the table.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تعمل grid من الكروت يبقى responsive من غير media queries؟', 'How do you make a card grid responsive without media queries?'),
      a: t(
        '`grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr))`. الـ `minmax` بيحدد أقل عرض للكارت، `auto-fit` بيحط أكبر عدد أعمدة يدخل ويقفل الفاضي، و `1fr` يوزع الباقي. الـ `min(100%, ...)` يمنع overflow لو الـ container أصغر من الـ minimum. وبما إنه بيعتمد على عرض الـ container، بيشتغل صح في أي مكان تحطه فيه.',
        '`grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr))`. `minmax` sets the minimum card width, `auto-fit` places as many columns as fit and collapses empty ones, and `1fr` shares the remainder. `min(100%, ...)` prevents overflow when the container is smaller than the minimum. Because it depends on container width, it works anywhere you place it.',
      ),
      level: 'junior',
      kind: 'coding',
      followUps: [t('إيه الفرق بين `auto-fit` و `auto-fill`؟', 'What is the difference between `auto-fit` and `auto-fill`?')],
    },
    {
      q: t('امتى تستخدم Flexbox وامتى Grid في layout responsive؟', 'When do you use Flexbox versus Grid for responsive layout?'),
      a: t(
        'Flexbox content-out: العناصر بتاخد عرض محتواها والـ container بيتأقلم — مناسب لاتجاه واحد زي navbar، tags، toolbar، أو الـ sidebar pattern. Grid layout-in: أنا بحدد الـ tracks والعناصر بتتحط فيها — مناسب لاتجاهين، كروت لازم تبقى متساوية ومتظبطة على أعمدة، أو هيكل الصفحة بـ `grid-template-areas`. في الواقع بستخدم الاتنين مع بعض: Grid للـ shell، Flexbox جوه الكومبوننتس.',
        'Flexbox is content-out: items take their content width and the container adapts — great for one direction like navbars, tags, toolbars or the sidebar pattern. Grid is layout-in: I define tracks and items are placed into them — great for two dimensions, cards that must align in equal columns, or page shells with `grid-template-areas`. In practice I combine them: Grid for the shell, Flexbox inside components.',
      ),
      level: 'mid',
      kind: 'concept',
      mistakes: [t('تقول إن Grid "أحدث فأحسن" وتستخدمه في كل حاجة', 'Saying Grid is "newer so better" and using it for everything')],
    },
    {
      q: t('موقع بيعمل scroll أفقي على iPhone بس. إزاي تدوّر على السبب؟', 'A site scrolls horizontally only on iPhone. How do you find the cause?'),
      a: t(
        'أفتح DevTools في وضع الموبايل أو Safari Web Inspector على الجهاز نفسه. أحط `* { outline: 1px solid red }` أو أشغل script يلف على كل العناصر ويطبع اللي `getBoundingClientRect().right` بتاعه أكبر من `document.documentElement.clientWidth`. المشتبهين المعتادين: عرض ثابت، `100vw`، صورة أو iframe من غير `max-width`، URL طويل، flex/grid item محتاج `min-width: 0`. وأتجنب `overflow-x: hidden` على الـ body كحل لأنه بيخبي المشكلة وبيكسر `position: sticky`.',
        'Open DevTools device mode or Safari Web Inspector on the device. Add `* { outline: 1px solid red }` or run a script that loops over all elements and logs those whose `getBoundingClientRect().right` exceeds `document.documentElement.clientWidth`. Usual suspects: fixed widths, `100vw`, images or iframes without `max-width`, long URLs, or a flex/grid item needing `min-width: 0`. I avoid `overflow-x: hidden` on the body as a fix because it hides the problem and breaks `position: sticky`.',
      ),
      level: 'mid',
      kind: 'debugging',
      code: {
        lang: 'javascript',
        code: `const vw = document.documentElement.clientWidth;
document.querySelectorAll('*').forEach((el) => {
  if (el.getBoundingClientRect().right > vw) console.log(el);
});`,
      },
    },
  ],
  related: ['responsive-media-queries', 'responsive-container-queries', 'css-flexbox', 'css-grid', 'responsive-images', 'tailwind'],
  realWorld: [
    t('الـ dashboards (زي لوحة تحكم Stripe أو أي admin panel) بتستخدم Grid للـ shell و RAM grid للـ stat cards.', 'Dashboards (like the Stripe dashboard or any admin panel) use Grid for the shell and a RAM grid for stat cards.'),
    t('مواقع الأخبار والمدونات بتستخدم الـ full-bleed grid عشان النص يفضل مقروء والصور تاخد عرض الشاشة.', 'News sites and blogs use a full-bleed grid so text stays readable while images span the screen.'),
    t('Design systems زي Every Layout بتبني كل الصفحات من patterns زي Stack و Cluster و Sidebar و Switcher.', 'Design systems such as Every Layout build every page from patterns like Stack, Cluster, Sidebar and Switcher.'),
  ],
};

export default lesson;
