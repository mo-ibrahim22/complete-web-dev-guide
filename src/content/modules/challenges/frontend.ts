import { t, p, code, table, tip, warn, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'challenges-frontend',
    title: t('تحديات Frontend عملية', 'Practical Frontend Challenges'),
    summary: t(
      'أشهر أسئلة الـ "implement it yourself" في إنترفيوهات الـ frontend: debounce، throttle، deep clone، Promise.all polyfill، event emitter، curry، flatten و LRU cache — بالـ edge cases اللي بيدوّر عليها الـ interviewer.',
      'The most common "implement it yourself" frontend interview questions: debounce, throttle, deep clone, a Promise.all polyfill, event emitter, curry, flatten and an LRU cache — with the edge cases interviewers look for.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    prerequisites: ['challenges-hash-maps', 'challenges-recursion-backtracking'],
    objectives: [
      t('تكتب debounce و throttle وتحافظ على `this` والـ arguments', 'Write debounce and throttle that preserve `this` and arguments'),
      t('تكتب `Promise.all` من الصفر بترتيب صح ورفض سريع', 'Write `Promise.all` from scratch with correct ordering and fast rejection'),
      t('تعمل deep clone بيتعامل مع cycles و Date و Map', 'Build a deep clone that handles cycles, Date and Map'),
      t('تعمل LRU cache بـ O(1) باستخدام `Map`', 'Build an O(1) LRU cache using `Map`'),
    ],
    sections: [
      sec('debounce-throttle', t('Debounce و Throttle', 'Debounce and throttle'), [
        p(
          "الـ **debounce**: استنى لحد ما المستخدم يبطّل كتابة X ms وبعدين نفّذ مرة واحدة (search box). الـ **throttle**: نفّذ مرة بالكتير كل X ms مهما الـ events كترت (scroll، resize). الاتنين closures فوق `setTimeout` — راجع [[browser-timers]] و [[browser-debounce-throttle]].",
          '**Debounce**: wait until the user stops for X ms, then run once (search box). **Throttle**: run at most once every X ms no matter how many events fire (scroll, resize). Both are closures over `setTimeout` — see [[browser-timers]] and [[browser-debounce-throttle]].',
        ),
        code('javascript', `
          function debounce(fn, wait) {
            let timer;
            function debounced(...args) {
              clearTimeout(timer);
              timer = setTimeout(() => fn.apply(this, args), wait);
            }
            debounced.cancel = () => clearTimeout(timer);
            return debounced;
          }

          function throttle(fn, wait) {
            let last = 0, timer = null, lastArgs, lastThis;
            return function (...args) {
              const now = Date.now();
              lastArgs = args; lastThis = this;
              const remaining = wait - (now - last);
              if (remaining <= 0) {
                clearTimeout(timer); timer = null;
                last = now;
                fn.apply(this, args);                     // leading call
              } else if (!timer) {
                timer = setTimeout(() => {                // trailing call with latest args
                  last = Date.now(); timer = null;
                  fn.apply(lastThis, lastArgs);
                }, remaining);
              }
            };
          }
        `, {
          notes: [
            ['3', 'regular function (مش arrow) عشان ناخد الـ `this` بتاع اللي نادى.', 'A regular function (not an arrow) so we capture the caller\'s `this`.'],
            ['5', 'الـ arrow جوه `setTimeout` بيورث الـ `this` ده.', 'The arrow inside `setTimeout` inherits that `this`.'],
            ['22-25', 'الـ trailing call بيضمن إن آخر قيمة (مثلًا آخر scroll position) ماتضيعش.', 'The trailing call guarantees the final value (e.g. last scroll position) is not lost.'],
          ],
        }),
        mistake(
          'كتابة `setTimeout(fn, wait)` مباشرة: الـ arguments والـ `this` بيضيعوا، و `this.value` جوه الـ handler بيبقى `undefined`.',
          'Writing `setTimeout(fn, wait)` directly: arguments and `this` are lost, and `this.value` inside the handler becomes `undefined`.',
        ),
      ]),
      sec('promise-all', t('Polyfill لـ `Promise.all`', 'A `Promise.all` polyfill'), [
        p(
          "الـ requirements اللي بيختبرها الـ interviewer: (1) النتائج **بنفس ترتيب** الـ input مش ترتيب الخلصان، (2) أول rejection يرفض الكل فورًا، (3) الـ input ممكن يكون فيه قيم مش promises، (4) array فاضي ⇒ resolve فورًا بـ `[]`.",
          'The requirements interviewers test: (1) results in **input order**, not completion order, (2) the first rejection rejects immediately, (3) inputs may contain non-promise values, (4) an empty array resolves immediately with `[]`.',
        ),
        code('javascript', `
          function promiseAll(iterable) {
            return new Promise((resolve, reject) => {
              const items = [...iterable];
              const results = new Array(items.length);
              let remaining = items.length;
              if (remaining === 0) return resolve([]);
              items.forEach((item, i) => {
                Promise.resolve(item).then(value => {
                  results[i] = value;                     // index, not push
                  if (--remaining === 0) resolve(results);
                }, reject);
              });
            });
          }
          const wait = (ms, v) => new Promise(r => setTimeout(() => r(v), ms));
          promiseAll([wait(30, 'a'), 'b', wait(10, 'c')]).then(console.log);
        `, {
          notes: [
            ['8', '`Promise.resolve` بيلف القيم العادية والـ thenables.', '`Promise.resolve` wraps plain values and thenables.'],
            ['9', '`push` كان هيرتب حسب مين خلص الأول — غلط.', '`push` would order by completion — wrong.'],
            ['11', 'استدعاء `reject` أكتر من مرة مش مشكلة: الـ promise بيتـ settle مرة واحدة بس.', 'Calling `reject` more than once is harmless: a promise settles only once.'],
          ],
          output: "['a', 'b', 'c']",
        }),
        tip(
          'نفس الهيكل بيحل `allSettled` (ماترفضش، خزّن `{status, value/reason}`) و `any` (اعكس المنطق: أول fulfill يكسب، وكلهم rejected ⇒ `AggregateError`). شوف [[browser-promise-combinators]].',
          'The same skeleton solves `allSettled` (never reject, store `{status, value/reason}`) and `any` (invert: first fulfillment wins, all rejected => `AggregateError`). See [[browser-promise-combinators]].',
        ),
      ]),
      sec('emitter-curry', t('Event emitter و curry', 'Event emitter and curry'), [
        code('javascript', `
          class EventEmitter {
            #handlers = new Map();               // event -> Set of fns
            on(event, fn) {
              if (!this.#handlers.has(event)) this.#handlers.set(event, new Set());
              this.#handlers.get(event).add(fn);
              return () => this.off(event, fn);  // unsubscribe handle
            }
            off(event, fn) { this.#handlers.get(event)?.delete(fn); }
            once(event, fn) {
              const off = this.on(event, (...args) => { off(); fn(...args); });
              return off;
            }
            emit(event, ...args) {
              for (const fn of [...(this.#handlers.get(event) ?? [])]) fn(...args);
            }
          }
          const bus = new EventEmitter();
          bus.once('login', u => console.log('welcome', u));
          bus.emit('login', 'Mona');
          bus.emit('login', 'Ali');

          const curry = fn => function curried(...args) {
            return args.length >= fn.length
              ? fn.apply(this, args)
              : (...more) => curried.apply(this, [...args, ...more]);
          };
          const add3 = curry((a, b, c) => a + b + c);
          console.log(add3(1)(2)(3), add3(1, 2)(3), add3(1)(2, 3));
        `, {
          notes: [
            ['6', 'إرجاع function للـ unsubscribe بيسهّل الـ cleanup (زي `useEffect`).', 'Returning an unsubscribe function simplifies cleanup (like `useEffect`).'],
            ['14', 'بنعمل copy قبل الـ loop عشان handler بيعمل `off` لنفسه (زي `once`) مايبوظش الـ iteration.', 'Copy before iterating so a handler that removes itself (like `once`) does not disturb iteration.'],
            ['22', '`fn.length` = عدد الـ parameters المعلنة (من غير defaults و rest).', '`fn.length` = number of declared parameters (excluding defaults and rest).'],
          ],
          output: 'welcome Mona\n6 6 6',
        }),
      ]),
      sec('clone-lru', t('Deep clone و LRU cache', 'Deep clone and LRU cache'), [
        p(
          "في الكود الحقيقي استخدم `structuredClone()` (متاح في كل الـ browsers و Node 17+) — بيتعامل مع cycles و Date و Map و Set. بس في الإنترفيو هيطلب منك تكتبه. الـ edge cases: **circular references** (استخدم `WeakMap`)، Date، Map/Set، والـ arrays.",
          'In real code use `structuredClone()` (in all browsers and Node 17+) — it handles cycles, Date, Map and Set. In interviews you will be asked to write one. The edge cases: **circular references** (use a `WeakMap`), Date, Map/Set, and arrays.',
        ),
        code('javascript', `
          function deepClone(value, seen = new WeakMap()) {
            if (value === null || typeof value !== 'object') return value;
            if (seen.has(value)) return seen.get(value);         // cycle
            if (value instanceof Date) return new Date(value);
            if (value instanceof Map) {
              const m = new Map(); seen.set(value, m);
              value.forEach((v, k) => m.set(deepClone(k, seen), deepClone(v, seen)));
              return m;
            }
            if (value instanceof Set) {
              const s = new Set(); seen.set(value, s);
              value.forEach(v => s.add(deepClone(v, seen)));
              return s;
            }
            const out = Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value));
            seen.set(value, out);                                // BEFORE recursing
            for (const key of Reflect.ownKeys(value)) out[key] = deepClone(value[key], seen);
            return out;
          }
          const a = { d: new Date(0), list: [1, { x: 2 }] };
          a.self = a;
          const b = deepClone(a);
          console.log(b.self === b, b.list[1] !== a.list[1], b.d.getTime());
        `, {
          notes: [
            ['16', 'لازم نسجّل الـ clone قبل ما ننزل للأولاد، غير كده الـ cycle هيعمل infinite recursion.', 'Register the clone before descending, otherwise the cycle recurses forever.'],
            ['17', '`Reflect.ownKeys` بيجيب الـ Symbol keys كمان.', '`Reflect.ownKeys` includes Symbol keys too.'],
          ],
          output: 'true true 0',
        }),
        warn(
          '`JSON.parse(JSON.stringify(x))` مش deep clone حقيقي: بيحوّل Date لـ string، بيشيل `undefined` والـ functions، بيحوّل Map لـ `{}`، وبيرمي error مع الـ cycles.',
          '`JSON.parse(JSON.stringify(x))` is not a real deep clone: it turns Dates into strings, drops `undefined` and functions, turns Maps into `{}`, and throws on cycles.',
        ),
        p(
          "الـ **LRU cache** (Least Recently Used): cache بحجم ثابت، لما يتملي بيشيل أقدم عنصر **اتستخدم**. الـ trick في JS إن `Map` بيحافظ على ترتيب الإدخال، فـ delete + set بينقل المفتاح للآخر، و `keys().next()` بيجيب الأقدم — كله O(1).",
          'An **LRU cache** (Least Recently Used) has a fixed capacity and, when full, evicts the least recently **used** entry. The JS trick: `Map` preserves insertion order, so delete + set moves a key to the end, and `keys().next()` yields the oldest — all O(1).',
        ),
        code('javascript', `
          class LRUCache {
            #map = new Map();
            constructor(capacity) { this.capacity = capacity; }
            get(key) {
              if (!this.#map.has(key)) return -1;
              const v = this.#map.get(key);
              this.#map.delete(key); this.#map.set(key, v);   // mark as most recent
              return v;
            }
            put(key, value) {
              this.#map.delete(key);
              this.#map.set(key, value);
              if (this.#map.size > this.capacity) this.#map.delete(this.#map.keys().next().value);
            }
          }
          const c = new LRUCache(2);
          c.put('a', 1); c.put('b', 2); c.get('a'); c.put('c', 3);
          console.log(c.get('b'), c.get('a'), c.get('c'));
        `, { output: '-1 1 3' }),
        table(
          [t('التحدي', 'Challenge'), t('المفهوم اللي بيختبره', 'Concept tested'), t('أهم edge case', 'Key edge case')],
          ['debounce / throttle', 'closures, timers, `this`', t('trailing call، cancel', 'Trailing call, cancel')],
          ['Promise.all', t('promises، الترتيب', 'Promises, ordering'), t('array فاضي، قيم مش promises', 'Empty array, non-promise values')],
          ['EventEmitter', t('Map/Set، design', 'Map/Set, design'), t('off جوه emit', 'off during emit')],
          ['curry', '`fn.length`, closures', t('كذا argument مرة واحدة', 'Multiple args at once')],
          ['flatten', 'recursion', t('depth، holes', 'Depth, holes')],
          ['deepClone', t('recursion، WeakMap', 'Recursion, WeakMap'), t('cycles', 'Cycles')],
          ['LRU cache', t('Map ordering، O(1)', 'Map ordering, O(1)'), t('put لمفتاح موجود', 'put of an existing key')],
        ),
        best(
          'ابدأ بسؤال الـ interviewer عن الـ requirements (leading/trailing؟ cancel؟ cycles؟) قبل ما تكتب — ده جزء من التقييم.',
          'Start by asking the interviewer about requirements (leading/trailing? cancel? cycles?) before coding — it is part of the evaluation.',
        ),
      ]),
      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          html: `<input id="q" placeholder="type fast..." style="padding:8px;width:240px">
<p>raw events: <b id="raw">0</b> | debounced calls: <b id="deb">0</b></p>`,
          js: `function debounce(fn, wait) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}
let raw = 0, deb = 0;
const search = debounce(function () {
  deb++;
  document.getElementById('deb').textContent = deb;
  console.log('search for:', this.value);
}, 400);
document.getElementById('q').addEventListener('input', function (e) {
  document.getElementById('raw').textContent = ++raw;
  search.call(this, e);
});`,
        }),
      ]),
    ],
    quiz: [
      {
        q: t('في `promiseAll`، ليه بنستخدم `results[i] = value` مش `results.push(value)`؟', 'In `promiseAll`, why `results[i] = value` rather than `results.push(value)`?'),
        options: [t('أسرع', 'Faster'), t('عشان النتائج تفضل بترتيب الـ input', 'To keep results in input order'), t('عشان الـ reject', 'Because of reject'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('الـ promises بتخلص بترتيب عشوائي؛ الـ index بيثبت المكان.', 'Promises settle in arbitrary order; the index pins the position.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنسب أداة لـ infinite scroll بيحسب المسافة من آخر الصفحة؟', 'Best tool for infinite scroll that checks distance to the page bottom?'),
        options: ['debounce', 'throttle', 'setInterval', 'Promise.all'],
        answer: 1,
        explanation: t('محتاج check دوري أثناء الـ scroll، مش بعد ما يقف. (والأحسن كمان `IntersectionObserver`.)', 'You need periodic checks during scrolling, not after it stops. (Even better: `IntersectionObserver`.)'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه الـ deep clone بيستخدم `WeakMap` مش `Map`؟', 'Why does deep clone use a `WeakMap` rather than a `Map`?'),
        options: [t('أسرع في الـ lookup', 'Faster lookup'), t('مش بيمنع الـ garbage collection للـ objects بعد ما نخلص', 'It does not prevent garbage collection of the objects afterwards'), t('بيقبل primitive keys', 'It accepts primitive keys'), t('بيرتب المفاتيح', 'It orders keys')],
        answer: 1,
        explanation: t('الـ WeakMap references ضعيفة؛ وبما إن مفاتيحنا objects بس، مناسب تمامًا.', 'WeakMap references are weak; since our keys are objects only, it fits perfectly.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('`flatten` مع depth', '`flatten` with depth'),
        difficulty: 'beginner',
        requirements: [t('اكتب `flatten(arr, depth = 1)` زي `Array.prototype.flat` من غير ما تستخدمه.', 'Write `flatten(arr, depth = 1)` like `Array.prototype.flat` without using it.'), t('اكتب نسخة iterative كمان.', 'Also write an iterative version.')],
        hints: [t('النسخة الـ iterative: stack من أزواج `[value, depth]`.', 'Iterative version: a stack of `[value, depth]` pairs.')],
        expected: t('`flatten([1,[2,[3,[4]]]], 2)` ⇒ `[1,2,3,[4]]`', '`flatten([1,[2,[3,[4]]]], 2)` => `[1,2,3,[4]]`'),
        solution: { lang: 'typescript', code: `type Nested<T> = (T | Nested<T>)[];

function flatten<T>(arr: Nested<T>, depth = 1): (T | Nested<T>)[] {
  const out: (T | Nested<T>)[] = [];
  for (const x of arr) {
    if (Array.isArray(x) && depth > 0) out.push(...flatten(x, depth - 1));
    else out.push(x);
  }
  return out;
}

function flattenIter<T>(arr: Nested<T>, depth = 1): (T | Nested<T>)[] {
  const stack: [T | Nested<T>, number][] = arr.map(x => [x, depth]);
  const out: (T | Nested<T>)[] = [];
  while (stack.length) {
    const [x, d] = stack.pop()!;
    if (Array.isArray(x) && d > 0) for (let i = x.length - 1; i >= 0; i--) stack.push([x[i], d - 1]);
    else out.push(x);
  }
  return out.reverse();
}
// Both O(total elements) time; recursive uses O(depth) stack space` },
        explanation: t('في النسخة الـ iterative بنطلّع من آخر الـ stack فبنعكس في الآخر عشان الترتيب الأصلي.', 'The iterative version pops from the end, so we reverse at the end to restore the original order.'),
      },
      {
        title: t('`promiseAllSettled` و retry مع backoff', '`promiseAllSettled` and retry with backoff'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب `promiseAllSettled` من غير ما تستخدم الـ built-in.', 'Write `promiseAllSettled` without the built-in.'),
          t('اكتب `retry(fn, times, delay)` بيعيد المحاولة ويضاعف الـ delay كل مرة.', 'Write `retry(fn, times, delay)` that retries and doubles the delay each time.'),
        ],
        hints: [t('`allSettled` = `Promise.all` على promises عمرها ما بترفض.', '`allSettled` = `Promise.all` over promises that never reject.')],
        expected: t('`[Promise.resolve(1), Promise.reject("x")]` ⇒ `[{status:"fulfilled",value:1},{status:"rejected",reason:"x"}]`', '`[Promise.resolve(1), Promise.reject("x")]` => `[{status:"fulfilled",value:1},{status:"rejected",reason:"x"}]`'),
        solution: { lang: 'javascript', code: `const promiseAllSettled = items => Promise.all(
  [...items].map(p => Promise.resolve(p).then(
    value => ({ status: 'fulfilled', value }),
    reason => ({ status: 'rejected', reason }),
  )),
);

async function retry(fn, times = 3, delay = 200) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= times) throw err;
      await new Promise(r => setTimeout(r, delay * 2 ** attempt));
    }
  }
}
// allSettled: O(n); retry: at most times+1 calls` },
        explanation: t('تحويل كل rejection لـ value عادي بيخلي `Promise.all` مايفشلش أبدًا. الـ exponential backoff بيقلل الضغط على سيرفر واقع.', 'Converting each rejection into a plain value means `Promise.all` never fails. Exponential backoff reduces pressure on a struggling server.'),
      },
      {
        title: t('`memoize` مع cache key مخصص', '`memoize` with a custom cache key'),
        difficulty: 'intermediate',
        requirements: [t('اكتب `memoize(fn, keyFn?)`. الـ default key هو `JSON.stringify(args)`.', 'Write `memoize(fn, keyFn?)`. The default key is `JSON.stringify(args)`.'), t('لو `fn` بترجع promise وبترفض، ماتخزنش الـ rejection.', 'If `fn` returns a promise that rejects, do not cache the rejection.')],
        hints: [t('خزّن الـ promise نفسه عشان الـ calls المتزامنة تشارك نفس الطلب، وامسحه في الـ catch.', 'Cache the promise itself so concurrent calls share one request, and delete it on catch.')],
        expected: t('ندائين متزامنين لـ `getUser(1)` ⇒ request واحد.', 'Two concurrent calls to `getUser(1)` => one request.'),
        solution: { lang: 'javascript', code: `function memoize(fn, keyFn = (...args) => JSON.stringify(args)) {
  const cache = new Map();
  return function (...args) {
    const key = keyFn(...args);
    if (cache.has(key)) return cache.get(key);
    const result = fn.apply(this, args);
    cache.set(key, result);
    if (result instanceof Promise) result.catch(() => cache.delete(key));
    return result;
  };
}
// O(1) lookup per call after the key is built; memory grows with distinct keys` },
        explanation: t('تخزين الـ promise (مش القيمة) بيعمل request deduplication مجانًا. الـ cache هنا مالوش حد — في production ادمجه مع LRU.', 'Caching the promise (not the value) gives request deduplication for free. This cache is unbounded — in production combine it with an LRU.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين debounce و throttle بمثال من شغلك.', 'Explain debounce vs throttle with an example from your work.'),
        a: t('Debounce للـ autocomplete: مش عايز request مع كل حرف، عايز واحد بعد ما يقف 300ms. Throttle للـ scroll-based analytics أو تحديث position: عايز updates منتظمة أثناء الحركة. الـ debounce ممكن مايتنفذش خالص لو الـ events مابتقفش؛ الـ throttle بيضمن تنفيذ دوري.', 'Debounce for autocomplete: not a request per keystroke, one after a 300ms pause. Throttle for scroll analytics or position updates: steady updates during motion. Debounce may never fire if events never pause; throttle guarantees periodic execution.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('الـ LRU cache بتاعك لازم يشتغل في لغة مافيهاش ordered map. هتعمله إزاي؟', 'Your LRU cache must work in a language without an ordered map. How?'),
        a: t('Hash map من key لـ node في **doubly linked list**. الـ list رأسها الأحدث وديلها الأقدم. get: انقل الـ node للرأس O(1). put: ضيف في الرأس، ولو عدّى الحجم اشيل الديل O(1). الـ `Map` في JS بيعمل نفس ده داخليًا.', 'A hash map from key to a node in a **doubly linked list**. Head = most recent, tail = oldest. get: move the node to the head in O(1). put: insert at head, and if over capacity remove the tail in O(1). JS `Map` effectively does this internally.'),
        level: 'mid',
        kind: 'coding',
      },
      {
        q: t('`structuredClone` مابيعملش clone لإيه؟', 'What can `structuredClone` not clone?'),
        a: t('الـ functions، الـ DOM nodes، والـ class prototypes (الـ class instance بيرجع plain object)، والـ getters/setters (بتتحول لقيم). بيرمي `DataCloneError` مع الـ functions.', 'Functions, DOM nodes, class prototypes (a class instance comes back as a plain object), and getters/setters (flattened to values). It throws `DataCloneError` for functions.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['challenges-hash-maps', 'challenges-recursion-backtracking', 'challenges-debugging', 'browser-debounce-throttle', 'browser-promise-combinators', 'browser-timers'],
    realWorld: [
      t('lodash `debounce`/`throttle` و TanStack Query (request dedup) هما نسخ production من التحديات دي.', 'lodash `debounce`/`throttle` and TanStack Query (request dedup) are production versions of these challenges.'),
      t('الـ LRU بيستخدم في image caches، و `lru-cache` من أكتر الـ npm packages تحميلًا.', 'LRU is used in image caches, and `lru-cache` is among the most downloaded npm packages.'),
    ],
  },
];
export default lessons;
