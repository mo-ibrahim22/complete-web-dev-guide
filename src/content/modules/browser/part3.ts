import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'browser-events',
    title: t('الـ Events: Bubbling و Capturing و Delegation', 'Events: Bubbling, Capturing and Delegation'),
    summary: t(
      'إزاي `addEventListener` شغال، الـ event object، الـ 3 phases (capture → target → bubble)، `preventDefault` مقابل `stopPropagation`، الـ event delegation، الـ options (`once`، `passive`، `signal`)، والـ custom events.',
      'How `addEventListener` works, the event object, the three phases (capture → target → bubble), `preventDefault` vs `stopPropagation`, event delegation, listener options (`once`, `passive`, `signal`), and custom events.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['browser-dom', 'browser-event-loop'],
    objectives: [
      t('تسجل وتشيل listeners صح', 'Register and remove listeners correctly'),
      t('تشرح الـ capture والـ bubble phases وترتيب التنفيذ', 'Explain the capture and bubble phases and execution order'),
      t('تفرّق بين `target` و `currentTarget` و `preventDefault` و `stopPropagation`', 'Distinguish `target` vs `currentTarget` and `preventDefault` vs `stopPropagation`'),
      t('تستخدم الـ event delegation لقوائم ديناميكية', 'Use event delegation for dynamic lists'),
    ],
    sections: [
      sec('basics', t('أساسيات الـ events', 'Event basics'), [
        p(
          "الـ event إشارة من الـ browser إن حاجة حصلت: click، كتابة، submit، scroll، تحميل. بنسجّل **listener** بـ `addEventListener(type, handler, options)`. الـ handler بيتنفذ كـ task في الـ event loop (زي ما شفنا في [[browser-event-loop]]) وبياخد **event object** فيه كل التفاصيل.",
          'An event is the browser signaling that something happened: a click, typing, submit, scroll, load. We register a **listener** with `addEventListener(type, handler, options)`. The handler runs as a task on the event loop (as seen in [[browser-event-loop]]) and receives an **event object** with all the details.',
        ),
        code('javascript', `
          const btn = document.querySelector('#save');

          function onSave(event) {
            console.log(event.type, event.target.id, event.clientX, event.timeStamp > 0);
          }
          btn.addEventListener('click', onSave);
          btn.removeEventListener('click', onSave);     // same function reference

          // This can NOT be removed — a new arrow each time:
          btn.addEventListener('click', () => console.log('forever'));
        `, {
          notes: [
            ['7', '`removeEventListener` محتاج **نفس** الـ reference ونفس الـ `capture` flag.', '`removeEventListener` needs the **same** reference and the same `capture` flag.'],
            ['10', 'anonymous function مالهاش reference ⇒ مستحيل تتشال (إلا بـ `signal`).', 'An anonymous function has no reference => cannot be removed (except via `signal`).'],
          ],
        }),
        table(
          [t('الـ Option', 'Option'), t('بيعمل إيه', 'What it does')],
          ['`once: true`', t('الـ listener بيتشال أوتوماتيك بعد أول مرة', 'Removed automatically after the first call')],
          ['`passive: true`', t('وعد إنك مش هتعمل `preventDefault` ⇒ scroll أنعم', 'Promise not to call `preventDefault` => smoother scrolling')],
          ['`capture: true`', t('يتنفذ في الـ capture phase', 'Runs during the capture phase')],
          ['`signal`', t('`AbortController` يشيل listeners كتير مرة واحدة', 'An `AbortController` removes many listeners at once')],
        ),
        code('javascript', `
          const ac = new AbortController();
          window.addEventListener('resize', onResize, { signal: ac.signal });
          window.addEventListener('keydown', onKey, { signal: ac.signal });
          document.addEventListener('scroll', onScroll, { signal: ac.signal, passive: true });
          // On component destroy:
          ac.abort();   // all three removed
        `),
      ]),
      sec('propagation', t('الـ Propagation: capture ثم target ثم bubble', 'Propagation: capture, target, bubble'), [
        p(
          "لما تدوس على `<button>` جوه `<li>` جوه `<ul>`، الـ event مش بيحصل للـ button بس. بيمشي رحلة من 3 مراحل: **capture** نازل من `window` لحد الـ parent، **target** عند العنصر نفسه، و **bubble** طالع تاني لـ `window`. الـ listeners العادية بتشتغل في الـ bubble. عشان كده listener على `ul` بيسمع clicks على أي button جواه.",
          'When you click a `<button>` inside an `<li>` inside a `<ul>`, the event does not happen only to the button. It travels in three phases: **capture** going down from `window` to the parent, **target** at the element itself, and **bubble** going back up to `window`. Regular listeners run during bubbling. That is why a listener on `ul` hears clicks on any button inside it.',
        ),
        diagram(`
          flowchart TD
            W["window"] -->|"1 capture"| D["document"]
            D -->|"1 capture"| U["ul"]
            U -->|"1 capture"| L["li"]
            L -->|"2 target"| B["button"]
            B -.->|"3 bubble"| L2["li"]
            L2 -.->|"3 bubble"| U2["ul"]
            U2 -.->|"3 bubble"| D2["document"]
        `, t('رحلة الـ click event.', 'The journey of a click event.')),
        playground({
          html: `<ul id="list"><li id="item"><button id="btn">Click me</button></li></ul>`,
          js: `const log = (label) => (e) => console.log(label, '| target:', e.target.id, '| currentTarget:', e.currentTarget.id || 'document');
document.addEventListener('click', log('document capture'), true);
document.getElementById('list').addEventListener('click', log('ul bubble'));
document.getElementById('item').addEventListener('click', log('li capture'), { capture: true });
document.getElementById('btn').addEventListener('click', log('button target'));
document.addEventListener('click', log('document bubble'));
// Click the button and predict the order before looking!`,
        }),
        p(
          "الترتيب: `document capture` ← `li capture` ← `button target` ← `ul bubble` ← `document bubble`. لاحظ إن `target` دايمًا الـ button (العنصر اللي اتداس عليه فعلًا)، و `currentTarget` هو العنصر اللي الـ listener متسجل عليه.",
          'Order: `document capture` → `li capture` → `button target` → `ul bubble` → `document bubble`. Note that `target` is always the button (the element actually clicked), while `currentTarget` is the element the listener is attached to.',
        ),
        table(
          [t('الـ Method', 'Method'), t('بيعمل إيه', 'What it does'), t('مثال', 'Example')],
          ['`preventDefault()`', t('يلغي السلوك الافتراضي للـ browser', 'Cancels the browser\'s default action'), t('form مايعملش reload، link مايفتحش', 'Form does not reload, link does not navigate')],
          ['`stopPropagation()`', t('يوقف الرحلة للـ ancestors', 'Stops the journey to ancestors'), t('click جوه modal مايقفلوش', 'Click inside a modal does not close it')],
          ['`stopImmediatePropagation()`', t('كمان يمنع باقي listeners نفس العنصر', 'Also blocks other listeners on the same element'), t('نادر', 'Rare')],
        ),
        warn(
          '`stopPropagation` بيكسر حاجات مش شايفها: analytics على `document`، dropdowns بتقفل لما تدوس برا، الـ frameworks. استخدمه بحذر، وغالبًا الأحسن تفحص `event.target` في الـ listener الأعلى.',
          '`stopPropagation` breaks things you cannot see: analytics on `document`, dropdowns that close on outside clicks, frameworks. Use it sparingly; usually it is better to inspect `event.target` in the higher listener.',
        ),
        info(
          'مش كل الـ events بتعمل bubble: `focus`، `blur`، `mouseenter`، `mouseleave`، `load` مابيعملوش. استخدم `focusin`/`focusout` لو محتاج bubbling.',
          'Not every event bubbles: `focus`, `blur`, `mouseenter`, `mouseleave` and `load` do not. Use `focusin`/`focusout` when you need bubbling.',
        ),
      ]),
      sec('delegation', t('الـ Event delegation', 'Event delegation'), [
        p(
          "بدل ما تحط listener على كل `<li>` في قائمة فيها 1000 عنصر (وتفتكر تحط listener لكل عنصر جديد بيتضاف)، حط **listener واحد على الـ parent** واستخدم `event.target.closest()` تعرف مين اتداس عليه. ده بيوفر memory وبيشتغل أوتوماتيك مع العناصر اللي بتتضاف بعدين.",
          'Instead of attaching a listener to each `<li>` in a 1000-item list (and remembering to attach one to every new item), attach **one listener to the parent** and use `event.target.closest()` to find what was clicked. It saves memory and works automatically for elements added later.',
        ),
        code('javascript', `
          const list = document.querySelector('#todos');

          list.addEventListener('click', (event) => {
            const btn = event.target.closest('button[data-action]');
            if (!btn || !list.contains(btn)) return;           // click elsewhere
            const id = btn.closest('li').dataset.id;
            if (btn.dataset.action === 'delete') removeTodo(id);
            if (btn.dataset.action === 'toggle') toggleTodo(id);
          });

          // New items work without extra listeners:
          list.insertAdjacentHTML('beforeend',
            '<li data-id="42">Buy bread <button data-action="delete">x</button></li>');
        `, {
          notes: [
            ['4', '`closest` مهم: لو الـ button فيه `<svg>` أو `<span>`، الـ `target` هيبقى الـ icon مش الـ button.', '`closest` matters: if the button contains an `<svg>` or `<span>`, `target` is the icon, not the button.'],
            ['5', '`contains` بيتأكد إن العنصر جوه الـ list دي مش في list متداخلة تانية.', '`contains` ensures the element belongs to this list, not a nested one.'],
          ],
        }),
        mistake(
          'مقارنة `event.target.tagName === "BUTTON"` — بتفشل أول ما تحط icon جوه الـ button.',
          'Checking `event.target.tagName === "BUTTON"` — it fails as soon as you put an icon inside the button.',
        ),
      ]),
      sec('custom-forms', t('Custom events والـ forms', 'Custom events and forms'), [
        code('javascript', `
          // Custom event: decoupled communication between components
          const cart = document.querySelector('#cart');
          cart.addEventListener('cart:add', (e) => console.log('added', e.detail.sku));
          cart.dispatchEvent(new CustomEvent('cart:add', {
            detail: { sku: 'TEA-01', qty: 2 },
            bubbles: true,          // let ancestors hear it too
          }));

          // Forms: listen to submit, not the button click
          document.querySelector('form').addEventListener('submit', (e) => {
            e.preventDefault();                       // no full-page reload
            const data = Object.fromEntries(new FormData(e.currentTarget));
            console.log(data);
          });
        `, {
          notes: [
            ['6', 'الـ custom events مابتعملش bubble إلا لو قلت `bubbles: true`.', 'Custom events do not bubble unless you set `bubbles: true`.'],
            ['10', '`submit` بيتعمل كمان لما المستخدم يدوس Enter — `click` على الزرار بيفوّته.', '`submit` also fires when the user presses Enter — a button `click` listener misses that.'],
          ],
          output: "added TEA-01",
        }),
        best(
          'استخدم `passive: true` لـ `touchstart`/`wheel`/`scroll`، و `signal` للـ cleanup، والـ delegation للقوائم. ودايمًا سجّل `submit` على الـ form.',
          'Use `passive: true` for `touchstart`/`wheel`/`scroll`, `signal` for cleanup, delegation for lists, and always listen to `submit` on the form.',
        ),
        version(
          'الـ `signal` option في `addEventListener` مدعوم في كل الـ browsers الحديثة من 2021 (Chrome 90+، Firefox 86+، Safari 15+).',
          'The `signal` option of `addEventListener` is supported in all modern browsers since 2021 (Chrome 90+, Firefox 86+, Safari 15+).',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('Listener على `ul` و click على `<span>` جوه `<button>` جوه `<li>`. `e.target` و `e.currentTarget` إيه؟', 'A listener on `ul`, click on a `<span>` inside a `<button>` inside an `<li>`. What are `e.target` and `e.currentTarget`?'),
        options: ['button / ul', 'span / ul', 'ul / span', 'li / ul'],
        answer: 1,
        explanation: t('`target` أعمق عنصر اتداس عليه، `currentTarget` صاحب الـ listener.', '`target` is the deepest element clicked; `currentTarget` owns the listener.'),
        difficulty: 'intermediate',
      },
      {
        q: t('عايز تمنع الـ link يفتح صفحة جديدة. تستخدم إيه؟', 'You want to stop a link from navigating. What do you use?'),
        options: ['stopPropagation()', 'preventDefault()', 'return false في addEventListener', 'removeEventListener'],
        answer: 1,
        explanation: t('`return false` بيشتغل بس في الـ inline handlers القديمة (`onclick`)، مش مع `addEventListener`.', '`return false` only works in legacy inline handlers (`onclick`), not with `addEventListener`.'),
        difficulty: 'beginner',
      },
      {
        q: t('ميزة الـ event delegation الأساسية؟', 'The key benefit of event delegation?'),
        options: [t('أسرع في كل الحالات', 'Faster in every case'), t('listener واحد بيغطي عناصر كتير وعناصر بتتضاف بعدين', 'One listener covers many elements, including ones added later'), t('بيمنع الـ bubbling', 'Prevents bubbling'), t('بيشتغل مع `focus`', 'Works with `focus`')],
        answer: 1,
        explanation: t('بيعتمد على الـ bubbling أصلًا.', 'It relies on bubbling in the first place.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `passive: true` بيحسن الـ scroll؟', 'Why does `passive: true` improve scrolling?'),
        options: [t('بيقلل عدد الـ events', 'Fewer events fire'), t('الـ browser مش محتاج يستنى الـ handler عشان يعرف هيتعمل `preventDefault` ولا لأ', 'The browser need not wait for the handler to learn whether it calls `preventDefault`'), t('بيشغّل الـ handler في worker', 'Runs the handler in a worker'), t('بيعمل throttle', 'It throttles')],
        answer: 1,
        explanation: t('الـ compositor يقدر يعمل scroll فورًا على thread تاني.', 'The compositor can scroll immediately on another thread.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Dropdown بيقفل لما تدوس برا', 'A dropdown that closes on outside click'),
        difficulty: 'intermediate',
        requirements: [
          t('زرار بيفتح/يقفل menu. أي click برا الـ menu والزرار بيقفلها. Escape بيقفلها.', 'A button toggles a menu. Any click outside the menu and button closes it. Escape closes it.'),
          t('من غير `stopPropagation`، ومع cleanup لكل الـ listeners.', 'Without `stopPropagation`, and with cleanup for all listeners.'),
        ],
        hints: [t('listener على `document` يفحص `menu.contains(e.target)`.', 'A `document` listener checks `menu.contains(e.target)`.')],
        expected: t('الـ menu يتقفل بالـ click برا أو Escape، والـ `destroy()` يشيل كل حاجة.', 'The menu closes on outside click or Escape, and `destroy()` removes everything.'),
        solution: { lang: 'javascript', code: `function dropdown(button, menu) {
  const ac = new AbortController();
  const { signal } = ac;
  const close = () => { menu.hidden = true; button.setAttribute('aria-expanded', 'false'); };
  const open = () => { menu.hidden = false; button.setAttribute('aria-expanded', 'true'); };

  button.addEventListener('click', () => (menu.hidden ? open() : close()), { signal });
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) && !button.contains(e.target)) close();
  }, { signal });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); }, { signal });

  return { destroy: () => ac.abort() };
}` },
        explanation: t('فحص `contains` على المستوى الأعلى بدل `stopPropagation` بيخلي باقي الصفحة تسمع الـ clicks عادي. الـ `aria-expanded` للـ accessibility.', 'A `contains` check at the top level instead of `stopPropagation` lets the rest of the page keep hearing clicks. `aria-expanded` is for accessibility.'),
      },
      {
        title: t('جدول بـ delegation', 'A delegated table'),
        difficulty: 'beginner',
        requirements: [t('جدول فيه 500 صف، كل صف فيه زرار Edit و Delete. listener واحد بس.', 'A table of 500 rows, each with Edit and Delete buttons. Only one listener.')],
        hints: [t('`data-action` على الأزرار و `data-id` على الـ `<tr>`.', '`data-action` on the buttons and `data-id` on the `<tr>`.')],
        expected: t('Delete يشيل الصف، Edit يطبع الـ id.', 'Delete removes the row, Edit logs the id.'),
        solution: { lang: 'javascript', code: `const tbody = document.querySelector('tbody');
tbody.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const row = btn.closest('tr');
  const { id } = row.dataset;
  if (btn.dataset.action === 'delete') row.remove();
  else if (btn.dataset.action === 'edit') console.log('edit', id);
});` },
        explanation: t('listener واحد بدل 1000، والصفوف الجديدة بتشتغل أوتوماتيك.', 'One listener instead of 1000, and new rows work automatically.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ event propagation.', 'Explain event propagation.'),
        a: t('3 phases: capture من `window` نازل للـ parent، target عند العنصر، bubble طالع لـ `window`. الـ listeners الافتراضية في الـ bubble؛ `{ capture: true }` للـ capture. `stopPropagation` بيوقف الرحلة، و `preventDefault` بيلغي السلوك الافتراضي — حاجتين مختلفتين تمامًا.', 'Three phases: capture from `window` down to the parent, target at the element, bubble back up to `window`. Listeners default to bubbling; `{ capture: true }` for capture. `stopPropagation` halts the journey; `preventDefault` cancels the default action — two entirely different things.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('صفحة SPA بتبطأ كل ما تتنقل بين الصفحات. الشك في الـ listeners. إزاي تتأكد وتصلح؟', 'An SPA slows down with every navigation. You suspect listeners. How do you confirm and fix it?'),
        a: t('في Chrome DevTools: `getEventListeners(window)` في الـ console، أو Performance monitor (JS event listeners count) وهو بيزيد. وفي Memory heap snapshot دور على detached nodes. الحل: كل component يسجّل بـ `signal` ويعمل `abort()` في الـ destroy/unmount، أو يستخدم delegation.', 'In Chrome DevTools: `getEventListeners(window)` in the console, or the Performance monitor showing the listener count climbing. In a Memory heap snapshot, look for detached nodes. Fix: every component registers with a `signal` and calls `abort()` on destroy/unmount, or uses delegation.'),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['browser-dom', 'browser-event-loop', 'browser-debounce-throttle', 'browser-rendering'],
    realWorld: [
      t('React بيعمل delegation على الـ root container لكل الـ events (من React 17).', 'React delegates all events to the root container (since React 17).'),
      t('مكتبات الـ analytics بتسمع clicks على `document` في الـ capture phase عشان محدش يوقفها.', 'Analytics libraries listen to clicks on `document` in the capture phase so nobody can stop them.'),
    ],
  },
];
export default lessons;
