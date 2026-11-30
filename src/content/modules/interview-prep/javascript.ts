import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-javascript',
    title: t('أسئلة إنترفيو: JavaScript', 'Interview Questions: JavaScript'),
    summary: t(
      'الـ closures، الـ this، الـ event loop، الـ promises، الـ prototypes، الـ equality، والـ memory — أكتر موضوع بيتسأل فيه في الفرونت والباك.',
      'Closures, this, the event loop, promises, prototypes, equality and memory — the most-asked topic for both frontend and backend roles.',
    ),
    difficulty: 'intermediate',
    minutes: 30,
    group: t('اللغات', 'Languages'),
    prerequisites: ['js-basics', 'js-advanced', 'browser'],
    objectives: [
      t('تتوقع output أي snippet فيه event loop أو closures أو this', 'Predict the output of snippets involving the event loop, closures or this'),
      t('تكتب polyfills وhelpers شائعة على السبورة', 'Write common polyfills and helpers on the whiteboard'),
      t('تشرح الـ internals بلغة واضحة وتربطها بمشاكل حقيقية', 'Explain internals clearly and tie them to real bugs'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'إنترفيو الـ JavaScript فيه نوعين أسئلة: "إيه الـ output؟" و "اكتب function بتعمل كذا". الاتنين بيختبروا فهمك للـ runtime مش حفظ syntax. راجع [[js-advanced]] و [[browser]]، وجرّب الـ challenges العملية في [[challenges]].',
          'JavaScript interviews have two question types: "what is the output?" and "write a function that does X". Both test runtime understanding, not syntax memorization. Review [[js-advanced]] and [[browser]], and practice the hands-on [[challenges]].',
        ),
        table(
          [t('الموضوع', 'Topic'), t('اللي بيتسأل', 'What is asked')],
          ['Scope & closures', t('loop مع `var`، counters، data privacy', '`var` in loops, counters, data privacy')],
          ['this', t('arrow vs regular، `bind`، callbacks', 'Arrow vs regular, `bind`, callbacks')],
          ['Event loop', t('ترتيب sync / microtask / macrotask', 'Order of sync / microtask / macrotask')],
          ['Promises', t('`all` vs `allSettled`، error handling', '`all` vs `allSettled`, error handling')],
          ['Prototypes', t('الـ chain، `class` كـ syntax sugar', 'The chain, `class` as syntax sugar')],
          ['Coding', 'debounce, throttle, deep clone, curry'],
        ),
        tip(
          'في أسئلة "إيه الـ output"، اكتب الـ call stack والـ queues على ورقة وامشي سطر سطر. متخمنش.',
          'For "what is the output" questions, sketch the call stack and queues on paper and step line by line. Do not guess.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('`var` مقابل `let` مقابل `const`؟', '`var` vs `let` vs `const`?'),
        a: t('`var` function-scoped، بيتعمله hoisting ويتعمل initialize بـ `undefined`، وينفع يتعرف تاني. `let` و `const` block-scoped، بيتعملهم hoisting بس في الـ Temporal Dead Zone لحد سطر التعريف (الوصول قبله `ReferenceError`). `const` بيمنع إعادة الـ assignment مش الـ mutation: `const arr = []; arr.push(1)` شغال.', '`var` is function-scoped, hoisted and initialized to `undefined`, and can be redeclared. `let` and `const` are block-scoped, hoisted but in the Temporal Dead Zone until their declaration (accessing early throws `ReferenceError`). `const` prevents reassignment, not mutation: `const arr = []; arr.push(1)` works.'),
        level: 'beginner',
        kind: 'concept',
        mistakes: [t('القول إن `let` مش بيتعمله hoisting', 'Saying `let` is not hoisted'), t('الاعتقاد إن `const` بيعمل object immutable', 'Believing `const` makes objects immutable')],
      },
      {
        q: t('إيه الـ output؟ وإزاي تصلحه؟', 'What is the output, and how do you fix it?'),
        a: t('بيطبع `3 3 3`. الـ `var` له binding واحد للـ function كلها، والـ callbacks بتشتغل بعد ما الـ loop يخلص و `i` بقى 3. الحل: `let` (binding جديد لكل iteration) فيطبع `0 1 2`، أو IIFE/closure بياخد `i` كـ parameter.', 'It prints `3 3 3`. `var` has one binding for the whole function, and callbacks run after the loop ends when `i` is 3. Fix: `let` (a fresh binding per iteration) prints `0 1 2`, or an IIFE/closure capturing `i` as a parameter.'),
        level: 'junior',
        kind: 'debugging',
        code: { lang: 'javascript', code: `for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}` },
        followUps: [t('اشرح ليه `let` بيحل المشكلة على مستوى الـ spec', 'Explain why `let` fixes it at the spec level')],
      },
      {
        q: t('إيه هو الـ closure واستخدامه العملي؟', 'What is a closure and its practical uses?'),
        a: t('الـ closure هو function ومعاها الـ lexical environment اللي اتعملت فيه، فتقدر توصل للـ variables بتاعته حتى بعد ما الـ outer function تخلص. استخداماته: data privacy (module pattern)، factories (`makeCounter`)، memoization، الـ debounce/throttle، والـ hooks في React كلها مبنية عليه. العيب: ممكن يمسك references كبيرة في الـ memory لو مش واخد بالك.', 'A closure is a function bundled with the lexical environment where it was created, so it can access those variables after the outer function returns. Uses: data privacy (module pattern), factories (`makeCounter`), memoization, debounce/throttle, and React hooks rely on it. Downside: it can retain large references in memory if careless.'),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'javascript', code: `function memoize(fn) {
  const cache = new Map();
  return (arg) => cache.has(arg) ? cache.get(arg) : (cache.set(arg, fn(arg)), cache.get(arg));
}` },
      },
      {
        q: t('اترتب الـ output ده إزاي؟', 'What order does this print in?'),
        a: t('`1 4 3 2`. الـ sync الأول (`1` و `4`). بعد ما الـ call stack يفضى، الـ event loop بيفضي الـ microtask queue كلها (`then` → `3`) قبل أي macrotask، وبعدين الـ `setTimeout` (`2`). `await` كمان بيكمل كـ microtask.', '`1 4 3 2`. Synchronous code first (`1`, `4`). Once the call stack is empty, the event loop drains the entire microtask queue (`then` → `3`) before any macrotask, then `setTimeout` (`2`). `await` continuations are microtasks too.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'javascript', code: `console.log(1);
setTimeout(() => console.log(2), 0);
Promise.resolve().then(() => console.log(3));
console.log(4);` },
        followUps: [t('ممكن الـ microtasks تجوّع الـ rendering؟', 'Can microtasks starve rendering?'), t('`queueMicrotask` vs `setTimeout(fn, 0)`؟', '`queueMicrotask` vs `setTimeout(fn, 0)`?')],
        mistakes: [t('فاكر إن `setTimeout(fn, 0)` بيتنفذ فورًا', 'Thinking `setTimeout(fn, 0)` runs immediately')],
      },
      {
        q: t('`this` بيتحدد إزاي؟', 'How is `this` determined?'),
        a: t('في الـ regular functions بيتحدد وقت الـ call مش وقت التعريف: `new` ← object جديد؛ `call/apply/bind` ← اللي اتبعت؛ `obj.method()` ← `obj`؛ call عادي ← `undefined` في strict mode (أو `globalThis`). الـ arrow functions مالهاش `this`، بتاخده من الـ scope المحيط وقت التعريف. عشان كده `setTimeout(obj.method)` بيفقد الـ `this`.', 'For regular functions it is decided at call time, not definition: `new` → a new object; `call/apply/bind` → the given value; `obj.method()` → `obj`; plain call → `undefined` in strict mode (or `globalThis`). Arrow functions have no own `this`; they take it lexically from the enclosing scope. That is why `setTimeout(obj.method)` loses `this`.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'javascript', code: `const user = {
  name: 'Mona',
  hi() { return this.name; },
  hiArrow: () => this?.name,
};
const f = user.hi;
console.log(user.hi(), f?.call({ name: 'Ali' }), user.hiArrow());
// Mona Ali undefined` },
      },
      {
        q: t('`==` مقابل `===`، وإيه نتيجة `[] == false` و `NaN === NaN`؟', '`==` vs `===`, and what are `[] == false` and `NaN === NaN`?'),
        a: t('`===` من غير type coercion؛ `==` بيعمل coercion بقواعد معقدة. `[] == false` → `true` (الاتنين بيتحولوا لـ 0). `NaN === NaN` → `false`؛ استخدم `Number.isNaN` أو `Object.is`. الاستثناء المقبول لـ `==`: `x == null` بيشيك `null` و `undefined` مع بعض.', '`===` has no type coercion; `==` coerces with complex rules. `[] == false` → `true` (both become 0). `NaN === NaN` → `false`; use `Number.isNaN` or `Object.is`. The accepted `==` exception: `x == null` checks both `null` and `undefined`.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('اشرح الـ prototype chain، وعلاقة `class` بيها.', 'Explain the prototype chain and how `class` relates to it.'),
        a: t('كل object ليه prototype داخلي (اللي بيرجعه `Object.getPrototypeOf`). لما تدور على property ومش موجودة، الـ engine بيطلع في الـ chain لحد `null`. `class` مجرد syntax فوق الـ constructor functions والـ prototypes: الـ methods بتتحط على `Class.prototype` ومشتركة بين كل الـ instances، و `extends` بيربط `Child.prototype` بـ `Parent.prototype`. الفرق: الـ class في strict mode ولازم `new`.', 'Every object has an internal prototype link (returned by `Object.getPrototypeOf`). When a property is missing, the engine walks the chain until `null`. `class` is syntax over constructor functions and prototypes: methods live on `Class.prototype` and are shared by all instances, and `extends` links `Child.prototype` to `Parent.prototype`. Differences: classes are strict mode and require `new`.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'javascript', code: `class Animal { speak() { return 'sound'; } }
class Dog extends Animal {}
const d = new Dog();
console.log(Object.getPrototypeOf(Object.getPrototypeOf(d)) === Animal.prototype); // true` },
      },
      {
        q: t('اكتب `debounce`.', 'Implement `debounce`.'),
        a: t('الـ debounce بيأجل التنفيذ لحد ما الأحداث تقف لمدة `wait`. كل call بيلغي الـ timer القديم ويبدأ جديد. بنحافظ على `this` والـ arguments. مناسب للـ search input والـ resize.', 'Debounce delays execution until events stop for `wait` ms. Each call clears the old timer and starts a new one, preserving `this` and arguments. Good for search inputs and resize.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `function debounce<A extends unknown[]>(fn: (...args: A) => void, wait: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return function (this: unknown, ...args: A) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}` },
        followUps: [t('ضيف `leading` option و `cancel()`', 'Add a `leading` option and `cancel()`'), t('الفرق بينه وبين throttle؟', 'How does it differ from throttle?')],
        mistakes: [t('نسيان `clearTimeout` فيبقى delay مش debounce', 'Forgetting `clearTimeout`, producing a delay rather than a debounce')],
      },
      {
        q: t('`Promise.all` مقابل `allSettled` مقابل `race` مقابل `any`؟', '`Promise.all` vs `allSettled` vs `race` vs `any`?'),
        a: t('`all`: يستنى الكل، ويفشل أول ما واحد يفشل (fail-fast) — لما كل النتايج لازمة. `allSettled`: يستنى الكل ويرجع status لكل واحد — للـ dashboards اللي كل widget مستقل. `race`: أول واحد يخلص نجاح أو فشل — للـ timeouts. `any`: أول نجاح، ويفشل بـ `AggregateError` لو الكل فشل — لـ mirrors. خلي بالك: `all` مابيلغيش الباقي؛ استخدم `AbortController`.', '`all`: waits for all, rejects on the first failure (fail-fast) — when every result is required. `allSettled`: waits for all and returns each status — for dashboards with independent widgets. `race`: first to settle, success or failure — for timeouts. `any`: first success, rejecting with `AggregateError` if all fail — for mirrors. Note: `all` does not cancel the rest; use `AbortController`.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'javascript', code: `const withTimeout = (p, ms) =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);` },
      },
      {
        q: t('صفحة الـ SPA بتتقل مع الوقت والـ memory بتزيد. إيه الأسباب المحتملة وهتدور إزاي؟', 'An SPA gets slower over time and memory keeps growing. Likely causes and how to investigate?'),
        a: t('أسباب شائعة: event listeners على `window` مااتشالتش لما الـ component اتشال، `setInterval` شغال، subscriptions مفتوحة، caches/Maps بتكبر من غير حد، و detached DOM nodes ماسكها closure. التحقيق: Chrome DevTools ← Memory ← خد heap snapshot، اعمل الأكشن كذا مرة، خد snapshot تاني وقارن (Comparison)، ودوّر على "Detached" وعلى الـ retainers. الحل: cleanup في الـ unmount، `AbortController` للـ listeners، `WeakMap` للـ metadata، و LRU للـ caches.', 'Common causes: `window` listeners not removed on unmount, running `setInterval`s, open subscriptions, unbounded caches/Maps, and detached DOM nodes held by closures. Investigate: Chrome DevTools → Memory → take a heap snapshot, repeat the action several times, take another and compare, looking for "Detached" nodes and their retainers. Fix: cleanup on unmount, `AbortController` for listeners, `WeakMap` for metadata, and LRU caches.'),
        level: 'advanced',
        kind: 'debugging',
        code: { lang: 'javascript', code: `const ac = new AbortController();
window.addEventListener('resize', onResize, { signal: ac.signal });
// on unmount:
ac.abort(); // removes every listener registered with this signal` },
      },
      {
        q: t('اكتب `deepClone` وإيه حدوده؟ وإيه رأيك في `structuredClone`؟', 'Write `deepClone`. What are its limits, and what about `structuredClone`?'),
        a: t('`JSON.parse(JSON.stringify(x))` بيبوظ الـ Dates والـ Maps و `undefined` والـ cycles. الـ `structuredClone` الحديث بيدعم Date/Map/Set/cycles بس مش functions ولا الـ prototypes (الـ class instances بترجع plain objects). لو هتكتبه بإيدك: recursion مع `WeakMap` للـ cycles.', '`JSON.parse(JSON.stringify(x))` breaks Dates, Maps, `undefined` and cycles. Modern `structuredClone` handles Date/Map/Set/cycles but not functions or prototypes (class instances become plain objects). Hand-written: recursion with a `WeakMap` for cycles.'),
        level: 'advanced',
        kind: 'coding',
        code: { lang: 'typescript', code: `function deepClone<T>(v: T, seen = new WeakMap<object, unknown>()): T {
  if (v === null || typeof v !== 'object') return v;
  if (seen.has(v)) return seen.get(v) as T;
  if (v instanceof Date) return new Date(v) as T;
  if (v instanceof Map) {
    const m = new Map(); seen.set(v, m);
    v.forEach((val, k) => m.set(deepClone(k, seen), deepClone(val, seen)));
    return m as T;
  }
  const out: any = Array.isArray(v) ? [] : Object.create(Object.getPrototypeOf(v));
  seen.set(v, out);
  for (const k of Reflect.ownKeys(v)) out[k] = deepClone((v as any)[k], seen);
  return out;
}` },
        mistakes: [t('نسيان الـ cycles فيحصل stack overflow', 'Ignoring cycles, causing a stack overflow')],
      },
    ],
    related: ['js-basics', 'js-advanced', 'browser', 'challenges', 'interview-prep-typescript'],
    realWorld: [
      t('أغلب bugs الـ production في الـ JS بترجع لـ this مفقود، race conditions في الـ async، أو memory leaks من listeners.', 'Most JS production bugs trace back to lost `this`, async race conditions, or listener memory leaks.'),
    ],
  },
];
export default lessons;
