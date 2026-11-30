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

  // ───────────────────────────────────────────────────────────── 8
  {
    id: 'css-flexbox',
    title: t('الـ Flexbox بالتفصيل', 'Flexbox in Depth'),
    summary: t(
      'نظام layout في بعد واحد: الـ main axis والـ cross axis، الـ justify والـ align، والـ flex-grow/shrink/basis، والـ wrap والـ gap، مع patterns حقيقية زي navbar و cards و sticky footer.',
      'A one-dimensional layout system: main and cross axes, justify and align, flex-grow/shrink/basis, wrap and gap — with real patterns like navbars, cards and sticky footers.',
    ),
    difficulty: 'intermediate',
    minutes: 25,
    group: t('Layout', 'Layout'),
    prerequisites: ['css-box-model'],
    objectives: [
      t('تفهم الـ main axis والـ cross axis وإزاي flex-direction بيغيرهم', 'Understand main and cross axes and how flex-direction swaps them'),
      t('تستخدم justify-content و align-items و align-self و gap', 'Use justify-content, align-items, align-self and gap'),
      t('تفهم الحسبة ورا flex-grow و flex-shrink و flex-basis', 'Understand the maths behind flex-grow, flex-shrink and flex-basis'),
      t('تحل مشكلة الـ min-width: auto اللي بتكسر الـ layouts', 'Fix the min-width: auto problem that breaks layouts'),
      t('تبني navbar و card row و sticky footer بالـ Flexbox', 'Build a navbar, card row and sticky footer with Flexbox'),
    ],
    sections: [
      sec('what', t('يعني إيه Flexbox وليه؟', 'What is Flexbox and why?'), [
        p(
          "قبل Flexbox كنا بنعمل layouts بـ `float` و `inline-block` و hacks كتير: توسيط حاجة عمودياً كان مشكلة، وأعمدة بنفس الطول كانت مستحيلة تقريباً. الـ **Flexbox** (Flexible Box Layout) نظام مصمم لترتيب العناصر **في اتجاه واحد**: صف أو عمود. بتحط `display: flex` على الأب (الـ **flex container**)، وأبناؤه المباشرين يبقوا **flex items** يتوزعوا على الخط ده.",
          'Before Flexbox we built layouts with `float`, `inline-block` and many hacks: vertical centering was a pain and equal-height columns were nearly impossible. **Flexbox** (Flexible Box Layout) is designed to arrange items **along one direction**: a row or a column. You put `display: flex` on the parent (the **flex container**), and its direct children become **flex items** distributed along that line.',
        ),
        diagram(`
          flowchart LR
            subgraph C["flex container - flex-direction: row"]
              direction LR
              A["item 1"] --> B["item 2"] --> D["item 3"]
            end
            M["main axis: left to right in LTR"] -.-> C
            X["cross axis: top to bottom"] -.-> C
        `, t('الـ main axis في اتجاه flex-direction، والـ cross axis عمودي عليه', 'The main axis follows flex-direction; the cross axis is perpendicular')),
        table(
          [t('خاصية', 'Property'), t('بتتحط على', 'Set on'), t('بتعمل إيه', 'What it does')],
          ['display: flex', t('الأب', 'Container'), t('يفعّل الـ flex layout لأبنائه المباشرين', 'Turns on flex layout for direct children')],
          ['flex-direction', t('الأب', 'Container'), t('row | row-reverse | column | column-reverse — يحدد الـ main axis', 'row | row-reverse | column | column-reverse — sets the main axis')],
          ['justify-content', t('الأب', 'Container'), t('توزيع على الـ main axis', 'Distribution along the main axis')],
          ['align-items', t('الأب', 'Container'), t('محاذاة على الـ cross axis', 'Alignment on the cross axis')],
          ['flex-wrap', t('الأب', 'Container'), t('يسمح للعناصر تنزل سطر جديد', 'Lets items wrap onto new lines')],
          ['gap', t('الأب', 'Container'), t('مسافة بين العناصر (مش على الأطراف)', 'Space between items (not at the edges)')],
          ['flex', t('الابن', 'Item'), t('grow shrink basis — إزاي العنصر يكبر ويصغر', 'grow shrink basis — how the item grows and shrinks')],
          ['align-self', t('الابن', 'Item'), t('يغير align-items لعنصر واحد', 'Overrides align-items for one item')],
          ['order', t('الابن', 'Item'), t('يغير الترتيب البصري بس', 'Changes visual order only')],
        ),
        info(
          "الـ flex بيأثر على **الأبناء المباشرين بس**. الأحفاد بيرجعوا normal flow إلا لو عملت flex تاني على الابن.",
          'Flex affects **direct children only**. Grandchildren return to normal flow unless you make the child a flex container too.',
        ),
      ]),
      sec('axes-alignment', t('المحاور والمحاذاة', 'Axes and alignment'), [
        p(
          "أهم حاجة تحفظها: **`justify-*` = الـ main axis، و `align-*` = الـ cross axis**. لو `flex-direction: column` المحاور بتتبدل، فـ `justify-content: center` هيوسط عمودياً. ولاحظ إن `row` في صفحة `dir=\"rtl\"` بيبدأ من اليمين تلقائياً، لأن الـ main axis بيمشي مع اتجاه الكتابة.",
          'The key rule: **`justify-*` = main axis, `align-*` = cross axis**. With `flex-direction: column` the axes swap, so `justify-content: center` centres vertically. Note that `row` on a `dir="rtl"` page starts from the right automatically, because the main axis follows writing direction.',
        ),
        table(
          ['justify-content', t('النتيجة', 'Result')],
          ['flex-start / start', t('الكل في البداية', 'All packed at the start')],
          ['center', t('في النص', 'Centred')],
          ['flex-end / end', t('الكل في النهاية', 'Packed at the end')],
          ['space-between', t('أول وآخر على الأطراف، والباقي بالتساوي', 'First and last at the edges, rest evenly spaced')],
          ['space-around', t('كل عنصر حواليه مسافة متساوية (الأطراف نص المسافة)', 'Equal space around each item (edges get half)')],
          ['space-evenly', t('كل المسافات متساوية بما فيها الأطراف', 'All gaps equal, edges included')],
        ),
        playground({
          title: t('ملعب المحاذاة — غيّر القيم', 'Alignment playground — change the values'),
          html: `
            <label>flex-direction
              <select id="dir"><option>row</option><option>column</option><option>row-reverse</option></select></label>
            <label>justify-content
              <select id="jc"><option>flex-start</option><option>center</option><option>flex-end</option><option>space-between</option><option>space-around</option><option>space-evenly</option></select></label>
            <label>align-items
              <select id="ai"><option>stretch</option><option>flex-start</option><option>center</option><option>flex-end</option><option>baseline</option></select></label>
            <div class="box" id="box">
              <div>1</div><div class="tall">2</div><div>3</div>
            </div>
          `,
          css: `
            body { font-family: system-ui; font-size: 14px; }
            label { display: inline-block; margin: 0 12px 8px 0; }
            .box { display: flex; gap: 8px; height: 220px; padding: 8px; border: 2px dashed #94a3b8; }
            .box > div { min-width: 50px; padding: 10px; background: #6366f1; color: #fff; border-radius: 6px; font-weight: 700; }
            .box > .tall { padding-block: 30px; }
          `,
          js: `
            const box = document.getElementById('box');
            const map = { dir: 'flexDirection', jc: 'justifyContent', ai: 'alignItems' };
            Object.keys(map).forEach(function (id) {
              document.getElementById(id).addEventListener('change', function (e) {
                box.style[map[id]] = e.target.value;
                console.log(map[id] + ' = ' + e.target.value);
              });
            });
          `,
        }),
        code('css', `
          .center-anything {
            display: flex;
            justify-content: center;  /* main axis */
            align-items: center;      /* cross axis */
            min-block-size: 100vh;
          }
          .toolbar .spacer { margin-inline-start: auto; }  /* push the rest to the end */
        `, {
          title: t('أشهر سطرين في الـ CSS + حيلة margin auto', 'The two most famous lines in CSS + the margin auto trick'),
          notes: [
            [3, 'توسيط أفقي (في row).', 'Horizontal centering (in a row).'],
            [4, 'توسيط عمودي. الأب لازم يبقى أطول من المحتوى عشان يبان.', 'Vertical centering. The container must be taller than its content to see it.'],
            [7, '`margin: auto` في flex بياكل كل المساحة الفاضية في الاتجاه ده — بيزق العنصر وكل اللي بعده للآخر.', 'In flex, `margin: auto` absorbs all free space in that direction, pushing the item and everything after it to the end.'],
          ],
        }),
        tip(
          "`align-items: stretch` هو الـ default، وده السبب إن الأعمدة في flex row بيبقى طولها واحد تلقائياً. لو حطيت `height` على item، الـ stretch بيتلغي له.",
          '`align-items: stretch` is the default, which is why columns in a flex row are automatically equal height. Setting a `height` on an item cancels the stretch for it.',
        ),
      ]),
      sec('flex-sizing', t('flex-grow و flex-shrink و flex-basis', 'flex-grow, flex-shrink and flex-basis'), [
        p(
          "هنا قلب الـ Flexbox. المتصفح بيعمل الخطوات دي: (1) يحسب الحجم المبدئي لكل item من `flex-basis` (لو `auto` يبص على `width` أو المحتوى). (2) يجمعهم ويقارن بحجم الـ container. (3) لو فيه **مساحة فاضية** بيوزعها بنسبة `flex-grow`. (4) لو فيه **عجز** بيقص من كل عنصر بنسبة `flex-shrink × flex-basis`.",
          'This is the heart of Flexbox. The browser: (1) computes each item\'s starting size from `flex-basis` (if `auto`, it uses `width` or content size). (2) Sums them and compares with the container. (3) If there is **free space**, distributes it in proportion to `flex-grow`. (4) If there is a **shortfall**, shrinks each item in proportion to `flex-shrink × flex-basis`.',
        ),
        code('css', `
          /* container: 600px, gap 0 */
          .a { flex: 1 1 100px; }   /* grow 1 */
          .b { flex: 2 1 100px; }   /* grow 2 */
          .c { flex: 0 0 200px; }   /* fixed: never grows or shrinks */
        `, {
          title: t('مثال بالأرقام', 'Worked example'),
          notes: [
            [1, 'المجموع المبدئي = 100 + 100 + 200 = 400. المساحة الفاضية = 600 − 400 = 200.', 'Initial sum = 100 + 100 + 200 = 400. Free space = 600 − 400 = 200.'],
            [2, 'a ياخد 1/3 من 200 ≈ 67 → عرضه ≈ 167px.', 'a gets 1/3 of 200 ≈ 67 → ≈ 167px.'],
            [3, 'b ياخد 2/3 ≈ 133 → عرضه ≈ 233px.', 'b gets 2/3 ≈ 133 → ≈ 233px.'],
            [4, 'c ثابت 200px.', 'c stays at 200px.'],
          ],
          output: 'a ≈ 166.67px | b ≈ 233.33px | c = 200px',
        }),
        table(
          [t('الاختصار', 'Shorthand'), t('يساوي', 'Equals'), t('المعنى', 'Meaning')],
          ['flex: initial', '0 1 auto', t('الـ default: مبيكبرش، بيصغر لو لازم', 'Default: no grow, shrinks if needed')],
          ['flex: 1', '1 1 0%', t('يشارك في المساحة بالتساوي بغض النظر عن المحتوى', 'Share space equally regardless of content')],
          ['flex: auto', '1 1 auto', t('يكبر بس بيبدأ من حجم محتواه', 'Grows but starts from content size')],
          ['flex: none', '0 0 auto', t('جامد، على قد محتواه', 'Rigid, sized to content')],
          ['flex: 0 0 250px', '—', t('عرض ثابت 250 (زي sidebar)', 'Fixed 250px (like a sidebar)')],
        ),
        playground({
          title: t('flex: 1 ضد flex: auto', 'flex: 1 vs flex: auto'),
          html: `
            <p>flex: 1 (basis 0) — عرض متساوي</p>
            <div class="row one"><div>قصير</div><div>نص أطول شوية من اللي جنبه</div><div>متوسط</div></div>
            <p>flex: auto (basis auto) — بيبدأ من المحتوى</p>
            <div class="row auto"><div>قصير</div><div>نص أطول شوية من اللي جنبه</div><div>متوسط</div></div>
          `,
          css: `
            body { font-family: system-ui; direction: rtl; }
            .row { display: flex; gap: 6px; margin-bottom: 16px; }
            .row > div { padding: 10px; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 6px; }
            .one > div { flex: 1; }
            .auto > div { flex: auto; }
          `,
        }),
        mistake(
          "مشكلة `min-width: auto`: الـ flex items بالـ default مش بتصغر أقل من حجم محتواها. فلو فيه كلمة طويلة أو `<pre>` أو جدول جوه item، هيطلع برّه الـ container ويعمل horizontal scroll. الحل: `min-width: 0` (أو `min-inline-size: 0`) على الـ item، أو `overflow: hidden`.",
          'The `min-width: auto` trap: flex items by default will not shrink below their content size. A long word, a `<pre>` or a table inside an item overflows the container and causes horizontal scrolling. Fix: `min-width: 0` (or `min-inline-size: 0`) on the item, or `overflow: hidden`.',
        ),
        code('css', `
          .layout { display: flex; }
          .sidebar { flex: 0 0 260px; }
          .content {
            flex: 1;
            min-width: 0;       /* allow it to shrink below its content */
          }
          .content pre { overflow-x: auto; }
        `, {
          notes: [[5, 'من غير السطر ده، الـ `pre` الطويل هيمد الـ content ويكسر الصفحة على الموبايل.', 'Without this line a long `pre` stretches the content and breaks the page on mobile.']],
        }),
      ]),
      sec('wrap-gap', t('الـ wrap والـ gap', 'Wrapping and gap'), [
        p(
          "الـ default هو `flex-wrap: nowrap`: كل العناصر في سطر واحد حتى لو هتتزنق. مع `flex-wrap: wrap` العناصر اللي مش لاقية مكان بتنزل سطر جديد، وكل سطر بيتعامل كـ flex line مستقل. ساعتها `align-content` بيتحكم في توزيع السطور نفسها على الـ cross axis.",
          'The default is `flex-wrap: nowrap`: everything stays on one line even if squeezed. With `flex-wrap: wrap`, items that do not fit move to a new line, and each line is an independent flex line. `align-content` then controls how the lines themselves are distributed on the cross axis.',
        ),
        playground({
          title: t('كروت بتلف من غير media queries', 'Cards that wrap without media queries'),
          html: `
            <div class="cards">
              <article>كشري</article><article>فول</article><article>طعمية</article>
              <article>محشي</article><article>ملوخية</article>
            </div>
          `,
          css: `
            body { font-family: system-ui; }
            .cards { display: flex; flex-wrap: wrap; gap: 12px; }
            .cards > article {
              flex: 1 1 180px;          /* grow, shrink, but try to be ≥180px */
              padding: 24px; background: #ecfeff; border: 1px solid #06b6d4; border-radius: 10px; text-align: center;
            }
          `,
        }),
        p(
          "لاحظ إن آخر سطر لو فيه عنصرين هيتمدوا ياخدوا العرض كله، لأنهم `flex-grow: 1`. لو عايز شبكة منتظمة تماماً كل الأعمدة نفس العرض، ده شغل [[css-grid]] مش Flexbox.",
          'Notice that if the last line has two items they stretch to fill the width, because of `flex-grow: 1`. If you want a strict grid with equal columns, that is a job for [[css-grid]], not Flexbox.',
        ),
        best(
          "استخدم `gap` بدل margins بين الـ flex items: مفيش margin زيادة على الأطراف، ومفيش حاجة اسمها `:last-child { margin: 0 }`. الـ `gap` مدعوم في flex في كل المتصفحات الحديثة من 2021.",
          'Use `gap` instead of margins between flex items: no extra margin at the edges and no `:last-child { margin: 0 }` hacks. `gap` for flex is supported in all modern browsers since 2021.',
        ),
      ]),
      sec('patterns', t('Patterns حقيقية', 'Real-world patterns'), [
        h('1) Navbar', '1) Navbar'),
        code('html', `
          <header class="nav">
            <a class="logo" href="/">متجري</a>
            <nav><a href="/shop">المنتجات</a><a href="/offers">العروض</a></nav>
            <a class="cart" href="/cart">السلة (2)</a>
          </header>
        `),
        code('css', `
          .nav {
            display: flex;
            align-items: center;
            gap: 24px;
            padding: 12px 24px;
          }
          .nav nav { display: flex; gap: 16px; }
          .nav .cart { margin-inline-start: auto; }  /* pushed to the far end */
        `, {
          notes: [[8, 'بدل space-between: اللوجو والـ links جنب بعض، والسلة في الطرف التاني، وده بيشتغل صح في RTL و LTR.', 'Instead of space-between: logo and links stay together and the cart goes to the far end, correct in both RTL and LTR.']],
        }),
        h('2) Sticky footer', '2) Sticky footer'),
        code('css', `
          body {
            display: flex;
            flex-direction: column;
            min-block-size: 100vh;   /* or 100dvh on mobile */
            margin: 0;
          }
          main { flex: 1; }          /* takes all leftover height */
        `, {
          notes: [[7, 'الـ main بياكل المساحة الفاضية، فالـ footer دايماً في آخر الشاشة حتى لو المحتوى قليل.', 'main absorbs leftover space, so the footer stays at the bottom even with little content.']],
        }),
        h('3) Card بزرار في الآخر دايماً', '3) Card with the button always at the bottom'),
        playground({
          title: t('كروت بارتفاع متساوي وزرار تحت', 'Equal-height cards with bottom-aligned buttons'),
          html: `
            <div class="row">
              <div class="card"><h4>باقة أساسية</h4><p>وصف قصير.</p><button>اشترك</button></div>
              <div class="card"><h4>باقة برو</h4><p>وصف أطول بكتير عشان نشوف إزاي الكروت بتفضل بنفس الطول والزرار بيفضل تحت في كل الكروت.</p><button>اشترك</button></div>
              <div class="card"><h4>باقة شركات</h4><p>وصف متوسط الطول.</p><button>اشترك</button></div>
            </div>
          `,
          css: `
            body { font-family: system-ui; direction: rtl; }
            .row { display: flex; gap: 12px; }
            .card { flex: 1; display: flex; flex-direction: column; padding: 16px; border: 1px solid #ddd; border-radius: 10px; }
            .card p { flex: 1; color: #555; }
            .card button { padding: 8px; border: 0; border-radius: 6px; background: #4f46e5; color: #fff; }
          `,
        }),
        h('order و الـ accessibility', 'order and accessibility'),
        warn(
          "`order` و `row-reverse` بيغيروا الترتيب **البصري بس**. الـ screen readers والـ Tab key بيمشوا بترتيب الـ DOM. لو الترتيب مهم للمعنى، غيّره في الـ HTML نفسه.",
          '`order` and `row-reverse` change **visual order only**. Screen readers and the Tab key follow DOM order. If order matters for meaning, change it in the HTML.',
        ),
      ]),
      sec('when', t('Flexbox ولا Grid؟', 'Flexbox or Grid?'), [
        table(
          ['', 'Flexbox', 'Grid'],
          [t('الأبعاد', 'Dimensions'), t('بعد واحد (صف أو عمود)', 'One (row or column)'), t('بعدين (صفوف وأعمدة مع بعض)', 'Two (rows and columns together)')],
          [t('مين بيحدد الحجم', 'Who drives sizing'), t('المحتوى (content-out)', 'Content (content-out)'), t('الـ layout (layout-in)', 'The layout (layout-in)')],
          [t('أمثلة', 'Examples'), t('navbar، أزرار، toolbar، توسيط', 'Navbars, button groups, toolbars, centering'), t('page layout، galleries، dashboards', 'Page layouts, galleries, dashboards')],
          [t('محاذاة الأعمدة بين الصفوف', 'Column alignment across rows'), t('لأ', 'No'), t('أيوه', 'Yes')],
        ),
        p(
          "القاعدة العملية: لو بتفكر في **صف من الحاجات** وعايزها تتوزع حسب حجمها، Flexbox. لو بتفكر في **شبكة** والعناصر لازم تتصف في أعمدة وصفوف، [[css-grid]]. وكتير جداً بتستخدم الاتنين مع بعض: Grid للصفحة، و Flex جوه كل كارت.",
          'Practical rule: if you are thinking about **a row of things** sized by their content, use Flexbox. If you are thinking about **a grid** where items must line up in rows and columns, use [[css-grid]]. Very often you use both: Grid for the page, Flex inside each card.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('في `flex-direction: column`، أنهي خاصية بتوسط العناصر عمودياً؟', 'In `flex-direction: column`, which property centres items vertically?'),
        options: ['align-items: center', 'justify-content: center', 'vertical-align: middle', 'align-content: center'],
        answer: 1,
        explanation: t('في column الـ main axis عمودي، و justify بيشتغل على الـ main axis.', 'In column the main axis is vertical, and justify works on the main axis.'),
        difficulty: 'intermediate',
      },
      {
        q: t('container عرضه 500px، و A بـ `flex: 1 1 100px` و B بـ `flex: 3 1 100px`. عرض B؟', 'A 500px container: A is `flex: 1 1 100px`, B is `flex: 3 1 100px`. B\'s width?'),
        options: ['300px', '325px', '375px', '250px'],
        answer: 1,
        explanation: t('المساحة الفاضية 300، B ياخد 3/4 = 225 + 100 = 325.', 'Free space 300; B takes 3/4 = 225 + 100 = 325.'),
        difficulty: 'advanced',
      },
      {
        q: t('`<pre>` طويل جوه flex item بيعمل horizontal scroll للصفحة. الحل؟', 'A long `<pre>` inside a flex item causes page-level horizontal scroll. Fix?'),
        options: [t('min-width: 0 على الـ item', 'min-width: 0 on the item'), t('flex-wrap: wrap', 'flex-wrap: wrap'), 'flex-shrink: 10', 'justify-content: stretch'],
        answer: 0,
        explanation: t('الـ min-width: auto بيمنع الـ item يصغر أقل من محتواه.', 'min-width: auto prevents the item from shrinking below its content.'),
        difficulty: 'advanced',
      },
      {
        q: t('`flex: 1` يساوي إيه؟', 'What does `flex: 1` expand to?'),
        options: ['1 0 auto', '1 1 0%', '1 1 auto', '0 1 auto'],
        answer: 1,
        explanation: t('grow 1، shrink 1، basis 0% — عشان كده العناصر بتبقى متساوية.', 'grow 1, shrink 1, basis 0% — which is why items become equal.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Layout لوحة تحكم بسيطة', 'Simple dashboard layout'),
        difficulty: 'intermediate',
        requirements: [
          t('header فوق فيه لوجو يمين وزرار "خروج" في الطرف التاني.', 'A header with a logo at the start and a "Logout" button at the far end.'),
          t('تحته sidebar عرضه ثابت 240px و content بياخد الباقي.', 'Below: a fixed 240px sidebar and content taking the rest.'),
          t('الـ footer دايماً في آخر الشاشة.', 'The footer always sits at the bottom of the screen.'),
          t('محتوى طويل (code block) جوه الـ content مايكسرش الـ layout.', 'Long content (code block) inside content must not break the layout.'),
        ],
        hints: [t('body column و main flex: 1.', 'body as a column and main as flex: 1.'), t('متنساش min-width: 0.', 'Do not forget min-width: 0.')],
        solution: {
          lang: 'css',
          code: `body {
  margin: 0;
  min-block-size: 100dvh;
  display: flex;
  flex-direction: column;
}
header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 24px;
}
header .logout { margin-inline-start: auto; }

.shell {               /* wraps aside + main */
  flex: 1;
  display: flex;
}
aside { flex: 0 0 240px; }
main {
  flex: 1;
  min-inline-size: 0;
  padding: 24px;
}
main pre { overflow-x: auto; }`,
        },
        explanation: t('الـ body column و .shell بـ flex: 1 بيدفع الـ footer لتحت. الـ sidebar جامد بـ flex: 0 0 240px، والـ main بياخد الباقي، و min-inline-size: 0 بيسمح للـ pre يعمل scroll جواه بدل ما يمد الصفحة.', 'The column body with .shell at flex: 1 pushes the footer down. The sidebar is rigid at 0 0 240px, main takes the rest, and min-inline-size: 0 lets the pre scroll internally instead of stretching the page.'),
      },
      {
        title: t('Input بأيقونة وزرار', 'Input with icon and button'),
        difficulty: 'beginner',
        requirements: [
          t('search bar فيه أيقونة، وinput بياخد كل المساحة، وزرار "بحث".', 'A search bar with an icon, an input taking all space, and a "Search" button.'),
          t('كلهم في نص بعض عمودياً.', 'All vertically centred.'),
        ],
        solution: {
          lang: 'css',
          code: `.search {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  border: 1px solid #cbd5e1;
  border-radius: 999px;
}
.search input {
  flex: 1;
  min-inline-size: 0;
  border: 0;
  outline: none;
}
.search:focus-within { outline: 2px solid #4f46e5; }`,
        },
        explanation: t('الـ input بـ flex: 1 ياخد الباقي. focus-within بيرجع الـ focus ring للـ container كله عشان شلنا outline الـ input.', 'The input takes remaining space via flex: 1. focus-within restores a focus ring on the whole container since we removed the input outline.'),
      },
    ],
    interview: [
      {
        q: t('اشرح flex-grow و flex-shrink و flex-basis.', 'Explain flex-grow, flex-shrink and flex-basis.'),
        a: t(
          '`flex-basis` هو الحجم المبدئي على الـ main axis قبل التوزيع. لو فيه مساحة فاضية، بتتوزع بنسبة `flex-grow`. لو فيه عجز، بيتقص من العناصر بنسبة `flex-shrink` مضروب في الـ basis، فالعنصر الأكبر بيتقص منه أكتر. `flex: 1` = `1 1 0%` فالعناصر بتبقى متساوية، و `flex: auto` = `1 1 auto` فبتبدأ من حجم المحتوى.',
          '`flex-basis` is the starting size on the main axis before distribution. Free space is shared in proportion to `flex-grow`. A shortfall is removed in proportion to `flex-shrink` times the basis, so larger items shrink more. `flex: 1` = `1 1 0%`, giving equal items; `flex: auto` = `1 1 auto`, starting from content size.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إمتى تستخدم Flexbox وإمتى Grid؟', 'When do you use Flexbox vs Grid?'),
        a: t(
          'Flexbox للـ layouts في بعد واحد اللي المحتوى بيحدد حجمها: navbars، أزرار، توسيط، توزيع عناصر في صف. Grid لما محتاج تتحكم في صفوف وأعمدة مع بعض وعايز العناصر تتصف: page layouts، galleries، forms معقدة. وبنستخدمهم مع بعض كتير.',
          'Flexbox for one-dimensional, content-driven layouts: navbars, button groups, centering, distributing items in a row. Grid when you need control over rows and columns together and items must align: page layouts, galleries, complex forms. They are often combined.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('flex item فيه نص طويل بيطلع برّه الـ container رغم flex-shrink: 1. ليه؟', 'A flex item with long text overflows despite flex-shrink: 1. Why?'),
        a: t(
          'لأن الـ `min-width` الافتراضي للـ flex items هو `auto`، يعني min-content؛ مش هيصغر أقل من أطول كلمة أو عنصر جواه. الحل `min-width: 0` أو `overflow: hidden` على الـ item، ومع النص ممكن `overflow-wrap: anywhere`.',
          'Because flex items default to `min-width: auto`, i.e. their min-content size; they will not shrink below the longest word or child. Fix with `min-width: 0` or `overflow: hidden` on the item, plus `overflow-wrap: anywhere` for text.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['css-grid', 'css-box-model', 'responsive', 'tailwind'],
    realWorld: [
      t('كل navbar تقريباً في أي موقع حديث مبني بـ Flexbox.', 'Almost every modern navbar is built with Flexbox.'),
      t('الـ utilities بتاعة Tailwind (`flex`، `justify-between`، `gap-4`) هي نفس الخصائص دي بالظبط.', 'Tailwind utilities (`flex`, `justify-between`, `gap-4`) map directly to these properties.'),
      t('واجهات الشات (فقاعات الرسائل يمين وشمال) بتعتمد على align-self.', 'Chat UIs (message bubbles left and right) rely on align-self.'),
    ],
  },
];
