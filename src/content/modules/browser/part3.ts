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
  {
    id: 'browser-storage',
    title: t('التخزين في الـ Browser: localStorage و sessionStorage و Cookies', 'Browser Storage: localStorage, sessionStorage and Cookies'),
    summary: t(
      'الفرق بين localStorage و sessionStorage و cookies و IndexedDB: العمر، الحجم، الـ scope، مين بيبعته للسيرفر، والـ security (XSS و CSRF و `HttpOnly`/`Secure`/`SameSite`). وفين تخزن الـ auth token.',
      'localStorage vs sessionStorage vs cookies vs IndexedDB: lifetime, size, scope, what is sent to the server, and security (XSS, CSRF, `HttpOnly`/`Secure`/`SameSite`). Plus where to store an auth token.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['browser-fetch', 'browser-events'],
    objectives: [
      t('تختار الـ storage المناسب لكل نوع data', 'Choose the right storage for each kind of data'),
      t('تخزن objects في Web Storage بأمان مع الـ errors', 'Store objects in Web Storage safely, handling errors'),
      t('تفهم الـ cookie attributes وأثرها على الأمان', 'Understand cookie attributes and their security impact'),
      t('تزامن الـ state بين التابات بالـ `storage` event', 'Sync state across tabs with the `storage` event'),
    ],
    sections: [
      sec('web-storage', t('localStorage و sessionStorage', 'localStorage and sessionStorage'), [
        p(
          "الاتنين key-value store **strings بس**، حوالي 5MB لكل origin، و **synchronous** (بيوقف الـ main thread). الفرق في العمر: `localStorage` بيفضل لحد ما يتمسح (حتى بعد قفل الـ browser)، و `sessionStorage` بيعيش طول عمر **التاب** دي بس — تاب جديدة = session جديدة. الـ scope هو الـ **origin** (protocol + domain + port).",
          'Both are key-value stores of **strings only**, about 5MB per origin, and **synchronous** (they block the main thread). The difference is lifetime: `localStorage` persists until cleared (even after closing the browser), while `sessionStorage` lives only as long as **that tab** — a new tab is a new session. Scope is the **origin** (protocol + domain + port).',
        ),
        code('javascript', `
          // Objects must be serialized
          const prefs = { theme: 'dark', lang: 'ar' };
          localStorage.setItem('prefs', JSON.stringify(prefs));

          function readJSON(key, fallback) {
            try {
              const raw = localStorage.getItem(key);
              return raw === null ? fallback : JSON.parse(raw);
            } catch {
              return fallback;                 // corrupted value or storage blocked
            }
          }
          console.log(readJSON('prefs', {}).theme, readJSON('missing', 'default'));

          localStorage.setItem('count', 5);
          console.log(typeof localStorage.getItem('count'));   // always a string
          localStorage.removeItem('count');
        `, {
          notes: [
            ['9', '`getItem` بترجع `null` لو المفتاح مش موجود، و `JSON.parse` ممكن يرمي لو القيمة بايظة. وفي private mode أو لو الـ cookies مقفولة، الوصول نفسه ممكن يرمي.', '`getItem` returns `null` for missing keys, and `JSON.parse` may throw on a corrupted value. In private mode or with cookies blocked, access itself may throw.'],
            ['15', 'الأرقام بتتحول لـ strings ضمنيًا: `"5"`.', 'Numbers are implicitly stringified: `"5"`.'],
          ],
          output: "dark default\nstring",
        }),
        code('javascript', `
          // setItem can throw when the quota is full
          try {
            localStorage.setItem('cache', bigString);
          } catch (err) {
            if (err.name === 'QuotaExceededError') evictOldCache();
          }

          // Sync across tabs: fires in OTHER tabs of the same origin
          window.addEventListener('storage', (e) => {
            if (e.key === 'prefs') applyTheme(JSON.parse(e.newValue).theme);
            if (e.key === 'logout') location.assign('/login');
          });
        `, {
          notes: [['10', 'الـ `storage` event مابيتعملش في نفس التاب اللي عملت التغيير — بس في التابات التانية.', 'The `storage` event does not fire in the tab that made the change — only in the others.']],
        }),
      ]),
      sec('cookies', t('الـ Cookies', 'Cookies'), [
        p(
          "الـ cookies أقدم وأصغر (~4KB لكل cookie)، والفرق الجوهري: **الـ browser بيبعتها أوتوماتيك مع كل request للـ domain**. ده بيخليها مناسبة للـ sessions، بس بيعمل overhead على كل request وبيفتح باب الـ CSRF. السيرفر بيعملها بـ `Set-Cookie` header، والـ attributes هي اللي بتحدد الأمان.",
          'Cookies are older and smaller (~4KB each), and the crucial difference: **the browser sends them automatically with every request to the domain**. That suits sessions, but adds overhead to every request and opens the door to CSRF. The server sets them via the `Set-Cookie` header, and the attributes determine security.',
        ),
        code('http', `
          HTTP/1.1 200 OK
          Set-Cookie: session=7f3a9c; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800
        `),
        table(
          ['Attribute', t('بيعمل إيه', 'What it does')],
          ['`HttpOnly`', t('الـ JS مايقدرش يقراها (`document.cookie`) ⇒ حماية من سرقة الـ session بـ XSS', 'JS cannot read it (`document.cookie`) => protects the session from XSS theft')],
          ['`Secure`', t('بتتبعت على HTTPS بس', 'Sent over HTTPS only')],
          ['`SameSite=Lax`', t('مابتتبعتش في requests جاية من sites تانية (ماعدا navigation عادي) ⇒ حماية من CSRF. ده الـ default في Chrome', 'Not sent on cross-site subrequests (except top-level navigation) => CSRF protection. Default in Chrome')],
          ['`SameSite=Strict`', t('مابتتبعتش cross-site خالص', 'Never sent cross-site')],
          ['`SameSite=None; Secure`', t('بتتبعت cross-site (embeds، third-party) — لازم Secure', 'Sent cross-site (embeds, third-party) — requires Secure')],
          ['`Max-Age` / `Expires`', t('من غيرهم = session cookie بتتمسح لما الـ browser يقفل', 'Without them = session cookie, deleted when the browser closes')],
          ['`Domain` / `Path`', t('مين يستلمها (subdomains، paths)', 'Who receives it (subdomains, paths)')],
        ),
        code('javascript', `
          // Reading/writing non-HttpOnly cookies from JS (clunky string API)
          document.cookie = 'lang=ar; Max-Age=31536000; Path=/; SameSite=Lax';
          const cookies = Object.fromEntries(document.cookie.split('; ').map(c => c.split('=')));
          console.log(cookies.lang);
        `, { output: 'ar' }),
        info(
          'الـ fetch مابيبعتش cookies لـ origin تاني إلا بـ `credentials: "include"`، والسيرفر لازم يرد بـ `Access-Control-Allow-Credentials: true` و origin محدد (مش `*`). راجع [[browser-fetch]].',
          'fetch does not send cookies to another origin unless `credentials: "include"` is set, and the server must answer with `Access-Control-Allow-Credentials: true` and an explicit origin (not `*`). See [[browser-fetch]].',
        ),
      ]),
      sec('compare', t('المقارنة وفين تخزن الـ token', 'Comparison and where to put the token'), [
        table(
          ['', 'localStorage', 'sessionStorage', 'Cookie', 'IndexedDB'],
          [t('العمر', 'Lifetime'), t('دايم', 'Persistent'), t('التاب', 'Tab'), t('حسب Max-Age', 'Per Max-Age'), t('دايم', 'Persistent')],
          [t('الحجم', 'Size'), '~5MB', '~5MB', '~4KB', t('مئات MB+', 'Hundreds of MB+')],
          [t('بيتبعت للسيرفر', 'Sent to server'), t('لأ', 'No'), t('لأ', 'No'), t('أيوه، أوتوماتيك', 'Yes, automatically'), t('لأ', 'No')],
          [t('JS يقدر يقراه', 'Readable by JS'), t('أيوه', 'Yes'), t('أيوه', 'Yes'), t('لأ لو HttpOnly', 'No if HttpOnly'), t('أيوه', 'Yes')],
          ['API', t('sync، strings', 'Sync, strings'), t('sync، strings', 'Sync, strings'), t('string header', 'String header'), t('async، objects و blobs', 'Async, objects and blobs')],
          [t('استخدام مناسب', 'Good for'), t('preferences، drafts', 'Preferences, drafts'), t('multi-step form في تاب', 'Multi-step form in a tab'), t('session id', 'Session id'), t('offline data، caches كبيرة', 'Offline data, large caches')],
        ),
        p(
          "**فين تخزن الـ auth token؟** أي حاجة في `localStorage` أي JS في الصفحة يقدر يقراها — يعني أي XSS (أو npm package مخترق) يسرق الـ token ويستخدمه من أي مكان. الـ cookie بـ `HttpOnly; Secure; SameSite=Lax` مايتقريش من JS، فالـ XSS لسه خطير بس مايقدرش **يسرق** الـ session. عشان كده التوصية العامة: session/refresh token في `HttpOnly` cookie، والـ access token القصير (لو موجود) في الـ memory بس.",
          '**Where should the auth token live?** Anything in `localStorage` is readable by any JS on the page — so any XSS (or compromised npm package) can steal the token and use it from anywhere. An `HttpOnly; Secure; SameSite=Lax` cookie is unreadable by JS, so XSS remains dangerous but cannot **exfiltrate** the session. Hence the general recommendation: the session/refresh token in an `HttpOnly` cookie, and any short-lived access token in memory only.',
        ),
        warn(
          'ماتخزنش passwords أو بيانات حساسة (رقم كارت، بيانات شخصية) في أي client storage. وخلي بالك إن الـ localStorage بيفضل على أجهزة مشتركة بعد ما المستخدم يعمل logout — امسحه.',
          'Never store passwords or sensitive data (card numbers, personal data) in any client storage. And remember localStorage survives logout on shared devices — clear it.',
        ),
        mistake(
          'استخدام `localStorage` كـ cache كبير لـ API responses على الـ main thread: `JSON.parse` لـ 3MB بيعمل jank ملحوظ. للـ data الكبيرة استخدم IndexedDB (مثلًا بمكتبة `idb`).',
          'Using `localStorage` as a big API cache on the main thread: `JSON.parse` of 3MB causes noticeable jank. For large data use IndexedDB (e.g. via the `idb` library).',
        ),
        best(
          'حط prefix/version على المفاتيح (`app:v2:prefs`) عشان تقدر تعمل migration أو تمسح القديم بسهولة، ولف الـ access في functions بتتعامل مع الـ errors.',
          'Prefix/version your keys (`app:v2:prefs`) so you can migrate or purge old ones easily, and wrap access in functions that handle errors.',
        ),
      ]),
      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          html: `<label>Draft: <textarea id="draft" rows="3" cols="30"></textarea></label>
<p id="status"></p>`,
          js: `// Auto-save a draft to localStorage (survives reload)
const KEY = 'demo:v1:draft';
const box = document.getElementById('draft');
const status = document.getElementById('status');
try { box.value = localStorage.getItem(KEY) ?? ''; } catch { status.textContent = 'storage blocked'; }

let timer;
box.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, box.value);
      status.textContent = 'saved ' + new Date().toLocaleTimeString();
      console.log('saved', box.value.length, 'chars');
    } catch (e) { console.log('save failed:', e.name); }
  }, 500);
});`,
        }),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي storage بيتبعت أوتوماتيك مع كل HTTP request؟', 'Which storage is sent automatically with every HTTP request?'),
        options: ['localStorage', 'sessionStorage', 'Cookies', 'IndexedDB'],
        answer: 2,
        explanation: t('الـ browser بيضيف الـ cookies المطابقة في الـ `Cookie` header.', 'The browser attaches matching cookies in the `Cookie` header.'),
        difficulty: 'beginner',
      },
      {
        q: t('فتحت نفس الموقع في تاب جديدة. الـ sessionStorage؟', 'You open the same site in a new tab. sessionStorage?'),
        options: [t('نفس البيانات', 'Same data'), t('فاضي — كل تاب ليها session', 'Empty — each tab has its own session'), t('بيرمي error', 'Throws'), t('بيتنسخ من localStorage', 'Copied from localStorage')],
        answer: 1,
        explanation: t('(استثناء: "Duplicate tab" بينسخ الـ sessionStorage.)', '(Exception: "Duplicate tab" copies sessionStorage.)'),
        difficulty: 'intermediate',
      },
      {
        q: t('`HttpOnly` بيحمي من إيه بالظبط؟', 'What exactly does `HttpOnly` protect against?'),
        options: [t('CSRF', 'CSRF'), t('قراءة الـ cookie من JS (سرقة بـ XSS)', 'Reading the cookie from JS (theft via XSS)'), t('التنصت على HTTP', 'Eavesdropping over HTTP'), t('الـ cookie expiry', 'Cookie expiry')],
        answer: 1,
        explanation: t('CSRF بيتحل بـ `SameSite` و CSRF tokens، والتنصت بـ `Secure`.', 'CSRF is handled by `SameSite` and CSRF tokens; eavesdropping by `Secure`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Wrapper لـ storage بـ expiry', 'A storage wrapper with expiry'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب `storage.set(key, value, ttlMs)` و `storage.get(key)` فوق localStorage.', 'Write `storage.set(key, value, ttlMs)` and `storage.get(key)` over localStorage.'),
          t('`get` يرجّع `null` ويمسح القيمة لو انتهت، ومايرميش errors أبدًا.', '`get` returns `null` and deletes expired values, and never throws.'),
        ],
        hints: [t('خزّن `{ v, exp }` كـ JSON.', 'Store `{ v, exp }` as JSON.')],
        expected: t('`set("a", 1, 1000)` ثم `get("a")` بعد ثانيتين ⇒ `null`.', '`set("a", 1, 1000)` then `get("a")` after two seconds => `null`.'),
        solution: { lang: 'typescript', code: `const storage = {
  set<T>(key: string, value: T, ttlMs?: number): boolean {
    try {
      const exp = ttlMs ? Date.now() + ttlMs : null;
      localStorage.setItem(key, JSON.stringify({ v: value, exp }));
      return true;
    } catch {
      return false;                       // quota exceeded or storage blocked
    }
  },
  get<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      const { v, exp } = JSON.parse(raw) as { v: T; exp: number | null };
      if (exp !== null && Date.now() > exp) {
        localStorage.removeItem(key);
        return null;
      }
      return v;
    } catch {
      return null;
    }
  },
};` },
        explanation: t('الـ localStorage مالوش expiry built-in، فبنخزن وقت الانتهاء جنب القيمة ونعمل lazy cleanup وقت القراية.', 'localStorage has no built-in expiry, so we store the expiry next to the value and clean up lazily on read.'),
      },
      {
        title: t('Logout في كل التابات', 'Log out of every tab'),
        difficulty: 'intermediate',
        requirements: [t('لما المستخدم يعمل logout في تاب، كل التابات التانية تروح لـ `/login`.', 'When the user logs out in one tab, every other tab goes to `/login`.')],
        hints: [t('اكتب مفتاح في localStorage واسمع `storage` event. أو استخدم `BroadcastChannel`.', 'Write a key to localStorage and listen to the `storage` event. Or use `BroadcastChannel`.')],
        expected: t('التابات التانية تتحول خلال لحظة.', 'Other tabs redirect almost instantly.'),
        solution: { lang: 'javascript', code: `// Option 1: storage event
function logout() {
  localStorage.setItem('auth:logout', String(Date.now())); // value must change to fire
  location.assign('/login');
}
window.addEventListener('storage', (e) => {
  if (e.key === 'auth:logout') location.assign('/login');
});

// Option 2: BroadcastChannel (cleaner, no storage writes)
const bc = new BroadcastChannel('auth');
bc.onmessage = (e) => { if (e.data === 'logout') location.assign('/login'); };
function logout2() { bc.postMessage('logout'); location.assign('/login'); }` },
        explanation: t('الـ `storage` event بيتعمل بس لو القيمة اتغيرت، عشان كده بنكتب timestamp. `BroadcastChannel` معمول للغرض ده بالظبط.', 'The `storage` event fires only if the value changes, hence the timestamp. `BroadcastChannel` is designed exactly for this.'),
      },
    ],
    interview: [
      {
        q: t('localStorage ولا cookie للـ JWT؟', 'localStorage or a cookie for the JWT?'),
        a: t('`HttpOnly; Secure; SameSite` cookie أأمن ضد سرقة الـ token بـ XSS، بس محتاج حماية CSRF (SameSite بيغطي أغلبها، و CSRF token للـ state-changing requests لو محتاج). الـ localStorage أسهل مع APIs على domains مختلفة، بس أي XSS = token مسروق. لو اضطريت، access token قصير في memory + refresh token في HttpOnly cookie.', 'An `HttpOnly; Secure; SameSite` cookie is safer against XSS token theft but needs CSRF protection (SameSite covers most cases, plus a CSRF token for state-changing requests if needed). localStorage is easier across domains, but any XSS = stolen token. A common compromise: a short access token in memory + a refresh token in an HttpOnly cookie.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('ليه الـ localStorage ممكن يبطّأ الصفحة؟', 'Why can localStorage slow a page down?'),
        a: t('الـ API synchronous وبيشتغل على الـ main thread؛ قراية/كتابة + `JSON.parse` لقيم كبيرة بتعمل blocking وبتأخر الـ input والـ rendering. للـ data الكبيرة: IndexedDB (async) أو Cache API.', 'The API is synchronous on the main thread; reading/writing plus `JSON.parse` of large values blocks input and rendering. For large data: IndexedDB (async) or the Cache API.'),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['browser-fetch', 'browser-events', 'browser-debounce-throttle', 'security'],
    realWorld: [
      t('الـ theme والـ language preferences في أغلب المواقع في localStorage.', 'Theme and language preferences on most sites live in localStorage.'),
      t('Gmail و Google Docs بيستخدموا IndexedDB للـ offline mode.', 'Gmail and Google Docs use IndexedDB for offline mode.'),
    ],
  },
  {
    id: 'browser-rendering',
    title: t('الـ Browser Rendering: Reflow و Repaint', 'Browser Rendering: Reflow and Repaint'),
    summary: t(
      'الـ critical rendering path من HTML لـ pixels (DOM، CSSOM، render tree، layout، paint، composite)، يعني إيه reflow و repaint، الـ layout thrashing وإزاي تتجنبه، والـ animations اللي بتشتغل على الـ compositor.',
      'The critical rendering path from HTML to pixels (DOM, CSSOM, render tree, layout, paint, composite), what reflow and repaint mean, layout thrashing and how to avoid it, and compositor-only animations.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    prerequisites: ['browser-dom', 'browser-event-loop'],
    objectives: [
      t('تشرح مراحل الـ rendering pipeline بالترتيب', 'Explain the rendering pipeline stages in order'),
      t('تعرف أنهي CSS properties بتعمل layout أو paint أو composite بس', 'Know which CSS properties trigger layout, paint, or composite only'),
      t('تكتشف وتصلح الـ layout thrashing', 'Detect and fix layout thrashing'),
      t('تستخدم `requestAnimationFrame` و `transform` لـ animations ناعمة', 'Use `requestAnimationFrame` and `transform` for smooth animations'),
    ],
    sections: [
      sec('pipeline', t('من HTML لـ pixels', 'From HTML to pixels'), [
        p(
          "لما الـ browser يستلم HTML بيعمل سلسلة خطوات اسمها **critical rendering path**: يحوّل الـ HTML لـ **DOM**، والـ CSS لـ **CSSOM**، يجمعهم في **render tree** (العناصر الظاهرة بس — `display: none` مش فيها)، يحسب **layout** (مكان وحجم كل box)، يعمل **paint** (يرسم الـ pixels في layers)، وفي الآخر **composite** (يركّب الـ layers على الـ GPU). الهدف 60 frame في الثانية، يعني عندك حوالي **16ms** لكل frame — والـ JS بتاعك جزء منهم.",
          'When the browser receives HTML it runs a chain of steps called the **critical rendering path**: parse HTML into the **DOM** and CSS into the **CSSOM**, combine them into the **render tree** (visible elements only — `display: none` is excluded), compute **layout** (position and size of every box), **paint** (draw pixels into layers), and finally **composite** (assemble layers on the GPU). The target is 60 frames per second, giving roughly **16ms** per frame — and your JS is part of that budget.',
        ),
        diagram(`
          flowchart LR
            H["HTML"] --> DOM["DOM"]
            C["CSS"] --> CSSOM["CSSOM"]
            DOM --> RT["Render tree"]
            CSSOM --> RT
            RT --> L["Layout - reflow"]
            L --> P["Paint - repaint"]
            P --> CO["Composite - GPU"]
            JS["JavaScript"] -.->|"changes DOM/styles"| DOM
        `),
        info(
          'الـ CSS **render-blocking**: الـ browser مابيرسمش حاجة لحد ما الـ CSS يتحمل (عشان مايعرضش صفحة من غير style ويرجع يغيّرها). والـ `<script>` العادي **parser-blocking** — عشان كده بنستخدم `defer` أو `type="module"`.',
          'CSS is **render-blocking**: the browser paints nothing until CSS loads (to avoid flashing unstyled content). A plain `<script>` is **parser-blocking** — hence `defer` or `type="module"`.',
        ),
      ]),
      sec('reflow-repaint', t('Reflow مقابل Repaint مقابل Composite', 'Reflow vs repaint vs composite'), [
        p(
          "مش كل تغيير بنفس التكلفة. **Reflow (layout)**: تغيير بيأثر على الحجم أو المكان (`width`، `top`، `font-size`، إضافة عنصر) ⇒ الـ browser يعيد حساب الـ layout، وغالبًا لعناصر كتير حواليه، وبعدين paint و composite. **Repaint**: تغيير شكل من غير هندسة (`color`، `background`، `box-shadow`) ⇒ paint + composite. **Composite only**: `transform` و `opacity` على عنصر في layer لوحده ⇒ الـ GPU بيحركه من غير layout ولا paint. ده الأرخص.",
          'Not every change costs the same. **Reflow (layout)**: changes affecting size or position (`width`, `top`, `font-size`, adding an element) => the browser recomputes layout, often for many surrounding elements, then paints and composites. **Repaint**: visual changes without geometry (`color`, `background`, `box-shadow`) => paint + composite. **Composite only**: `transform` and `opacity` on an element in its own layer => the GPU moves it with no layout or paint. The cheapest.',
        ),
        table(
          [t('التغيير', 'Change'), 'Layout', 'Paint', 'Composite', t('التكلفة', 'Cost')],
          ['`width`, `height`, `margin`, `top`, `left`, `font-size`', '✔', '✔', '✔', t('عالية', 'High')],
          ['`color`, `background-color`, `box-shadow`, `visibility`', '—', '✔', '✔', t('متوسطة', 'Medium')],
          ['`transform`, `opacity`', '—', '—', '✔', t('قليلة', 'Low')],
        ),
        code('css', `
          /* Janky: animates layout every frame */
          .toast.bad  { transition: top 300ms; }
          .toast.bad.show { top: 20px; }

          /* Smooth: compositor-only */
          .toast { transition: transform 300ms, opacity 300ms; transform: translateY(-100%); opacity: 0; }
          .toast.show { transform: translateY(0); opacity: 1; }
        `, {
          notes: [['6', '`transform` مابيأثرش على مكان العناصر التانية، فمفيش reflow.', '`transform` does not affect other elements\' positions, so there is no reflow.']],
        }),
        tip(
          '`will-change: transform` بيقول للـ browser يجهز layer مقدمًا. استخدمه على عناصر محددة قبل الـ animation بس — كل layer بياخد GPU memory.',
          '`will-change: transform` tells the browser to prepare a layer in advance. Use it only on specific elements about to animate — each layer costs GPU memory.',
        ),
      ]),
      sec('thrashing', t('الـ Layout thrashing', 'Layout thrashing'), [
        p(
          "الـ browser **بيأجل** الـ layout لآخر الـ frame عشان يجمّع التغييرات. بس لو انت **قريت** قيمة layout (`offsetHeight`، `getBoundingClientRect()`، `scrollTop`، `getComputedStyle`) بعد ما **كتبت** style، الـ browser مضطر يعمل **forced synchronous layout** فورًا عشان يديك رقم صح. لو عملت كده جوه loop (اكتب، اقرا، اكتب، اقرا...) بتعمل layout مع كل iteration — ده الـ **layout thrashing**.",
          'The browser **defers** layout to the end of the frame to batch changes. But if you **read** a layout value (`offsetHeight`, `getBoundingClientRect()`, `scrollTop`, `getComputedStyle`) after **writing** a style, the browser must perform a **forced synchronous layout** immediately to give you a correct number. Doing that in a loop (write, read, write, read...) triggers layout on every iteration — that is **layout thrashing**.',
        ),
        code('javascript', `
          const items = document.querySelectorAll('.card');

          // BAD: read/write interleaved => N forced layouts
          items.forEach(el => {
            const h = el.offsetHeight;          // read  (forces layout)
            el.style.height = h * 2 + 'px';     // write (invalidates layout)
          });

          // GOOD: batch all reads, then all writes => 1 layout
          const heights = [...items].map(el => el.offsetHeight);   // reads
          items.forEach((el, i) => { el.style.height = heights[i] * 2 + 'px'; }); // writes
        `, {
          notes: [
            ['5', 'من تاني iteration، القراية دي بتجبر layout لأن الـ iteration اللي قبلها كتبت.', 'From the second iteration on, this read forces layout because the previous iteration wrote.'],
            ['10-11', 'نمط "read then write" — مكتبات زي fastdom بتعمله ليك.', 'The "read then write" pattern — libraries like fastdom do this for you.'],
          ],
        }),
        p(
          "للـ animations المبنية على JS، استخدم `requestAnimationFrame`: بينادي الـ callback **قبل** الـ paint الجاي مباشرة، مرة لكل frame، وبيقف لوحده لما التاب تبقى في الخلفية. `setTimeout(fn, 16)` مش متزامن مع الشاشة فبيعمل frames مكررة أو ضايعة. راجع [[browser-event-loop]].",
          'For JS-driven animations use `requestAnimationFrame`: it calls back right **before** the next paint, once per frame, and pauses automatically in background tabs. `setTimeout(fn, 16)` is not synced to the display, causing doubled or dropped frames. See [[browser-event-loop]].',
        ),
        code('javascript', `
          function animate(el, duration = 600) {
            const start = performance.now();
            function frame(now) {
              const progress = Math.min((now - start) / duration, 1);
              el.style.transform = \`translateX(\${progress * 300}px)\`;  // composite-only
              if (progress < 1) requestAnimationFrame(frame);
            }
            requestAnimationFrame(frame);
          }
        `),
        mistake(
          'تعمل animation لـ `left` أو `width` بـ JS كل frame على عناصر كتير. على موبايل متوسط ده بيبقى 20 fps. استخدم `transform: translate/scale`.',
          'Animating `left` or `width` with JS every frame on many elements. On a mid-range phone that drops to 20 fps. Use `transform: translate/scale`.',
        ),
      ]),
      sec('tools-practices', t('الأدوات وأفضل الممارسات', 'Tools and best practices'), [
        ul(
          ['DevTools → Performance: سجّل وشوف المستطيلات البنفسجي (Layout) مع تحذير "Forced reflow".', 'DevTools → Performance: record and look for purple Layout blocks with a "Forced reflow" warning.'],
          ['DevTools → Rendering: فعّل "Paint flashing" تشوف إيه بيتعاد رسمه، و "Layer borders".', 'DevTools → Rendering: enable "Paint flashing" to see what repaints, and "Layer borders".'],
          ['اعمل تعديلات DOM كتير مرة واحدة: `DocumentFragment` أو `replaceChildren()` أو بناء HTML string.', 'Batch many DOM changes: a `DocumentFragment`, `replaceChildren()`, or building one HTML string.'],
          ['غيّر `class` واحد بدل ما تعدل 5 inline styles.', 'Toggle one `class` instead of editing five inline styles.'],
          ['`content-visibility: auto` على sections طويلة برا الشاشة بيأجل الـ layout والـ paint بتاعها.', '`content-visibility: auto` on long off-screen sections defers their layout and paint.'],
          ['`contain: layout paint` بيعزل component عشان التغييرات جواه ماتأثرش على باقي الصفحة.', '`contain: layout paint` isolates a component so internal changes do not affect the rest of the page.'],
        ),
        version(
          '`content-visibility` مدعوم في Chrome 85+ و Firefox 125+ و Safari 18+.',
          '`content-visibility` is supported in Chrome 85+, Firefox 125+ and Safari 18+.',
        ),
        best(
          'حدد الـ dimensions للصور والـ embeds (`width`/`height` أو `aspect-ratio`) عشان تمنع layout shifts (CLS) لما تتحمل.',
          'Set dimensions on images and embeds (`width`/`height` or `aspect-ratio`) to prevent layout shifts (CLS) as they load.',
        ),
        warn(
          'ماتعملش micro-optimization من غير قياس. ابدأ بالـ Performance panel، لاقي الـ long task أو الـ forced reflow الحقيقي، وبعدين صلّح.',
          'Do not micro-optimize without measuring. Start with the Performance panel, find the real long task or forced reflow, then fix it.',
        ),
      ]),
      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          html: `<div id="wrap"></div>`,
          css: `.box { height: 10px; margin: 1px 0; background: steelblue; }`,
          js: `const wrap = document.getElementById('wrap');
const frag = document.createDocumentFragment();
for (let i = 0; i < 1500; i++) { const d = document.createElement('div'); d.className = 'box'; frag.append(d); }
wrap.append(frag);
const boxes = [...wrap.children];

let t0 = performance.now();
boxes.forEach(b => { const w = b.offsetWidth; b.style.width = (w - 1) + 'px'; });
console.log('interleaved read/write:', (performance.now() - t0).toFixed(1), 'ms');

t0 = performance.now();
const widths = boxes.map(b => b.offsetWidth);
boxes.forEach((b, i) => { b.style.width = (widths[i] - 1) + 'px'; });
console.log('batched reads then writes:', (performance.now() - t0).toFixed(1), 'ms');`,
        }),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي property أرخص في الـ animation؟', 'Which property is cheapest to animate?'),
        options: ['left', 'width', 'transform', 'margin-top'],
        answer: 2,
        explanation: t('`transform` composite-only؛ الباقي بيعمل layout.', '`transform` is composite-only; the rest trigger layout.'),
        difficulty: 'beginner',
      },
      {
        q: t('الكود ده بيعمل إيه: `el.style.width = "100px"; console.log(el.offsetWidth);`؟', 'What does this do: `el.style.width = "100px"; console.log(el.offsetWidth);`?'),
        options: [t('ولا حاجة خاصة', 'Nothing special'), t('forced synchronous layout', 'A forced synchronous layout'), t('repaint بس', 'Only a repaint'), t('error', 'An error')],
        answer: 1,
        explanation: t('القراية بعد الكتابة بتجبر الـ browser يحسب الـ layout فورًا.', 'Reading after writing forces the browser to compute layout immediately.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`visibility: hidden` مقابل `display: none` في الـ render tree؟', '`visibility: hidden` vs `display: none` in the render tree?'),
        options: [
          t('الاتنين مش موجودين', 'Both are absent'),
          t('`display: none` مش موجود؛ `visibility: hidden` موجود وبياخد مساحة', '`display: none` is absent; `visibility: hidden` is present and takes space'),
          t('الاتنين موجودين', 'Both are present'),
          t('العكس', 'The opposite'),
        ],
        answer: 1,
        explanation: t('عشان كده تبديل `display` بيعمل reflow، و `visibility` repaint بس.', 'That is why toggling `display` reflows, while `visibility` only repaints.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('صلّح infinite scroll بيعمل jank', 'Fix a janky infinite scroll'),
        difficulty: 'advanced',
        requirements: [
          t('الكود ده بيضيف 50 item واحد واحد ويقرا `scrollHeight` بعد كل واحد. صلّحه:', 'This code appends 50 items one by one and reads `scrollHeight` after each. Fix it:'),
          t('الكود: `items.forEach(i => { list.innerHTML += render(i); if (list.scrollHeight > max) trim(); })`', 'The code: `items.forEach(i => { list.innerHTML += render(i); if (list.scrollHeight > max) trim(); })`'),
        ],
        hints: [
          t('`innerHTML +=` بيعيد parse كل الـ list في كل مرة — O(n²) — وبيمسح الـ listeners.', '`innerHTML +=` re-parses the whole list every time — O(n²) — and wipes listeners.'),
        ],
        expected: t('layout واحد بعد إضافة الـ batch كله.', 'A single layout after appending the whole batch.'),
        solution: { lang: 'javascript', code: `function appendBatch(list, items, max) {
  const frag = document.createDocumentFragment();
  for (const item of items) {
    const li = document.createElement('li');
    li.textContent = item.title;          // safe from XSS too
    frag.append(li);
  }
  list.append(frag);                      // one DOM insertion (write)
  requestAnimationFrame(() => {
    if (list.scrollHeight > max) trim();  // one read, after the write batch
  });
}` },
        explanation: t('الـ fragment بيجمع كل الكتابات في insertion واحد، والقراية بقت مرة واحدة. ولو الـ list ضخمة جدًا، الحل الأكبر هو virtualization (رسم الظاهر بس).', 'The fragment batches every write into one insertion, and the read happens once. For very large lists, the bigger fix is virtualization (render only what is visible).'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين reflow و repaint؟', 'What is the difference between reflow and repaint?'),
        a: t('الـ reflow (layout) إعادة حساب أحجام وأماكن العناصر — غالي لأنه بيأثر على عناصر كتير وبيتبعه paint. الـ repaint إعادة رسم pixels من غير تغيير هندسة (لون، خلفية). و `transform`/`opacity` ممكن يتجنبوا الاتنين ويروحوا للـ composite بس.', 'Reflow (layout) recomputes element sizes and positions — expensive because it cascades to many elements and is followed by paint. Repaint redraws pixels without geometry changes (color, background). `transform`/`opacity` can skip both and only composite.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('صفحة بتعمل scroll بتقطيع. تبدأ منين؟', 'A page scrolls with stutter. Where do you start?'),
        a: t('أسجل في Performance panel وأنا بعمل scroll: أدور على long tasks، forced reflows في scroll handlers، paint areas كبيرة (Paint flashing). الأسباب الشائعة: scroll listener بيقرا layout ويكتب (أحوله لـ IntersectionObserver أو rAF + passive)، `box-shadow`/`filter` تقيلة على عناصر كتير، صور من غير dimensions، أو `background-attachment: fixed`.', 'Record in the Performance panel while scrolling: look for long tasks, forced reflows in scroll handlers, large paint areas (Paint flashing). Common causes: a scroll listener reading and writing layout (move to IntersectionObserver or rAF + passive), heavy `box-shadow`/`filter` on many elements, images without dimensions, or `background-attachment: fixed`.'),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['browser-dom', 'browser-event-loop', 'browser-events', 'browser-debounce-throttle', 'fe-arch'],
    realWorld: [
      t('Core Web Vitals (INP و CLS) بيقيسوا مباشرة نتايج المشاكل دي، وجوجل بيستخدمهم في الـ ranking.', 'Core Web Vitals (INP and CLS) directly measure these problems, and Google uses them in ranking.'),
      t('مكتبات الـ animation زي Framer Motion و GSAP بتفضّل `transform` و `opacity` للسبب ده.', 'Animation libraries like Framer Motion and GSAP prefer `transform` and `opacity` for this reason.'),
    ],
  },
  {
    id: 'browser-debounce-throttle',
    title: t('الـ Debouncing والـ Throttling', 'Debouncing and Throttling'),
    summary: t(
      'إزاي تتحكم في events بتتكرر بسرعة (input، scroll، resize): debounce بيستنى الهدوء، throttle بيحدد معدل ثابت، و `requestAnimationFrame` throttle متزامن مع الشاشة — ومتى تستخدم بدائل زي `IntersectionObserver`.',
      'How to tame rapidly repeating events (input, scroll, resize): debounce waits for quiet, throttle caps the rate, `requestAnimationFrame` throttling syncs with the display — and when alternatives like `IntersectionObserver` are better.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    prerequisites: ['browser-timers', 'browser-events'],
    objectives: [
      t('تفرّق بين debounce و throttle وتختار الصح', 'Distinguish debounce from throttle and pick the right one'),
      t('تفهم leading و trailing edges', 'Understand leading and trailing edges'),
      t('تعمل rAF throttle للحاجات المرئية', 'Build an rAF throttle for visual updates'),
      t('تدمج debounce مع `AbortController` في search حقيقي', 'Combine debounce with `AbortController` in a real search'),
    ],
    sections: [
      sec('problem', t('المشكلة: events كتير جدًا', 'The problem: too many events'), [
        p(
          "الـ `scroll` و `mousemove` و `resize` ممكن يتعملوا **عشرات المرات في الثانية**، والـ `input` مع كل حرف. لو كل event بيعمل request للسيرفر أو حسابات layout، الصفحة هتتقل والسيرفر هيتضرب. الحل إننا نقلل عدد مرات **تنفيذ** الـ handler من غير ما نقلل الـ events نفسها. تخيل أسانسير: مابيطلعش مع أول واحد يدخل — بيستنى لحد ما الناس تبطّل تدخل (debounce). أما الأتوبيس فبيقوم كل 10 دقايق مهما حصل (throttle).",
          '`scroll`, `mousemove` and `resize` can fire **dozens of times per second**, and `input` fires on every keystroke. If each event triggers a server request or layout work, the page lags and the server gets hammered. The fix is to reduce how often the handler **runs** without reducing the events themselves. Picture an elevator: it does not leave when the first person steps in — it waits until people stop entering (debounce). A bus leaves every 10 minutes no matter what (throttle).',
        ),
        diagram(`
          flowchart LR
            subgraph Events["raw events"]
              E1["e"] --- E2["e"] --- E3["e"] --- E4["e"] --- E5["e"]
            end
            Events --> D["debounce 300ms: 1 call after the last event"]
            Events --> T["throttle 100ms: 1 call per 100ms window"]
        `),
        table(
          ['', 'Debounce', 'Throttle'],
          [t('بينفّذ', 'Runs'), t('بعد ما الـ events تقف X ms', 'After events stop for X ms'), t('مرة بالكتير كل X ms', 'At most once per X ms')],
          [t('أثناء نشاط مستمر', 'During continuous activity'), t('مابينفّذش خالص', 'Never runs'), t('بينفّذ بانتظام', 'Runs regularly')],
          [t('أمثلة', 'Examples'), t('search box، auto-save، validation، resize نهائي', 'Search box, auto-save, validation, final resize'), t('scroll position، drag، mousemove، progress', 'Scroll position, drag, mousemove, progress')],
        ),
      ]),
      sec('implementations', t('التنفيذ', 'Implementations'), [
        p(
          "الاتنين **closures** بتحتفظ بـ timer state (راجع [[browser-timers]]). الـ debounce بيعمل reset للـ timer مع كل call. الـ throttle بيسجّل آخر وقت تنفيذ. الـ **leading** edge معناه نفّذ فورًا في أول event؛ الـ **trailing** معناه نفّذ في آخر الفترة بآخر arguments.",
          'Both are **closures** holding timer state (see [[browser-timers]]). Debounce resets the timer on every call. Throttle records the last execution time. The **leading** edge means run immediately on the first event; **trailing** means run at the end of the window with the latest arguments.',
        ),
        code('javascript', `
          function debounce(fn, wait, { leading = false } = {}) {
            let timer = null;
            return function (...args) {
              const callNow = leading && timer === null;
              clearTimeout(timer);
              timer = setTimeout(() => {
                timer = null;
                if (!leading) fn.apply(this, args);   // trailing call
              }, wait);
              if (callNow) fn.apply(this, args);      // leading call
            };
          }

          function throttle(fn, wait) {
            let last = 0, trailing = null;
            return function (...args) {
              const now = Date.now();
              const remaining = wait - (now - last);
              if (remaining <= 0) {
                last = now;
                fn.apply(this, args);
              } else {
                clearTimeout(trailing);
                trailing = setTimeout(() => { last = Date.now(); fn.apply(this, args); }, remaining);
              }
            };
          }
        `, {
          notes: [
            ['4', 'الـ leading بيشتغل بس لو مفيش timer شغال — يعني أول event بعد فترة هدوء.', 'Leading fires only when no timer is pending — the first event after a quiet period.'],
            ['24', 'الـ trailing call بيضمن إن آخر حالة (آخر scroll position) تتعالج.', 'The trailing call ensures the final state (last scroll position) is handled.'],
          ],
        }),
        p(
          "للحاجات **المرئية** (تحريك عنصر مع الماوس، parallax، progress bar)، أحسن throttle هو `requestAnimationFrame`: مرة واحدة لكل frame، متزامن مع الـ paint، وبيقف في التابات المخفية. راجع [[browser-rendering]].",
          'For **visual** work (moving an element with the mouse, parallax, a progress bar), the best throttle is `requestAnimationFrame`: once per frame, synced with paint, paused in hidden tabs. See [[browser-rendering]].',
        ),
        code('javascript', `
          function rafThrottle(fn) {
            let scheduled = false, lastArgs;
            return (...args) => {
              lastArgs = args;
              if (scheduled) return;
              scheduled = true;
              requestAnimationFrame(() => { scheduled = false; fn(...lastArgs); });
            };
          }
          const bar = document.querySelector('#progress');
          window.addEventListener('scroll', rafThrottle(() => {
            const max = document.documentElement.scrollHeight - innerHeight;
            bar.style.transform = \`scaleX(\${scrollY / max})\`;
          }), { passive: true });
        `),
      ]),
      sec('real-search', t('Search حقيقي: debounce + abort', 'A real search: debounce + abort'), [
        p(
          "الـ debounce لوحده مش كفاية: لو المستخدم وقف 300ms، اتبعت request، وبعدين كتب تاني، ممكن الرد القديم يوصل **بعد** الجديد ويعرض نتائج غلط (race condition). الحل: debounce يقلل الـ requests، و `AbortController` يلغي القديم. راجع [[browser-fetch]].",
          'Debounce alone is not enough: if the user pauses 300ms, a request goes out, then they type again, the old response may arrive **after** the new one and show wrong results (a race condition). The fix: debounce reduces requests, and `AbortController` cancels the stale one. See [[browser-fetch]].',
        ),
        code('javascript', `
          let controller = null;

          const search = debounce(async (q) => {
            controller?.abort();
            if (q.trim().length < 2) return render([]);
            controller = new AbortController();
            try {
              const res = await fetch('/api/search?q=' + encodeURIComponent(q), { signal: controller.signal });
              render(await res.json());
            } catch (err) {
              if (err.name !== 'AbortError') showError(err);
            }
          }, 300);

          input.addEventListener('input', (e) => search(e.target.value));
        `, {
          notes: [
            ['5', 'ماتعملش request لحرف واحد — بيرجع نتائج كتير ومالهاش لازمة.', 'Skip single-character queries — they return huge, useless result sets.'],
          ],
        }),
        tip(
          'بدائل أحسن أحيانًا: `IntersectionObserver` لـ infinite scroll و lazy loading بدل scroll listener، و `ResizeObserver` بدل `window.resize` لما يهمك حجم عنصر معين.',
          'Sometimes better alternatives exist: `IntersectionObserver` for infinite scroll and lazy loading instead of a scroll listener, and `ResizeObserver` instead of `window.resize` when you care about one element\'s size.',
        ),
        mistake(
          'تعمل debounce **جوه** الـ handler: `input.oninput = () => debounce(search, 300)()`. كده بتعمل debounced function جديدة مع كل event، فمفيش أي debouncing. اعملها مرة واحدة برا.',
          'Creating the debounce **inside** the handler: `input.oninput = () => debounce(search, 300)()`. That builds a new debounced function per event, so nothing is debounced. Create it once, outside.',
        ),
        mistake(
          'في React: `const onChange = debounce(...)` جوه الـ component بيتعمل من جديد مع كل render. استخدم `useMemo`/`useRef` وألغيه في الـ cleanup.',
          'In React: `const onChange = debounce(...)` inside the component is recreated every render. Use `useMemo`/`useRef` and cancel it in cleanup.',
        ),
        best(
          'قيم شائعة: search 250–400ms، auto-save 1000ms، resize 150ms، scroll → rAF. وقيسها مع مستخدمين حقيقيين.',
          'Common values: search 250–400ms, auto-save 1000ms, resize 150ms, scroll → rAF. Validate them with real users.',
        ),
      ]),
      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          html: `<p>Move the mouse over the box.</p>
<div id="area" style="height:120px;border:1px dashed #888;display:grid;place-items:center">move here</div>
<p>raw: <b id="raw">0</b> · throttled(200ms): <b id="thr">0</b> · debounced(300ms): <b id="deb">0</b></p>`,
          js: `function debounce(fn, wait) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), wait); }; }
function throttle(fn, wait) {
  let last = 0, tr;
  return (...a) => {
    const now = Date.now(), rem = wait - (now - last);
    if (rem <= 0) { last = now; fn(...a); }
    else { clearTimeout(tr); tr = setTimeout(() => { last = Date.now(); fn(...a); }, rem); }
  };
}
const c = { raw: 0, thr: 0, deb: 0 };
const show = k => document.getElementById(k).textContent = ++c[k];
const onThr = throttle(() => show('thr'), 200);
const onDeb = debounce(() => { show('deb'); console.log('mouse stopped'); }, 300);
document.getElementById('area').addEventListener('mousemove', () => { show('raw'); onThr(); onDeb(); });`,
        }),
      ]),
    ],
    quiz: [
      {
        q: t('Auto-save لـ editor بعد ما المستخدم يبطّل كتابة. تستخدم إيه؟', 'Auto-save an editor after the user stops typing. Which technique?'),
        options: ['throttle', 'debounce', 'setInterval', 'requestAnimationFrame'],
        answer: 1,
        explanation: t('عايزين نستنى الهدوء.', 'We want to wait for a pause.'),
        difficulty: 'beginner',
      },
      {
        q: t('المستخدم بيعمل scroll مستمر 5 ثواني. debounce(300) هيتنفذ كام مرة أثناءها؟', 'A user scrolls continuously for 5 seconds. How many times does debounce(300) run during that?'),
        options: ['0', '1', '16', '5'],
        answer: 0,
        explanation: t('كل event بيعمل reset؛ بيتنفذ مرة واحدة **بعد** ما الـ scroll يقف.', 'Each event resets the timer; it runs once **after** scrolling stops.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `requestAnimationFrame` أحسن من `throttle(fn, 16)` لتحديث الـ UI؟', 'Why is `requestAnimationFrame` better than `throttle(fn, 16)` for UI updates?'),
        options: [t('أسرع في الـ CPU', 'Faster CPU-wise'), t('متزامن مع الـ refresh rate الفعلي وبيقف في التابات المخفية', 'Synced with the actual refresh rate and paused in hidden tabs'), t('بيشتغل في worker', 'Runs in a worker'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('شاشات 120Hz مثلًا محتاجة 8ms مش 16.', '120Hz screens, for example, need 8ms, not 16.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Debounce بـ cancel و flush', 'Debounce with cancel and flush'),
        difficulty: 'intermediate',
        requirements: [
          t('ضيف `cancel()` (يلغي الـ call المعلق) و `flush()` (ينفذه فورًا لو فيه واحد معلق).', 'Add `cancel()` (drop the pending call) and `flush()` (run it now if one is pending).'),
          t('استخدم `flush` في `beforeunload` عشان الـ auto-save مايضيعش.', 'Use `flush` on `beforeunload` so the auto-save is not lost.'),
        ],
        hints: [t('خزّن آخر `this` و args عشان `flush` يستخدمهم.', 'Store the last `this` and args so `flush` can use them.')],
        expected: t('قفل الصفحة بعد الكتابة بـ 100ms بيحفظ برضه.', 'Closing the page 100ms after typing still saves.'),
        solution: { lang: 'typescript', code: `function debounce<A extends unknown[]>(fn: (...args: A) => void, wait: number) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: A | null = null;

  const invoke = () => {
    const args = pending!;
    pending = null; timer = null;
    fn(...args);
  };
  const debounced = (...args: A) => {
    pending = args;
    if (timer) clearTimeout(timer);
    timer = setTimeout(invoke, wait);
  };
  debounced.cancel = () => { if (timer) clearTimeout(timer); timer = null; pending = null; };
  debounced.flush = () => { if (timer) { clearTimeout(timer); invoke(); } };
  return debounced;
}

const save = debounce((text: string) => localStorage.setItem('draft', text), 1000);
window.addEventListener('beforeunload', () => save.flush());` },
        explanation: t('`flush` بيحوّل الـ call المعلق لـ call فوري. الـ lodash `debounce` فيه نفس الـ API.', '`flush` turns the pending call into an immediate one. lodash `debounce` exposes the same API.'),
      },
      {
        title: t('Infinite scroll من غير scroll listener', 'Infinite scroll without a scroll listener'),
        difficulty: 'intermediate',
        requirements: [t('حمّل الصفحة الجاية لما sentinel element في آخر القائمة يقرب يظهر.', 'Load the next page when a sentinel element at the end of the list approaches the viewport.')],
        hints: [t('`IntersectionObserver` مع `rootMargin: "300px"`.', '`IntersectionObserver` with `rootMargin: "300px"`.')],
        expected: t('مفيش handler بيشتغل أثناء الـ scroll؛ الـ load بيحصل قبل ما المستخدم يوصل للآخر.', 'No handler runs during scrolling; loading happens before the user reaches the end.'),
        solution: { lang: 'javascript', code: `const sentinel = document.querySelector('#sentinel');
let page = 1, loading = false;

const io = new IntersectionObserver(async ([entry]) => {
  if (!entry.isIntersecting || loading) return;
  loading = true;
  const items = await fetch('/api/items?page=' + ++page).then(r => r.json());
  if (items.length === 0) io.disconnect();          // no more data
  appendItems(items);
  loading = false;
}, { rootMargin: '300px' });

io.observe(sentinel);` },
        explanation: t('الـ browser هو اللي بيحسب التقاطع off the main thread، فمفيش throttling ولا layout reads من ناحيتك. الـ `loading` flag بيمنع requests مكررة.', 'The browser computes intersections off the main thread, so you need no throttling or layout reads. The `loading` flag prevents duplicate requests.'),
      },
    ],
    interview: [
      {
        q: t('اكتب debounce واشرح ليه بيحتاج closure.', 'Write debounce and explain why it needs a closure.'),
        a: t('الـ debounced function لازم تفتكر الـ timer بين الـ calls؛ الـ closure بيخلي `timer` private ومحفوظ لكل instance. كل call بيعمل `clearTimeout` و `setTimeout` جديد، وبنستخدم regular function + `apply` عشان نحافظ على `this` والـ arguments.', 'The debounced function must remember the timer between calls; a closure keeps `timer` private and persistent per instance. Each call does `clearTimeout` and a new `setTimeout`, and we use a regular function + `apply` to preserve `this` and arguments.'),
        level: 'junior',
        kind: 'coding',
        code: { lang: 'javascript', code: `const debounce = (fn, ms) => {
  let t;
  return function (...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), ms);
  };
};` },
      },
      {
        q: t('الـ search بتاعك فيه debounce بس أحيانًا بيعرض نتائج قديمة. ليه؟', 'Your search is debounced but sometimes shows stale results. Why?'),
        a: t('Race condition: request قديم رده اتأخر ووصل بعد الجديد. الـ debounce بيقلل الـ requests بس مابيضمنش الترتيب. الحل: `AbortController` للطلب السابق، أو request id وتجاهل أي رد مش للأحدث.', 'A race condition: an older request\'s response arrived after the newer one. Debounce reduces requests but does not guarantee ordering. Fix: an `AbortController` for the previous request, or a request id that ignores any response not from the latest.'),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['browser-timers', 'browser-events', 'browser-fetch', 'browser-rendering', 'challenges-frontend'],
    realWorld: [
      t('الـ autocomplete في Google و Amazon بيستخدم debounce + cancellation.', 'Autocomplete on Google and Amazon uses debounce + cancellation.'),
      t('RxJS فيه `debounceTime` و `throttleTime` و `switchMap` اللي بيعمل الـ cancel أوتوماتيك.', 'RxJS has `debounceTime`, `throttleTime` and `switchMap`, which cancels automatically.'),
    ],
  },
];
export default lessons;
