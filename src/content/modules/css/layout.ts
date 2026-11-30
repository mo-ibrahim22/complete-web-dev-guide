import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const cssLayoutLessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 7
  {
    id: 'css-positioning',
    title: t('الـ Positioning والـ z-index والـ Stacking Context', 'Positioning, z-index and Stacking Contexts'),
    summary: t(
      'إزاي تطلّع عنصر من الـ normal flow أو تثبته: static و relative و absolute و fixed و sticky، وإزاي الـ z-index والـ stacking context بيحددوا مين فوق مين.',
      'How to take an element out of normal flow or pin it: static, relative, absolute, fixed and sticky — and how z-index and stacking contexts decide what paints on top.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: t('Layout', 'Layout'),
    prerequisites: ['css-box-model'],
    objectives: [
      t('تفهم الـ normal flow وإزاي كل قيمة position بتأثر عليه', 'Understand normal flow and how each position value affects it'),
      t('تعرف الـ containing block بتاع absolute و fixed', 'Identify the containing block for absolute and fixed elements'),
      t('تستخدم sticky صح وتعرف ليه ساعات مبيشتغلش', 'Use sticky correctly and know why it sometimes fails'),
      t('تفهم الـ stacking context وتحل مشاكل z-index', 'Understand stacking contexts and debug z-index problems'),
      t('تستخدم inset والـ overlay patterns الشائعة', 'Use inset and common overlay patterns'),
    ],
    sections: [
      sec('normal-flow', t('الأول: الـ Normal Flow', 'First: normal flow'), [
        p(
          "قبل ما نتكلم عن `position`، لازم تفهم إن المتصفح بيرص العناصر بشكل طبيعي اسمه **normal flow**: الـ block elements تحت بعض، والـ inline جنب بعض في سطور. كل عنصر بياخد مكانه وبيزق اللي بعده. الـ `position` هو الطريقة اللي بتقول بيها للمتصفح: \"العنصر ده سيبه في مكانه بس زقه شوية\"، أو \"شيله خالص من الطابور وحطه في مكان معين\".",
          'Before talking about `position`, understand that the browser lays elements out by default in **normal flow**: block elements stack vertically, inline elements sit side by side in lines. Each element takes its space and pushes the next one. `position` is how you tell the browser either "keep this element in place but nudge it", or "take it out of the queue entirely and put it somewhere specific".',
        ),
        table(
          ['position', t('في الـ flow؟', 'In flow?'), t('بيتحرك بالنسبة لـ', 'Offsets relative to'), t('استخدام شائع', 'Typical use')],
          ['static', t('أيوه (الافتراضي)', 'Yes (default)'), t('مفيش — top/left بيتجاهلوا', 'Nothing — top/left ignored'), t('كل حاجة عادية', 'Everything ordinary')],
          ['relative', t('أيوه، ومكانه الأصلي محجوز', 'Yes, original space kept'), t('مكانه الطبيعي', 'Its own normal position'), t('أب لعنصر absolute، زقة بسيطة', 'Anchor for absolute children, small nudges')],
          ['absolute', t('لأ', 'No'), t('أقرب ancestor مش static', 'Nearest non-static ancestor'), t('badges، tooltips، أيقونات جوه input', 'Badges, tooltips, icons inside inputs')],
          ['fixed', t('لأ', 'No'), t('الـ viewport', 'The viewport'), t('header ثابت، زرار chat، modal', 'Fixed headers, chat buttons, modals')],
          ['sticky', t('أيوه لحد ما يلزق', 'Yes, until it sticks'), t('أقرب scroll container', 'Nearest scroll container'), t('table headers، sidebar، section titles', 'Table headers, sidebars, section titles')],
        ),
      ]),
      sec('relative-absolute', t('relative و absolute: الثنائي المشهور', 'relative and absolute: the classic pair'), [
        p(
          "الـ `relative` لوحده نادراً ما بنحتاجه عشان نزق عنصر. استخدامه الأهم إنه بيعمل **containing block** لأي ابن `absolute`. الـ absolute element بيدور لفوق على أول ancestor الـ position بتاعه مش `static` ويتحسب منه. لو ملقاش، بيتحسب من الـ initial containing block (تقريباً أول شاشة من الصفحة).",
          'On its own, `relative` is rarely used to nudge things. Its key job is creating a **containing block** for `absolute` children. An absolutely positioned element walks up the tree to the first ancestor whose position is not `static` and offsets from it. If none exists, it uses the initial containing block (roughly the first screen of the page).',
        ),
        code('css', `
          .avatar {
            position: relative;      /* containing block for the badge */
            inline-size: 48px;
          }
          .avatar .badge {
            position: absolute;
            inset-block-start: -4px; /* = top: -4px */
            inset-inline-end: -4px;  /* = right in LTR, left in RTL */
            min-inline-size: 20px;
            border-radius: 999px;
            background: crimson;
            color: white;
          }
        `, {
          title: t('Badge إشعارات على صورة', 'Notification badge on an avatar'),
          notes: [
            [2, 'من غير السطر ده، الـ badge هيتحسب من الـ body ويطير لركن الصفحة.', 'Without this line the badge positions against the page and flies to a corner.'],
            [7, '`inset-block-start` هي النسخة الـ logical من `top`.', '`inset-block-start` is the logical version of `top`.'],
            [8, 'في موقع عربي (dir=rtl) الـ badge هيروح شمال تلقائياً.', 'On an Arabic page (dir=rtl) the badge moves to the left automatically.'],
          ],
        }),
        playground({
          title: t('جرب تشيل position: relative', 'Try removing position: relative'),
          html: `
            <div class="card">
              <img alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='120'%3E%3Crect width='200' height='120' fill='%2393c5fd'/%3E%3C/svg%3E">
              <span class="tag">جديد</span>
              <h3>سماعة بلوتوث</h3>
            </div>
          `,
          css: `
            body { font-family: system-ui; padding: 24px; }
            .card { position: relative; width: 200px; border: 1px solid #ddd; border-radius: 12px; overflow: hidden; }
            .card img { display: block; width: 100%; }
            .card h3 { margin: 8px 12px; font-size: 16px; }
            .tag { position: absolute; top: 8px; left: 8px; background: #16a34a; color: #fff; padding: 2px 8px; border-radius: 6px; font-size: 12px; }
          `,
        }),
        p(
          "خلي بالك إن الـ absolute element **بيخرج من الـ flow**: الأب مش بيحس بيه، فلو كل أبناء الأب absolute، الأب هيبقى ارتفاعه صفر. وكمان عرضه بيبقى shrink-to-fit (على قد المحتوى) مش العرض الكامل زي الـ block.",
          'Note that an absolute element **leaves the flow**: its parent no longer accounts for it, so a parent whose children are all absolute collapses to zero height. Its width also becomes shrink-to-fit rather than full width like a block.',
        ),
        h('inset والتوسيط', 'inset and centering'),
        code('css', `
          .overlay {
            position: absolute;
            inset: 0;            /* top:0; right:0; bottom:0; left:0 → fills parent */
            background: rgb(0 0 0 / 0.5);
          }
          .centered {
            position: absolute;
            inset: 0;
            margin: auto;        /* works because inset defines all four edges */
            inline-size: 300px;
            block-size: 200px;
          }
        `, {
          notes: [
            [3, '`inset: 0` اختصار للأربع جهات، وده أشهر pattern لعمل overlay فوق صورة.', '`inset: 0` is shorthand for all four sides — the classic way to overlay an image.'],
            [9, 'لما الأربع جهات محددين والعنصر له حجم، `margin: auto` بتوسطه في الاتجاهين.', 'With all four edges set and an explicit size, `margin: auto` centres in both axes.'],
          ],
        }),
      ]),
      sec('fixed-sticky', t('fixed و sticky', 'fixed and sticky'), [
        p(
          "الـ `fixed` بيتحسب من الـ viewport، فبيفضل ثابت لما تعمل scroll. الـ `sticky` حاجة في النص: العنصر بيمشي عادي في الـ flow لحد ما يوصل للـ threshold اللي حددته (زي `top: 0`) وبعدين يلزق، ويفضل لازق **جوه حدود الأب بتاعه بس**.",
          '`fixed` positions against the viewport, so it stays put while scrolling. `sticky` is a hybrid: the element flows normally until it reaches the threshold you set (e.g. `top: 0`), then sticks — but only **within the bounds of its parent**.',
        ),
        code('css', `
          .site-header {
            position: sticky;
            top: 0;
            z-index: 10;
            background: white;   /* otherwise content shows through */
          }
          .chat-fab {
            position: fixed;
            inset-block-end: 24px;
            inset-inline-end: 24px;
          }
        `, {
          notes: [
            [3, 'من غير threshold (top/bottom...) الـ sticky مش هيعمل أي حاجة.', 'Without a threshold (top/bottom…) sticky does nothing.'],
            [5, 'الـ sticky بيفضل شفاف، فلازم background عشان المحتوى ميبانش من تحته.', 'Sticky elements stay transparent by default; give them a background.'],
          ],
        }),
        playground({
          title: t('Sticky headers جوه list', 'Sticky headers in a list'),
          html: `
            <div class="list">
              <h4>أ</h4><p>أحمد</p><p>أسماء</p><p>أمير</p><p>إيمان</p>
              <h4>م</h4><p>محمد</p><p>مريم</p><p>مصطفى</p><p>منى</p>
              <h4>س</h4><p>سارة</p><p>سامي</p><p>سلمى</p><p>سيف</p>
            </div>
          `,
          css: `
            body { font-family: system-ui; }
            .list { height: 220px; overflow: auto; border: 1px solid #ccc; direction: rtl; }
            h4 { position: sticky; top: 0; margin: 0; padding: 6px 12px; background: #1e3a8a; color: #fff; }
            p { margin: 0; padding: 10px 12px; border-bottom: 1px solid #eee; }
          `,
        }),
        h('ليه الـ sticky مش شغال؟', 'Why is my sticky not sticking?'),
        ol(
          ['مفيش `top` أو `bottom` محدد.', 'No `top` or `bottom` set.'],
          ['أي ancestor عليه `overflow: hidden` أو `auto`؛ ده بيبقى الـ scroll container بداله، فلو هو مش بيعمل scroll مفيش لزق.', 'An ancestor has `overflow: hidden` or `auto`; it becomes the scroll container, and if it does not scroll nothing sticks.'],
          ['الأب على قد العنصر بالظبط (مثلاً flex item متمدد)، فمفيش مساحة يلزق فيها.', 'The parent is exactly as tall as the element (e.g. a stretched flex item), so there is no room to stick.'],
          ['الـ sticky element نفسه جوه grid/flex بـ `align-self: stretch`؛ حط `align-self: start`.', 'The sticky element is a stretched grid/flex item; set `align-self: start`.'],
        ),
        warn(
          "الـ `fixed` بيتكسر لو أي ancestor عليه `transform` أو `filter` أو `perspective` أو `contain: paint`؛ ساعتها العنصر بيتحسب من الـ ancestor ده مش من الـ viewport. ده سبب كلاسيكي لـ modal بيظهر في مكان غريب جوه animated container.",
          '`fixed` breaks if any ancestor has `transform`, `filter`, `perspective` or `contain: paint`; the element then positions against that ancestor instead of the viewport. A classic cause of modals appearing in odd places inside animated containers.',
        ),
      ]),
      sec('z-index', t('الـ z-index والـ Stacking Context', 'z-index and stacking contexts'), [
        p(
          "الـ `z-index` بيحدد ترتيب العناصر على المحور Z (مين فوق مين)، **بس بيشتغل على العناصر الـ positioned (مش static) أو flex/grid items**. والأهم: الـ z-index مش رقم عالمي على مستوى الصفحة. كل **stacking context** عامل زي طبقة مستقلة؛ الأبناء بيترتبوا جواها، والطبقة كلها بتترتب كوحدة واحدة مع جيرانها.",
          '`z-index` controls order along the Z axis (what is on top), **but only for positioned (non-static) elements or flex/grid items**. Crucially, z-index is not a global page-wide number. Each **stacking context** acts like an independent layer; children are ordered inside it, and the whole layer is ordered as one unit against its siblings.',
        ),
        p(
          "تخيلها زي عمارات: الدور العاشر في عمارة واطية (z-index: 1) عمره ما هيبقى أعلى من الدور الأول في عمارة على تل (z-index: 2). الـ `z-index: 9999` جوه context واطي مش هيطلع فوق حاجة في context أعلى.",
          'Think of buildings: the tenth floor of a building in a valley (z-index: 1) can never be higher than the ground floor of a building on a hill (z-index: 2). A `z-index: 9999` inside a low context will never rise above something in a higher context.',
        ),
        diagram(`
          flowchart TB
            R["Root stacking context - html"]
            R --> A["header: position sticky, z-index 10 - NEW CONTEXT"]
            R --> B["main: position relative, z-index 1 - NEW CONTEXT"]
            B --> B1["dropdown: z-index 9999 - still below header"]
            A --> A1["logo: z-index 1"]
        `, t('الـ dropdown بـ 9999 لسه تحت الـ header لأن الأب بتاعه context بـ 1', 'The 9999 dropdown is still below the header because its parent context is 1')),
        h('إيه اللي بيعمل stacking context جديد؟', 'What creates a new stacking context?'),
        ul(
          ['عنصر positioned (relative/absolute) مع `z-index` غير `auto`.', 'A positioned (relative/absolute) element with `z-index` other than `auto`.'],
          ['`position: fixed` أو `sticky` (دايماً).', '`position: fixed` or `sticky` (always).'],
          ['`opacity` أقل من 1.', '`opacity` less than 1.'],
          ['`transform`، `filter`، `backdrop-filter`، `perspective`، `clip-path`، `mask`.', '`transform`, `filter`, `backdrop-filter`, `perspective`, `clip-path`, `mask`.'],
          ['`isolation: isolate` — الطريقة النضيفة المقصودة.', '`isolation: isolate` — the clean, intentional way.'],
          ['flex/grid item مع `z-index` غير `auto`، و `will-change` لأي من الخصائص دي، و `contain: layout/paint`.', 'A flex/grid item with non-auto `z-index`, `will-change` on any of these, and `contain: layout/paint`.'],
        ),
        playground({
          title: t('الـ 9999 اللي مش بيكسب', 'The 9999 that loses'),
          html: `
            <div class="a">A — z-index: 2</div>
            <div class="b">B — z-index: 1
              <div class="child">child — z-index: 9999</div>
            </div>
          `,
          css: `
            body { font-family: system-ui; padding: 20px; }
            div { padding: 12px; border-radius: 8px; color: #fff; }
            .a { position: relative; z-index: 2; background: #2563eb; width: 220px; height: 80px; }
            .b { position: relative; z-index: 1; background: #059669; width: 220px; height: 80px; margin-top: -40px; margin-left: 60px; }
            .child { position: absolute; z-index: 9999; top: -30px; left: 20px; background: #dc2626; }
            /* Try: remove z-index from .b → the child escapes its context and wins */
          `,
        }),
        best(
          "عرّف scale ثابت للـ z-index في المشروع (مثلاً variables: dropdown 100، sticky 200، modal 1000، toast 1100) بدل أرقام عشوائية. واستخدم `isolation: isolate` على أي component عشان الـ z-index الداخلي بتاعه ميهربش ويتخانق مع باقي الصفحة.",
          'Define a fixed z-index scale for the project (e.g. variables: dropdown 100, sticky 200, modal 1000, toast 1100) instead of random numbers. Use `isolation: isolate` on components so their internal z-indices never leak out and fight the rest of the page.',
        ),
      ]),
      sec('debugging', t('إزاي تـ debug مشاكل الطبقات', 'Debugging layering problems'), [
        ol(
          ['اتأكد إن العنصر positioned أو flex/grid item، وإلا z-index ملوش لازمة.', 'Confirm the element is positioned or a flex/grid item; otherwise z-index is ignored.'],
          ['اطلع لفوق في الـ DOM ودور على أول ancestor بيعمل stacking context (opacity، transform...).', 'Walk up the DOM to find the first ancestor that creates a stacking context (opacity, transform…).'],
          ['قارن الـ z-index بتاع الـ **contexts** المتجاورة، مش العناصر نفسها.', 'Compare the z-index of the sibling **contexts**, not the elements themselves.'],
          ['في Chrome DevTools افتح الـ Layers panel أو 3D View عشان تشوف الطبقات.', 'In Chrome DevTools open the Layers panel or 3D View to see the layers.'],
          ['لو modal أو dropdown محبوس، الحل الأنضف غالباً إنك ترندره في آخر الـ body (portal) أو تستخدم `<dialog>` / `popover` اللي بيتحطوا في الـ top layer.', 'If a modal or dropdown is trapped, the cleanest fix is often rendering it at the end of body (a portal) or using `<dialog>` / `popover`, which go into the top layer.'],
        ),
        version(
          "الـ `<dialog>` مع `showModal()` والـ `popover` attribute (مدعوم في كل المتصفحات من 2024) بيترسموا في الـ **top layer** فوق أي z-index في الصفحة، فمش محتاج تحارب الـ stacking contexts.",
          '`<dialog>` with `showModal()` and the `popover` attribute (supported in all browsers since 2024) render in the **top layer**, above every z-index on the page, so you no longer fight stacking contexts.',
        ),
        mistake(
          "إنك تحط `z-index: 99999` وتزود 9 كل ما الحاجة متطلعش فوق. لو العنصر جوه context واطي، مفيش رقم هيحل المشكلة؛ لازم تغير الـ context نفسه.",
          'Adding `z-index: 99999` and another 9 each time it fails. If the element lives in a low context, no number will fix it; you must change the context itself.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('عنصر `position: absolute; top: 0` والأب مش positioned. هيتحسب من فين؟', 'An element has `position: absolute; top: 0` and no positioned ancestor. What does it position against?'),
        options: [t('الأب المباشر', 'Its direct parent'), t('الـ initial containing block', 'The initial containing block'), t('أقرب flex container', 'The nearest flex container'), t('مكانه الطبيعي', 'Its normal position')],
        answer: 1,
        explanation: t('من غير ancestor مش static، المرجع هو الـ initial containing block.', 'Without a non-static ancestor, the reference is the initial containing block.'),
        difficulty: 'beginner',
      },
      {
        q: t('ابن بـ `z-index: 9999` تحت عنصر بـ `z-index: 2`. الأب بتاعه `position: relative; z-index: 1`. ليه؟', 'A child with `z-index: 9999` sits under an element with `z-index: 2`. Its parent is `position: relative; z-index: 1`. Why?'),
        options: [t('الـ 9999 أكبر من المسموح', '9999 exceeds the max'), t('الأب عامل stacking context بـ 1، والابن محبوس جواه', 'The parent forms a stacking context at 1 and traps the child'), t('لازم !important', 'Needs !important'), t('absolute مبيدعمش z-index', 'absolute ignores z-index')],
        answer: 1,
        explanation: t('الـ z-index بيتقارن بين الـ contexts المتجاورة.', 'z-index is compared between sibling contexts.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي واحدة **مش** بتعمل stacking context جديد؟', 'Which of these does **not** create a new stacking context?'),
        options: ['opacity: 0.9', 'transform: translateX(0)', 'position: relative (z-index: auto)', 'isolation: isolate'],
        answer: 2,
        explanation: t('relative من غير z-index مش بيعمل context.', 'relative without a z-index does not create a context.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`position: sticky; top: 0` مش بيلزق. أول حاجة تشك فيها؟', '`position: sticky; top: 0` is not sticking. What do you suspect first?'),
        options: [t('ancestor عليه overflow: hidden', 'An ancestor with overflow: hidden'), t('ناقص z-index', 'Missing z-index'), t('المتصفح قديم', 'An old browser'), t('لازم display: block', 'Needs display: block')],
        answer: 0,
        explanation: t('الـ overflow بيغير الـ scroll container اللي الـ sticky بيلزق جواه.', 'overflow changes the scroll container sticky attaches to.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('كارت منتج بـ overlay و badge', 'Product card with overlay and badge'),
        difficulty: 'intermediate',
        requirements: [
          t('كارت فيه صورة وعليها badge "خصم 20%" في الركن العلوي (logical).', 'A card with an image and a "20% off" badge in the top corner (logical properties).'),
          t('لما تعمل hover على الكارت يظهر overlay شفاف فوق الصورة بزرار "أضف للسلة" في النص.', 'On hover a translucent overlay covers the image with a centred "Add to cart" button.'),
          t('الـ badge لازم يفضل فوق الـ overlay.', 'The badge must stay above the overlay.'),
          t('الكارت ميأثرش على z-index باقي الصفحة.', 'The card must not affect the rest of the page\'s z-index.'),
        ],
        hints: [t('isolation: isolate على الكارت.', 'isolation: isolate on the card.'), t('inset: 0 للـ overlay و display: grid; place-items: center للتوسيط.', 'inset: 0 for the overlay and display: grid; place-items: center to centre.')],
        solution: {
          lang: 'css',
          code: `.card {
  position: relative;
  isolation: isolate;          /* own stacking context */
  border-radius: 12px;
  overflow: hidden;
}
.card img { display: block; inline-size: 100%; }

.card .overlay {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: grid;
  place-items: center;
  background: rgb(0 0 0 / 0.45);
  opacity: 0;
  transition: opacity 0.2s;
}
.card:hover .overlay,
.card:focus-within .overlay { opacity: 1; }

.card .badge {
  position: absolute;
  inset-block-start: 8px;
  inset-inline-start: 8px;
  z-index: 2;                  /* above the overlay */
  padding: 2px 8px;
  border-radius: 6px;
  background: #dc2626;
  color: #fff;
}`,
        },
        explanation: t('الـ relative بيخلي الكارت containing block، و isolation يحبس الـ z-index جواه. الـ overlay بـ inset: 0 يغطي الكارت، والـ badge بـ z-index أعلى. focus-within عشان مستخدمين الكيبورد يشوفوا الزرار.', 'relative makes the card the containing block; isolation keeps its z-indices internal. The overlay uses inset: 0 to cover the card, the badge has a higher z-index, and focus-within shows the button for keyboard users.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين relative و absolute و fixed و sticky.', 'Explain relative vs absolute vs fixed vs sticky.'),
        a: t(
          '`relative` بيفضل في الـ flow ومكانه محجوز ويتزق من مكانه، وأهم استخدام إنه containing block. `absolute` بيخرج من الـ flow ويتحسب من أقرب ancestor مش static. `fixed` بيخرج من الـ flow ويتحسب من الـ viewport (إلا لو ancestor عليه transform/filter). `sticky` بيمشي في الـ flow لحد threshold وبعدين يلزق جوه أقرب scroll container وفي حدود الأب.',
          '`relative` stays in flow with its space reserved and offsets from itself; mainly used as a containing block. `absolute` leaves flow and positions against the nearest non-static ancestor. `fixed` leaves flow and positions against the viewport (unless an ancestor has transform/filter). `sticky` flows normally until a threshold, then sticks within its nearest scroll container and parent bounds.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('Dropdown بـ z-index: 1000 بيظهر تحت الـ header. إزاي تحلها؟', 'A dropdown with z-index: 1000 appears under the header. How do you fix it?'),
        a: t(
          'أدور على أول ancestor للـ dropdown بيعمل stacking context (z-index مع position، opacity، transform...). المقارنة الحقيقية بين الـ context ده والـ header. الحلول: أرفع z-index الـ context كله، أو أشيل الخاصية اللي عاملة context لو مش محتاجها، أو أنقل الـ dropdown لـ portal في آخر الـ body، أو أستخدم `popover` اللي بيروح الـ top layer.',
          'Find the dropdown\'s first ancestor that creates a stacking context (z-index with position, opacity, transform…). The real comparison is between that context and the header. Fixes: raise the whole context\'s z-index, remove the property creating it if unneeded, render the dropdown in a portal at the end of body, or use `popover`, which goes to the top layer.',
        ),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('إيه هي الـ top layer؟', 'What is the top layer?')],
        mistakes: [t('زيادة الـ z-index بشكل أعمى.', 'Blindly increasing z-index.')],
      },
      {
        q: t('ليه modal بـ position: fixed ظهر جوه container بدل الشاشة كلها؟', 'Why does a position: fixed modal appear inside a container instead of covering the screen?'),
        a: t(
          'لأن ancestor عليه `transform` أو `filter` أو `perspective` أو `will-change: transform`، وده بيخليه containing block للـ fixed descendants. الحل: نقل الـ modal برّه الـ ancestor ده (portal) أو استخدام `<dialog>`.',
          'Because an ancestor has `transform`, `filter`, `perspective` or `will-change: transform`, which makes it the containing block for fixed descendants. Fix: move the modal outside that ancestor (portal) or use `<dialog>`.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['css-box-model', 'css-flexbox', 'css-transitions-animations', 'html-accessibility'],
    realWorld: [
      t('الـ headers في مواقع زي Amazon و Jumia بتستخدم sticky مع z-index scale ثابت.', 'Headers on sites like Amazon and Jumia use sticky with a fixed z-index scale.'),
      t('مكتبات الـ UI (Angular CDK Overlay، Radix) بترندر الـ dropdowns في portal عشان تهرب من الـ stacking contexts.', 'UI libraries (Angular CDK Overlay, Radix) render dropdowns in portals to escape stacking contexts.'),
      t('زرار الـ WhatsApp الثابت في ركن مواقع المحلات المصرية = position: fixed.', 'The fixed WhatsApp button in the corner of Egyptian shop sites is position: fixed.'),
    ],
  },
];
