import { t, p, code, table, tip, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'challenges-debugging',
    title: t('تمارين Debugging', 'Debugging Exercises'),
    summary: t(
      'منهج منظم للـ debugging (reproduce → isolate → hypothesize → verify)، وأشهر الـ bugs اللي بتيجي في الإنترفيو: closures في loops، async في forEach، mutation، floating point، و stale `this`.',
      'A systematic debugging method (reproduce → isolate → hypothesize → verify) and the classic interview bugs: closures in loops, async in forEach, mutation, floating point, and lost `this`.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['challenges-frontend', 'js-advanced', 'browser'],
    objectives: [
      t('تمشي على منهج ثابت بدل التخمين', 'Follow a fixed method instead of guessing'),
      t('تتعرف على أشهر 6 bugs في JS من أول نظرة', 'Spot the six most common JS bugs at a glance'),
      t('تستخدم أدوات الـ DevTools (breakpoints، conditional breakpoints، logpoints)', 'Use DevTools tools (breakpoints, conditional breakpoints, logpoints)'),
      t('تشرح الـ root cause بصوت عالي زي ما الـ interviewer عايز', 'Explain the root cause out loud the way interviewers expect'),
    ],
    sections: [
      sec('method', t('المنهج: ماتخمنش', 'The method: do not guess'), [
        p(
          "الـ debugging مش موهبة، ده process. **1) Reproduce**: اعمل أصغر input يطلّع الـ bug كل مرة. **2) Isolate**: قسّم الكود نصين (binary search برضه!) لحد ما تلاقي أول سطر القيمة فيه بتبقى غلط. **3) Hypothesize**: قول فرضية واحدة محددة. **4) Verify**: اثبتها بـ log أو breakpoint قبل ما تغيّر الكود، وبعد الـ fix اكتب test يمنع رجوعها.",
          'Debugging is not talent, it is a process. **1) Reproduce**: find the smallest input that triggers the bug every time. **2) Isolate**: bisect the code (binary search again!) until you find the first line where a value goes wrong. **3) Hypothesize**: state one specific hypothesis. **4) Verify**: prove it with a log or breakpoint before changing code, and after the fix add a test that prevents regressions.',
        ),
        table(
          [t('الأداة', 'Tool'), t('امتى', 'When')],
          [t('`debugger;` / breakpoint', '`debugger;` / breakpoint'), t('عايز تشوف الـ state كله في لحظة', 'You need the full state at one moment')],
          ['Conditional breakpoint', t('الـ bug بيحصل في iteration رقم 9000 بس', 'The bug only happens on iteration 9000')],
          ['Logpoint', t('log من غير ما تعدّل الكود أو تعمل rebuild', 'Logging without editing code or rebuilding')],
          [t('`console.table` / `console.trace`', '`console.table` / `console.trace`'), t('arrays of objects / مين نادى الـ function', 'Arrays of objects / who called the function')],
          [t('Pause on exceptions', 'Pause on exceptions'), t('error بيتبلع في `catch` في مكان ما', 'An error is swallowed in some `catch`')],
          ['`git bisect`', t('كان شغال الأسبوع اللي فات', 'It worked last week')],
        ),
        best(
          'في الإنترفيو، اتكلم وانت بتـ debug: "متوقع X، الـ output Y، يبقى المشكلة بين السطر ده وده". الـ interviewer بيقيّم طريقة التفكير أكتر من سرعة الـ fix.',
          'In interviews, narrate while debugging: "I expected X, got Y, so the problem lies between these lines". Interviewers grade the reasoning more than the speed of the fix.',
        ),
      ]),
      sec('classic-bugs', t('أشهر الـ bugs', 'The classic bugs'), [
        p(
          "**Bug 1 — `var` في loop مع callback**: الـ `var` function-scoped، فكل الـ callbacks بتشارك نفس `i` اللي وصل لآخر قيمة. الحل `let` (binding جديد لكل iteration). راجع [[js-advanced]].",
          '**Bug 1 — `var` in a loop with callbacks**: `var` is function-scoped, so every callback shares the same `i`, which has reached its final value. The fix is `let` (a fresh binding per iteration). See [[js-advanced]].',
        ),
        code('javascript', `
          for (var i = 0; i < 3; i++) setTimeout(() => console.log('var', i));
          for (let j = 0; j < 3; j++) setTimeout(() => console.log('let', j));
        `, { output: 'var 3\nvar 3\nvar 3\nlet 0\nlet 1\nlet 2' }),
        p(
          "**Bug 2 — `await` جوه `forEach`**: الـ `forEach` مابيستناش الـ promise اللي الـ callback بيرجعه، فالكود اللي بعده بيشتغل قبل ما أي حاجة تخلص. استخدم `for...of` (متسلسل) أو `Promise.all(arr.map(...))` (متوازي).",
          '**Bug 2 — `await` inside `forEach`**: `forEach` ignores the promise the callback returns, so the following code runs before anything finishes. Use `for...of` (sequential) or `Promise.all(arr.map(...))` (parallel).',
        ),
        code('javascript', `
          const save = id => new Promise(r => setTimeout(() => r(id), 10));
          async function buggy(ids) {
            const done = [];
            ids.forEach(async id => done.push(await save(id)));
            return done;                       // returns [] immediately
          }
          async function fixed(ids) {
            return Promise.all(ids.map(save)); // parallel, ordered
          }
          buggy([1, 2]).then(r => console.log('buggy', r));
          fixed([1, 2]).then(r => console.log('fixed', r));
        `, { output: 'buggy []\nfixed [1, 2]' }),
        p(
          "**Bug 3 — Mutation مشتركة**: `sort()` و `reverse()` و `splice()` بيعدلوا الـ array الأصلي. في React/Angular ده بيبوّظ الـ change detection لأن الـ reference ماتغيرش. استخدم `toSorted()` و `toReversed()` و spread.",
          '**Bug 3 — Shared mutation**: `sort()`, `reverse()` and `splice()` mutate the original array. In React/Angular this breaks change detection because the reference does not change. Use `toSorted()`, `toReversed()` and spread.',
        ),
        p(
          "**Bug 4 — Floating point**: `0.1 + 0.2 !== 0.3` لأن الأرقام IEEE-754 binary. للفلوس اشتغل بأصغر وحدة كـ integers (قروش) أو `Intl.NumberFormat` للعرض. للمقارنة: `Math.abs(a - b) < Number.EPSILON`.",
          '**Bug 4 — Floating point**: `0.1 + 0.2 !== 0.3` because numbers are IEEE-754 binary. For money use integer minor units (cents/piasters) and `Intl.NumberFormat` for display. To compare: `Math.abs(a - b) < Number.EPSILON`.',
        ),
        p(
          "**Bug 5 — ضياع `this`**: لما تبعت method كـ callback (`button.addEventListener('click', obj.handle)`) الـ `this` بيبقى الـ button أو `undefined`. الحل arrow function أو `.bind(obj)` أو class field arrow.",
          '**Bug 5 — Lost `this`**: passing a method as a callback (`button.addEventListener(\'click\', obj.handle)`) makes `this` the button or `undefined`. Fix with an arrow function, `.bind(obj)`, or a class-field arrow.',
        ),
        p(
          "**Bug 6 — Race condition في الـ search**: المستخدم كتب `ab` ثم `abc`؛ رد `ab` وصل **بعد** رد `abc` فعرضنا نتائج قديمة. الحل `AbortController` للطلب القديم (شوف [[browser-fetch]]) أو تجاهل أي رد مش لآخر طلب.",
          '**Bug 6 — Search race condition**: the user typed `ab` then `abc`; the `ab` response arrived **after** `abc`, so stale results were shown. Fix with an `AbortController` for the previous request (see [[browser-fetch]]) or ignore any response that is not for the latest request.',
        ),
        code('javascript', `
          let controller;
          async function search(q) {
            controller?.abort();                         // cancel the previous request
            controller = new AbortController();
            try {
              const res = await fetch('/api/search?q=' + encodeURIComponent(q), { signal: controller.signal });
              render(await res.json());
            } catch (err) {
              if (err.name !== 'AbortError') throw err;  // aborts are expected
            }
          }
        `, {
          notes: [['9', 'ماتبلعش كل الـ errors — بس الـ `AbortError` متوقع.', 'Do not swallow every error — only `AbortError` is expected.']],
        }),
        mistake(
          '`catch (e) {}` فاضي "عشان الـ error يختفي". إنت كده خبيت الـ bug بس، والـ debugging بعد كده بقى أصعب بكتير.',
          'An empty `catch (e) {}` "to make the error go away". You only hid the bug, and future debugging becomes much harder.',
        ),
        tip(
          'الـ stack trace بيتقري من **فوق**: أول سطر من كودك (مش من node_modules) هو غالبًا مكان البداية.',
          'Read a stack trace from the **top**: the first frame from your own code (not node_modules) is usually where to start.',
        ),
      ]),
      sec('playground', t('اصطاد الـ bug', 'Hunt the bug'), [
        p(
          "الكود ده المفروض يطبع إجمالي السلة 0.6 ويطبع أسماء المنتجات بترتيبها الأصلي. فيه **3 bugs**. شغّله، لاحظ الـ output، وصلّحهم واحدة واحدة.",
          'This code should print a cart total of 0.6 and the product names in their original order. It has **3 bugs**. Run it, observe the output, and fix them one at a time.',
        ),
        playground({
          js: `const cart = [
  { name: 'Tea', price: 0.1 },
  { name: 'Coffee', price: 0.2 },
  { name: 'Juice', price: 0.3 },
];

function total(items) {
  return items.reduce((sum, i) => sum + i.price, 0);
}

function cheapestFirst(items) {
  return items.sort((a, b) => a.price > b.price);   // bug?
}

console.log('total === 0.6 ?', total(cart) === 0.6);  // bug?
const sorted = cheapestFirst(cart);
console.log('cheapest:', sorted[0].name);
console.log('original order:', cart.map(i => i.name).join(', ')); // bug?`,
        }),
      ]),
    ],
    quiz: [
      {
        q: t('`[1,2,3].forEach(async x => await save(x)); console.log("done")` — امتى `done` بتتطبع؟', '`[1,2,3].forEach(async x => await save(x)); console.log("done")` — when is `done` printed?'),
        options: [t('بعد ما الـ 3 saves يخلصوا', 'After all 3 saves finish'), t('فورًا قبل ما أي save يخلص', 'Immediately, before any save finishes'), t('بعد أول save', 'After the first save'), t('عمرها ما بتتطبع', 'Never')],
        answer: 1,
        explanation: t('`forEach` بيتجاهل الـ promises اللي بترجع من الـ callback.', '`forEach` ignores the promises returned by its callback.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ bug بيحصل بس لما `userId === 4521`. أنسب أداة؟', 'The bug only happens when `userId === 4521`. Best tool?'),
        options: ['console.log', 'Conditional breakpoint', 'git blame', 'Lighthouse'],
        answer: 1,
        explanation: t('بيوقف بس لما الشرط يتحقق، من غير ما تعدّل الكود.', 'It pauses only when the condition holds, without editing code.'),
        difficulty: 'beginner',
      },
      {
        q: t('أول خطوة صح لما QA يبلّغ عن bug؟', 'The correct first step when QA reports a bug?'),
        options: [t('تعدّل الكود اللي شاكك فيه', 'Edit the suspected code'), t('تعمل reproduce بأصغر حالة ممكنة', 'Reproduce it with the smallest possible case'), t('تعمل revert لآخر commit', 'Revert the last commit'), t('تضيف try/catch', 'Add a try/catch')],
        answer: 1,
        explanation: t('من غير reproduce مش هتعرف إن الـ fix اشتغل فعلًا.', 'Without a reproduction you cannot know the fix actually worked.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صلّح الـ cart playground', 'Fix the cart playground'),
        difficulty: 'beginner',
        requirements: [
          t('`total` يرجع 0.6 بالظبط عند المقارنة.', '`total` compares exactly equal to 0.6.'),
          t('`cheapestFirst` يرتب صح ومايعدلش `cart`.', '`cheapestFirst` sorts correctly and does not mutate `cart`.'),
        ],
        hints: [t('اشتغل بالقروش (integers). والـ comparator لازم يرجع رقم.', 'Work in cents (integers). The comparator must return a number.')],
        expected: t('`total === 0.6 ? true`، `cheapest: Tea`، `original order: Tea, Coffee, Juice`', '`total === 0.6 ? true`, `cheapest: Tea`, `original order: Tea, Coffee, Juice`'),
        solution: { lang: 'javascript', code: `function total(items) {
  const cents = items.reduce((sum, i) => sum + Math.round(i.price * 100), 0);
  return cents / 100;                               // 60 / 100 === 0.6
}

function cheapestFirst(items) {
  return items.toSorted((a, b) => a.price - b.price); // numeric + non-mutating
}
// total: O(n); cheapestFirst: O(n log n) time, O(n) space` },
        explanation: t('3 bugs: floating point في الجمع، comparator بيرجع boolean، و `sort` بيعدّل الأصل. `toSorted` (ES2023) بيرجع نسخة.', 'Three bugs: floating point in the sum, a boolean comparator, and `sort` mutating the original. `toSorted` (ES2023) returns a copy.'),
      },
      {
        title: t('Memory leak في component', 'Memory leak in a component'),
        difficulty: 'intermediate',
        requirements: [
          t('الـ widget ده بيتعمل mount و unmount كتير، والـ memory بتزيد. لاقي السبب وصلّحه:', 'This widget mounts and unmounts often, and memory keeps growing. Find the cause and fix it:'),
          t('الكود: `function mount(el) { window.addEventListener("resize", () => el.textContent = innerWidth); setInterval(() => poll(el), 1000); }`', 'The code: `function mount(el) { window.addEventListener("resize", () => el.textContent = innerWidth); setInterval(() => poll(el), 1000); }`'),
        ],
        hints: [t('الـ listener والـ interval ماسكين reference لـ `el` حتى بعد ما يتشال من الـ DOM.', 'The listener and interval hold a reference to `el` even after it leaves the DOM.')],
        expected: t('`mount` يرجع `unmount` بينضّف كل حاجة؛ heap snapshot بعد 100 mount/unmount مافيهوش detached elements.', '`mount` returns an `unmount` that cleans everything; a heap snapshot after 100 mount/unmount cycles shows no detached elements.'),
        solution: { lang: 'javascript', code: `function mount(el) {
  const ac = new AbortController();
  window.addEventListener('resize', () => { el.textContent = innerWidth; }, { signal: ac.signal });
  const id = setInterval(() => poll(el), 1000);
  return function unmount() {
    ac.abort();          // removes every listener registered with this signal
    clearInterval(id);
  };
}` },
        explanation: t('الـ closures ماسكة `el` فالـ GC مايقدرش يمسحه (detached DOM tree). `{ signal }` في `addEventListener` بيشيل كل الـ listeners بسطر واحد. في DevTools → Memory دوّر على "Detached".', 'The closures hold `el`, so GC cannot free it (a detached DOM tree). `{ signal }` in `addEventListener` removes all listeners in one line. In DevTools → Memory, search for "Detached".'),
      },
    ],
    interview: [
      {
        q: t('احكيلي عن أصعب bug صلحته.', 'Tell me about the hardest bug you fixed.'),
        a: t('استخدم STAR: الموقف (bug بيظهر في production بس)، المهمة، الـ actions (إزاي عملت reproduce، الأدوات، الفرضيات اللي اتنفت)، والنتيجة (الـ fix + test + إزاي منعت تكراره). ركز على الـ process مش الحظ.', 'Use STAR: the situation (a production-only bug), the task, the actions (how you reproduced it, tools, hypotheses ruled out), and the result (fix + test + how you prevented recurrence). Emphasize process, not luck.'),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('bug بيحصل في production ومش عارف تعمله reproduce locally. تعمل إيه؟', 'A bug happens in production and you cannot reproduce it locally. What do you do?'),
        a: t('أجمع context: error tracking (Sentry) بالـ stack trace والـ browser والـ release، الـ logs بالـ request id، الـ source maps. أقارن الفروق: data، env vars، timing/latency، feature flags. أحاول أعيد نفس الـ data أو network throttling. لو لسه، أضيف logging مستهدف وأعمل deploy.', 'Gather context: error tracking (Sentry) with stack trace, browser and release; logs by request id; source maps. Compare differences: data, env vars, timing/latency, feature flags. Try replaying the same data or throttling the network. If still stuck, add targeted logging and deploy.'),
        level: 'advanced',
        kind: 'debugging',
      },
    ],
    related: ['challenges-frontend', 'challenges-sorting-binary-search', 'browser-fetch', 'browser-event-loop', 'js-advanced'],
    realWorld: [
      t('أغلب الـ production incidents في الـ frontend بتطلع race conditions أو null data من API.', 'Most frontend production incidents turn out to be race conditions or null data from an API.'),
      t('`git bisect run npm test` بيلاقي الـ commit اللي كسر حاجة أوتوماتيك.', '`git bisect run npm test` finds the breaking commit automatically.'),
    ],
  },
];
export default lessons;
