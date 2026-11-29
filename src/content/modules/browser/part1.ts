import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const GROUP = t('البرمجة غير المتزامنة', 'Asynchronous JavaScript');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. async-intro
  {
    id: 'browser-async-intro',
    title: t('مقدمة في الـ Async: الـ Sync والـ Callbacks', 'Intro to Async: Sync, Blocking & Callbacks'),
    summary: t(
      'ليه JavaScript الـ single-threaded محتاجة كود async، وإزاي الـ callbacks حلّت المشكلة وإيه المشاكل اللي جابتها (callback hell و inversion of control).',
      'Why single-threaded JavaScript needs asynchronous code, how callbacks solved it, and the problems they introduced (callback hell and inversion of control).',
    ),
    difficulty: 'beginner',
    minutes: 18,
    group: GROUP,
    prerequisites: ['js-basics-functions', 'js-advanced-execution-context'],
    objectives: [
      t('تفرّق بين الكود الـ synchronous والـ asynchronous وتعرف إمتى الكود بيعمل blocking', 'Distinguish synchronous from asynchronous code and recognize when code blocks'),
      t('تفهم يعني إيه JavaScript single-threaded وإزاي الـ runtime بيوفر Web APIs بتشتغل في الخلفية', 'Understand what "single-threaded" means and how the runtime provides Web APIs that work in the background'),
      t('تكتب callbacks وتعرف الفرق بين sync callback و async callback', 'Write callbacks and tell sync callbacks from async callbacks'),
      t('تستخدم الـ error-first callback convention صح', 'Use the error-first callback convention correctly'),
      t('تشرح callback hell و inversion of control وليه الـ Promises اتعملت', 'Explain callback hell and inversion of control, and why Promises were introduced'),
    ],
    sections: [
      sec('sync-vs-async', t('يعني إيه Sync ويعني إيه Async؟', 'What do sync and async mean?'), [
        p(
          "بص، الكود الـ **synchronous** بيتنفذ سطر ورا سطر، وكل سطر لازم يخلص قبل اللي بعده ما يبدأ. تخيل إنك واقف عند الكاشير في محل فول، والكاشير مش هياخد أوردر اللي وراك غير لما الفول بتاعك يتعمل ويتسلملك. ده **blocking**: الطابور كله واقف عشان طلب واحد.",
          "**Synchronous** code runs line by line, and each line must finish before the next one starts. Picture a cashier who refuses to take the next customer's order until yours has been cooked and handed over. That is **blocking**: the whole queue waits on a single request.",
        ),
        p(
          "الكود الـ **asynchronous** زي مطعم الوجبات السريعة: الكاشير ياخد الأوردر، يديك رقم، ويقول \"التالي\". الأكل بيتعمل في المطبخ (في الخلفية)، ولما يجهز بينادوا رقمك. إنت ما وقفتش الطابور، والكاشير فضل شغال. في JavaScript الـ \"رقم\" ده هو الـ **callback** (أو بعدين الـ Promise) اللي هيتنفذ لما النتيجة توصل.",
          "**Asynchronous** code is like a fast-food counter: the cashier takes your order, hands you a number, and calls \"next\". The food is prepared in the kitchen (in the background), and your number is called when it is ready. You did not block the queue, and the cashier kept working. In JavaScript that \"number\" is the **callback** (and later the Promise) that runs when the result arrives.",
        ),
        code('javascript', `
          console.log('1: order taken');
          setTimeout(() => {
            console.log('3: food ready');
          }, 1000);
          console.log('2: next customer');
        `, {
          title: t('أول كود async', 'First async code'),
          notes: [
            [2, 'الـ `setTimeout` مش بيوقف الكود. بيسجل الـ callback عند الـ browser (Web API) ويرجع فورًا.', '`setTimeout` does not pause execution. It registers the callback with the browser (a Web API) and returns immediately.'],
            [5, 'السطر ده بيتنفذ قبل الـ callback، لأن الـ callback مستني الـ timer يخلص **و** الـ call stack يفضى.', 'This line runs before the callback, because the callback waits for the timer to expire **and** for the call stack to be empty.'],
          ],
          output: `
            1: order taken
            2: next customer
            3: food ready
          `,
        }),
        info(
          "مش كل حاجة فيها callback تبقى async. `[1, 2, 3].map(x => x * 2)` فيها callback بس بيتنفذ **فورًا** وبشكل synchronous. اللي بيخلي الحاجة async هو إن الـ callback بيتأجل لحد ما حدث معين يحصل (timer، network، click).",
          "Not everything that takes a callback is asynchronous. `[1, 2, 3].map(x => x * 2)` takes a callback, but it runs **immediately and synchronously**. What makes something async is that the callback is deferred until some event happens (a timer, a network response, a click).",
        ),
      ]),

      sec('single-thread', t('JavaScript الـ Single Thread وليه الـ Blocking مشكلة', 'Single-threaded JavaScript and why blocking hurts'), [
        p(
          "الـ JavaScript engine (زي V8) عنده **call stack واحد**، يعني بينفذ حاجة واحدة بس في نفس اللحظة. في الـ browser، نفس الـ thread ده (الـ main thread) هو كمان اللي بيعمل rendering للصفحة وبيستقبل الـ clicks. فلو كودك فضل شغال 3 ثواني في loop تقيل، الصفحة هتتجمد: مفيش scroll، الزراير مش بترد، والـ animations واقفة.",
          "The JavaScript engine (e.g. V8) has a **single call stack**, so it executes exactly one thing at a time. In the browser, that same thread (the main thread) also renders the page and handles user input. If your code spins in a heavy loop for 3 seconds, the page freezes: no scrolling, buttons do not respond, animations stop.",
        ),
        p(
          "طب إزاي بنعمل network requests و timers من غير ما نوقف كل حاجة؟ الإجابة إن الـ **runtime** (الـ browser أو Node) بيدينا **Web APIs** زي `setTimeout` و `fetch` و DOM events. الحاجات دي بتشتغل **برّه** الـ JavaScript thread (الـ browser نفسه مكتوب بـ C++ وعنده threads تانية). لما الشغل يخلص، الـ callback بيتحط في **queue**، والـ **event loop** بيدخله الـ call stack لما يفضى. هنشرح التفاصيل في [[browser-event-loop]].",
          "So how do we make network requests and set timers without freezing everything? The **runtime** (browser or Node) provides **Web APIs** such as `setTimeout`, `fetch`, and DOM events. These run **outside** the JavaScript thread (the browser itself is written in C++ and has other threads). When the work completes, the callback is placed in a **queue**, and the **event loop** pushes it onto the call stack once the stack is empty. The details are in [[browser-event-loop]].",
        ),
        diagram(t(`
          flowchart LR
            JS["الـ Call Stack: thread واحد"] -->|"setTimeout / fetch / addEventListener"| API["الـ Web APIs: شغالة في الخلفية"]
            API -->|"لما الشغل يخلص"| Q["الـ Task Queue"]
            Q -->|"الـ event loop: لما الـ stack يفضى"| JS
        `, `
          flowchart LR
            JS["Call Stack: one thread"] -->|"setTimeout / fetch / addEventListener"| API["Web APIs: run in background"]
            API -->|"when work completes"| Q["Task Queue"]
            Q -->|"event loop: when stack is empty"| JS
        `), t('الـ JS بيسلّم الشغل الطويل للـ runtime ويكمل، والنتيجة بترجع عن طريق queue.', 'JS hands long-running work to the runtime and moves on; the result comes back through a queue.')),
        code('javascript', `
          function blockFor(ms) {
            const end = Date.now() + ms;
            while (Date.now() < end) {
              // busy-wait: the thread is 100% occupied
            }
          }

          setTimeout(() => console.log('timer fired'), 0);
          console.log('before block');
          blockFor(2000);
          console.log('after block');
        `, {
          title: t('الـ blocking بيأخر حتى الـ timer اللي مدته 0', 'Blocking delays even a 0 ms timer'),
          notes: [
            [3, 'الـ `while` ده بيحجز الـ thread بالكامل. مفيش أي callback ولا rendering يقدر يحصل.', 'This `while` loop monopolizes the thread. No callback and no rendering can happen.'],
            [8, 'الـ timer مدته 0ms، لكن الـ callback مش هيتنفذ غير بعد ما الـ stack يفضى، يعني بعد ثانيتين.', 'The timer is 0 ms, yet its callback cannot run until the stack is empty, i.e. after two seconds.'],
          ],
          output: `
            before block
            after block
            timer fired
          `,
        }),
        playground({
          title: t('جرب: زرار بيجمد الصفحة وزرار لأ', 'Try it: one button freezes the page, one does not'),
          html: `
            <button id="block">Block 3s (sync)</button>
            <button id="async">Wait 3s (async)</button>
            <p>Counter: <span id="n">0</span></p>
          `,
          js: `
            let n = 0;
            setInterval(() => { document.getElementById('n').textContent = ++n; }, 100);

            document.getElementById('block').onclick = () => {
              console.log('blocking...');
              const end = Date.now() + 3000;
              while (Date.now() < end) {}
              console.log('done blocking (the counter froze)');
            };

            document.getElementById('async').onclick = () => {
              console.log('waiting without blocking...');
              setTimeout(() => console.log('done waiting (the counter kept going)'), 3000);
            };
          `,
        }),
        mistake(
          "غلطة شائعة: إنك تفتكر إن `setTimeout(fn, 0)` معناه \"نفذ دلوقتي\". هو معناه \"نفذ في أقرب فرصة **بعد** ما الكود الحالي يخلص والـ stack يفضى\" وبحد أدنى للتأخير. ولو الـ thread مشغول، التأخير هيبقى أطول بكتير من اللي كتبته.",
          "A common mistake is believing `setTimeout(fn, 0)` means \"run now\". It means \"run at the earliest opportunity **after** the current code finishes and the stack is empty\", subject to a minimum delay. If the thread is busy, the actual delay can be much longer than requested.",
        ),
      ]),

      sec('callbacks', t('الـ Callbacks: أول حل للـ Async', 'Callbacks: the first async solution'), [
        p(
          "الـ **callback** ببساطة function بتديها لـ function تانية عشان تناديها بعدين. ده ممكن لأن الـ functions في JavaScript **first-class values** (زي ما شفنا في [[js-basics-functions]]): تقدر تبعتها كـ argument زي أي قيمة.",
          "A **callback** is simply a function you pass to another function so it can call it later. This works because functions in JavaScript are **first-class values** (as covered in [[js-basics-functions]]): you can pass them as arguments like any other value.",
        ),
        code('javascript', `
          function orderFood(item, onReady) {
            console.log('Order received: ' + item);
            setTimeout(() => {
              onReady(item + ' is ready');
            }, 500);
          }

          orderFood('koshary', (message) => {
            console.log(message);
          });
          console.log('Cashier serves the next customer');
        `, {
          title: t('callback async بسيط (محاكاة طلب أكل)', 'A simple async callback (simulated food order)'),
          notes: [
            [1, 'الـ `onReady` هو الـ callback: الـ function اللي هتتنادى لما الأكل يجهز.', '`onReady` is the callback: the function to be called when the food is ready.'],
            [3, 'الـ `setTimeout` بيحاكي شغل بياخد وقت (زي network request).', '`setTimeout` simulates work that takes time (like a network request).'],
            [8, 'بنبعت arrow function كـ callback. الـ closure بتاعها هيفضل عايش لحد ما تتنادى.', 'We pass an arrow function as the callback. Its closure stays alive until it is called.'],
          ],
          output: `
            Order received: koshary
            Cashier serves the next customer
            koshary is ready
          `,
        }),
        table(
          [t('النوع', 'Kind'), t('أمثلة', 'Examples'), t('إمتى بيتنفذ', 'When it runs')],
          [t('Sync callback', 'Sync callback'), '`map`, `filter`, `forEach`, `sort`', t('فورًا، جوه نفس الـ call', 'Immediately, inside the same call')],
          [t('Async callback', 'Async callback'), '`setTimeout`, `addEventListener`, `fs.readFile`', t('بعدين، لما حدث يحصل والـ stack يفضى', 'Later, when an event occurs and the stack is empty')],
        ),
        warn(
          "أخطر حاجة إن function تبقى **ساعات sync وساعات async** (مثلًا بترجع من cache فورًا، ومن الشبكة بعدين). ده بيتسمى \"releasing Zalgo\" وبيعمل bugs صعبة جدًا لأن ترتيب الكود بيتغير حسب الحالة. القاعدة: لو الـ API async، خليه async **دايمًا**.",
          "The most dangerous pattern is a function that is **sometimes sync and sometimes async** (e.g. returns from a cache immediately, from the network later). This is known as \"releasing Zalgo\" and causes nasty bugs because execution order changes depending on state. Rule: if an API is async, make it async **always**.",
        ),
      ]),

      sec('error-first', t('الـ Error-first Callbacks', 'Error-first callbacks'), [
        p(
          "طب لو العملية فشلت؟ مينفعش نعمل `throw` من جوه callback async، لأن الـ function اللي نادت خلصت من زمان ومفيش `try/catch` حواليها. عشان كده Node.js عمل convention اسمه **error-first callback**: أول argument دايمًا الـ error (أو `null` لو مفيش)، والتاني النتيجة.",
          "What if the operation fails? You cannot meaningfully `throw` from an async callback, because the calling function returned long ago and there is no `try/catch` around it anymore. Node.js therefore established the **error-first callback** convention: the first argument is always the error (or `null`), the second is the result.",
        ),
        code('javascript', `
          function getUser(id, callback) {
            setTimeout(() => {
              if (id <= 0) {
                callback(new Error('Invalid id: ' + id));
                return;
              }
              callback(null, { id, name: 'Mona' });
            }, 300);
          }

          getUser(7, (err, user) => {
            if (err) {
              console.error('Failed:', err.message);
              return;
            }
            console.log('Got user:', user.name);
          });

          getUser(-1, (err, user) => {
            if (err) return console.error('Failed:', err.message);
            console.log('Got user:', user.name);
          });
        `, {
          title: t('الـ convention بتاع Node', 'The Node convention'),
          notes: [
            [4, 'في حالة الفشل بنبعت الـ Error كأول argument.', 'On failure, pass the Error as the first argument.'],
            [5, 'الـ `return` مهم جدًا: من غيره هننادي الـ callback مرتين!', 'The `return` is critical: without it the callback would be called twice!'],
            [7, 'في حالة النجاح أول argument بيبقى `null`.', 'On success, the first argument is `null`.'],
            [12, 'لازم تشيك على الـ `err` الأول في **كل** callback.', 'You must check `err` first in **every** callback.'],
          ],
          output: `
            Got user: Mona
            Failed: Invalid id: -1
          `,
        }),
        code('javascript', `
          try {
            setTimeout(() => {
              throw new Error('boom');
            }, 0);
          } catch (e) {
            console.log('caught?', e.message); // never runs
          }
          console.log('try block finished');
        `, {
          title: t('ليه الـ try/catch مش بيمسك error جوه callback async', 'Why try/catch cannot catch errors inside an async callback'),
          notes: [
            [1, 'الـ `try` بيخلص فورًا لأن `setTimeout` بس سجّل الـ callback.', 'The `try` block finishes immediately because `setTimeout` only registered the callback.'],
            [3, 'الـ throw ده بيحصل بعدين في call stack جديد خالص، ومفيش catch حواليه، فبيبقى uncaught error.', 'This throw happens later on a fresh call stack with no surrounding catch, so it becomes an uncaught error.'],
          ],
          output: `
            try block finished
            Uncaught Error: boom
          `,
        }),
      ]),

      sec('callback-hell', t('الـ Callback Hell (هرم الهلاك)', 'Callback hell (the pyramid of doom)'), [
        p(
          "المشكلة بتظهر لما عندك خطوات async **ورا بعض**، كل خطوة محتاجة نتيجة اللي قبلها: هات الـ user، بعدين الـ orders بتاعته، بعدين تفاصيل أول order، بعدين حالة الشحن. كل خطوة بتدخل جوه callback الخطوة اللي قبلها، والكود بيزحف لليمين.",
          "The problem appears when you have **dependent** async steps, each needing the previous result: fetch the user, then their orders, then the first order's details, then its shipping status. Each step nests inside the previous callback, and the code drifts to the right.",
        ),
        code('javascript', `
          getUser(7, (err, user) => {
            if (err) return handle(err);
            getOrders(user.id, (err, orders) => {
              if (err) return handle(err);
              getOrderDetails(orders[0].id, (err, details) => {
                if (err) return handle(err);
                getShipping(details.trackingId, (err, status) => {
                  if (err) return handle(err);
                  console.log('Shipping status:', status);
                });
              });
            });
          });
        `, {
          title: t('هرم الهلاك', 'The pyramid of doom'),
          notes: [
            [2, 'نفس سطر الـ error handling بيتكرر في كل مستوى. لو نسيته مرة، الـ error هيضيع بصمت.', 'The same error-handling line repeats at every level. Forget it once and the error is silently lost.'],
            [7, 'المستوى الرابع: صعب تقرا، صعب تعمل refactor، وصعب تضيف خطوة في النص.', 'Level four: hard to read, hard to refactor, hard to insert a step in the middle.'],
          ],
        }),
        ul(
          ["**قراءة صعبة**: الـ flow مش بيتقري من فوق لتحت، بيتقري لجوه.", "**Poor readability**: the flow reads inward, not top to bottom."],
          ["**Error handling متكرر**: لازم تكتب `if (err)` في كل مستوى، ومفيش مكان واحد تمسك فيه كل الأخطاء.", "**Repeated error handling**: you need `if (err)` at every level, with no single place to catch everything."],
          ["**مفيش parallel سهل**: عشان تشغل 3 حاجات مع بعض وتستنى الكل، لازم تكتب counter بإيدك.", "**No easy parallelism**: to run three things concurrently and wait for all of them, you must hand-write a counter."],
          ["**مفيش composition**: مينفعش ترجع \"عملية async\" كقيمة وتمررها لحد تاني.", "**No composition**: you cannot return an \"async operation\" as a value and pass it around."],
        ),
        tip(
          "قبل الـ Promises كان الحل الجزئي إنك تفصل كل callback في function ليها اسم (named functions) بدل الـ nesting. ده بيحسّن القراءة بس مش بيحل مشكلة الـ error handling ولا الـ trust.",
          "Before Promises, a partial fix was to extract each callback into a named function instead of nesting. That improves readability but does not solve error handling or the trust problem.",
        ),
      ]),

      sec('inversion-of-control', t('الـ Inversion of Control: مشكلة الثقة', 'Inversion of control: the trust problem'), [
        p(
          "المشكلة الأعمق مش الشكل. لما تدي callback لـ library، إنت بتسلم **التحكم** في باقي البرنامج بتاعك لكود مش بتاعك. إنت بتثق إنها هتنادي الـ callback: **مرة واحدة بالظبط**، **مش بدري** (sync) **ولا متأخر**، **بالـ arguments الصح**، و**مش هتبلع الـ errors**. تخيل إنك بتدي رقم تليفونك لمطعم وتستنى، ومفيش أي ضمان إنهم هيتصلوا مرة واحدة بس.",
          "The deeper problem is not the shape. When you hand a callback to a library, you hand **control** of the rest of your program to code you do not own. You trust it to call your callback **exactly once**, **not too early** (synchronously) **nor too late**, **with the right arguments**, and **without swallowing errors**. It is like leaving your phone number at a restaurant with no guarantee they will call only once.",
        ),
        code('javascript', `
          // A buggy third-party payment SDK
          function chargeCard(amount, onSuccess) {
            setTimeout(() => {
              onSuccess();
              onSuccess(); // retry bug: calls the callback twice!
            }, 100);
          }

          let ordersCreated = 0;
          chargeCard(250, () => {
            ordersCreated++;
            console.log('Order created, total orders:', ordersCreated);
          });
        `, {
          title: t('callback بيتنادى مرتين = أوردر مكرر', 'A callback called twice = a duplicated order'),
          notes: [
            [5, 'الـ SDK فيها bug بتنادي الـ callback مرتين. إنت مش متحكم في ده.', 'The SDK has a bug that calls the callback twice. You have no control over that.'],
            [11, 'الكود بتاعك اتنفذ مرتين: العميل اتعمله أوردرين.', 'Your code ran twice: the customer got two orders.'],
          ],
          output: `
            Order created, total orders: 1
            Order created, total orders: 2
          `,
        }),
        code('javascript', `
          function once(fn) {
            let called = false;
            return (...args) => {
              if (called) return;
              called = true;
              fn(...args);
            };
          }

          let ordersCreated = 0;
          chargeCard(250, once(() => {
            ordersCreated++;
            console.log('Order created, total orders:', ordersCreated);
          }));
        `, {
          title: t('حماية دفاعية بـ once', 'Defensive guard with once'),
          notes: [
            [1, 'الـ `once` بيستخدم closure يفتكر هل الـ function اتنادت قبل كده (شوف [[js-advanced-closures]]).', '`once` uses a closure to remember whether the function was already called (see [[js-advanced-closures]]).'],
          ],
          output: 'Order created, total orders: 1',
        }),
        p(
          "الـ **Promise** بيقلب العلاقة: بدل ما تدي الـ library الـ callback بتاعك، الـ library بترجعلك **object** يمثل النتيجة المستقبلية، وإنت اللي بتقرر تعمل إيه بيها. والـ Promise بيضمن بالـ spec إنه يتحسم (settle) **مرة واحدة بس**، وإن الـ handlers بتتنادى **دايمًا async**، وإن الـ errors بتتنقل لحد أول `catch`. ده موضوع الدرس الجاي [[browser-promises]].",
          "A **Promise** inverts the relationship back: instead of giving your callback to the library, the library returns an **object** representing the future result, and you decide what to do with it. The spec guarantees a promise settles **exactly once**, that handlers are **always invoked asynchronously**, and that errors propagate to the nearest `catch`. That is the next lesson, [[browser-promises]].",
        ),
      ]),

      sec('comparison', t('مقارنة: Callbacks و Promises و async/await', 'Comparison: callbacks vs promises vs async/await'), [
        table(
          [t('المعيار', 'Criterion'), 'Callbacks', 'Promises', 'async/await'],
          [t('شكل الكود', 'Code shape'), t('nesting لجوه', 'Nested inward'), t('chain مسطحة `.then()`', 'Flat `.then()` chain'), t('شبه الكود الـ sync', 'Looks synchronous')],
          [t('الـ error handling', 'Error handling'), t('`if (err)` في كل مستوى', '`if (err)` at every level'), t('`.catch()` واحد في الآخر', 'One `.catch()` at the end'), t('`try/catch` عادي', 'Plain `try/catch`')],
          [t('ضمان مرة واحدة', 'Called exactly once'), t('لأ، على حسب الـ library', 'No, depends on the library'), t('أيوه، بالـ spec', 'Yes, by spec'), t('أيوه (مبني على Promises)', 'Yes (built on promises)')],
          [t('تشغيل parallel', 'Parallel execution'), t('counter يدوي', 'Manual counter'), '`Promise.all`', '`await Promise.all`'],
          [t('قيمة تقدر تمررها', 'Composable value'), t('لأ', 'No'), t('أيوه، الـ Promise object', 'Yes, the promise object'), t('أيوه', 'Yes')],
          [t('لسه بنستخدمها فين', 'Still used for'), t('events، الـ APIs القديمة، الـ streams', 'Events, legacy APIs, streams'), t('الـ library APIs، الـ combinators', 'Library APIs, combinators'), t('أغلب كود التطبيقات', 'Most application code')],
        ),
        info(
          "الـ callbacks مش \"وحشة\" في المطلق. الـ event listeners (`addEventListener`) callbacks ولسه هي الصح، لأن الـ click ممكن يحصل **أكتر من مرة**. الـ Promise مناسب للحاجات اللي بتحصل **مرة واحدة** (نتيجة request، قراءة ملف).",
          "Callbacks are not \"bad\" per se. Event listeners (`addEventListener`) are callbacks and remain the right tool, because a click can happen **many times**. A Promise fits things that happen **once** (a request's result, reading a file).",
        ),
        mistake(
          "إنك تنسى `return` بعد ما تنادي الـ callback بالـ error، فالكود يكمل وينادي الـ callback تاني بالنجاح. ده من أشهر bugs الكود القديم في Node.",
          "Forgetting to `return` after calling back with an error, so execution continues and calls the callback again with a success. This is one of the most common bugs in legacy Node code.",
        ),
        best(
          "في الكود الجديد: استخدم Promises/async-await لأي عملية بتحصل مرة واحدة، وخلي الـ callbacks للـ events المتكررة. ولو عندك API قديم callback-based، اعمله wrap في Promise مرة واحدة (هنشوف ده في [[browser-promises]]) أو استخدم `util.promisify` في Node.",
          "In new code: use Promises/async-await for one-shot operations and keep callbacks for repeating events. If you depend on a legacy callback API, wrap it in a Promise once (shown in [[browser-promises]]) or use `util.promisify` in Node.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الـ output بتاع الكود ده؟ `console.log(1); setTimeout(() => console.log(2), 0); console.log(3);`', 'What does this print? `console.log(1); setTimeout(() => console.log(2), 0); console.log(3);`'),
        options: [t('1 2 3', '1 2 3'), t('1 3 2', '1 3 2'), t('2 1 3', '2 1 3'), t('1 3 وبس', '1 3 only')],
        answer: 1,
        explanation: t('الـ callback بتاع `setTimeout` بيتحط في الـ queue وما بيتنفذش غير بعد ما الكود الـ sync كله يخلص، حتى لو التأخير 0.', 'The `setTimeout` callback is queued and only runs after all synchronous code finishes, even with a 0 delay.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي واحدة من دول callback **synchronous**؟', 'Which of these is a **synchronous** callback?'),
        options: [t('callback الـ `addEventListener`', 'The `addEventListener` callback'), t('callback الـ `setTimeout`', 'The `setTimeout` callback'), t('callback الـ `Array.prototype.map`', 'The `Array.prototype.map` callback'), t('callback الـ `fs.readFile`', 'The `fs.readFile` callback')],
        answer: 2,
        explanation: t('الـ `map` بينادي الـ callback لكل عنصر فورًا قبل ما يرجع. الباقيين بيتأجلوا لحد ما حدث يحصل.', '`map` invokes the callback for each element immediately before returning. The others are deferred until an event occurs.'),
        difficulty: 'beginner',
      },
      {
        q: t('في الـ error-first convention، إيه قيمة أول argument لو العملية نجحت؟', 'In the error-first convention, what is the first argument on success?'),
        options: [t('النتيجة', 'The result'), t('`null`', '`null`'), t('`true`', '`true`'), t('`undefined` دايمًا', 'Always `undefined`')],
        answer: 1,
        explanation: t('الـ convention إن أول argument هو الـ error أو `null`، والنتيجة في التاني.', 'By convention the first argument is the error or `null`; the result comes second.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه المقصود بالـ inversion of control مع الـ callbacks؟', 'What does inversion of control mean with callbacks?'),
        options: [
          t('إن الـ callback بيتنفذ بالعكس', 'The callback runs in reverse'),
          t('إنك بتسلم التحكم في امتى وكام مرة كودك يتنفذ لكود تاني مش بتاعك', 'You hand control over when and how often your code runs to code you do not own'),
          t('إن الـ errors بتطلع قبل النتايج', 'Errors come before results'),
          t('إن الـ event loop بيعكس ترتيب الـ queue', 'The event loop reverses the queue order'),
        ],
        answer: 1,
        explanation: t('الـ library هي اللي بتقرر تنادي الـ callback امتى وكام مرة، وإنت مضطر تثق فيها. الـ Promises بترجعلك التحكم.', 'The library decides when and how many times to call your callback, and you must trust it. Promises give that control back to you.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('حوّل هرم الـ callbacks لـ named functions مع error handling', 'Flatten a callback pyramid with named functions'),
        difficulty: 'beginner',
        requirements: [
          t('اكتب `getUser(id, cb)` و `getOrders(userId, cb)` بيحاكوا تأخير بـ `setTimeout` ويتبعوا error-first convention.', 'Write `getUser(id, cb)` and `getOrders(userId, cb)` that simulate latency with `setTimeout` and follow the error-first convention.'),
          t('`getOrders` ترجع error لو `userId` مش موجود.', '`getOrders` must call back with an error if `userId` is missing.'),
          t('اكتب الـ flow من غير nesting أعمق من مستوى واحد باستخدام named functions.', 'Write the flow with no more than one level of nesting by using named functions.'),
          t('اطبع عدد الـ orders أو رسالة الخطأ.', 'Print the order count or the error message.'),
        ],
        hints: [
          t('كل خطوة تبقى function ليها اسم بتاخد `(err, data)`.', 'Each step becomes a named function taking `(err, data)`.'),
          t('متنساش `return` بعد ما تتعامل مع الـ error.', 'Do not forget `return` after handling an error.'),
        ],
        expected: t('`User Mona has 2 orders`', '`User Mona has 2 orders`'),
        solution: {
          lang: 'javascript',
          code: `
function getUser(id, cb) {
  setTimeout(() => {
    if (id <= 0) return cb(new Error('Invalid user id'));
    cb(null, { id, name: 'Mona' });
  }, 200);
}

function getOrders(userId, cb) {
  setTimeout(() => {
    if (!userId) return cb(new Error('userId is required'));
    cb(null, [{ id: 1 }, { id: 2 }]);
  }, 200);
}

let currentUser;

function onUser(err, user) {
  if (err) return onError(err);
  currentUser = user;
  getOrders(user.id, onOrders);
}

function onOrders(err, orders) {
  if (err) return onError(err);
  console.log(\`User \${currentUser.name} has \${orders.length} orders\`);
}

function onError(err) {
  console.error('Failed:', err.message);
}

getUser(7, onUser);
`,
        },
        explanation: t(
          'الـ named functions بتخلي الكود مسطح ويتقري من فوق لتحت، بس لاحظ إن لسه محتاجين `if (err)` في كل خطوة ومتغير مشترك `currentUser` عشان نوصل لنتيجة خطوة قديمة. دي بالظبط المشاكل اللي الـ Promises و async/await بيحلوها.',
          'Named functions flatten the code so it reads top to bottom, but notice we still need `if (err)` in every step and a shared `currentUser` variable to reach an earlier result. Those are exactly the problems Promises and async/await solve.',
        ),
      },
    ],
    interview: [
      {
        q: t('لو JavaScript single-threaded، إزاي بتعمل network requests من غير ما تجمد الصفحة؟', 'If JavaScript is single-threaded, how does it make network requests without freezing the page?'),
        a: t(
          'الـ engine نفسه عنده call stack واحد، بس الـ runtime (الـ browser) بيوفر Web APIs زي `fetch` و timers بتشتغل على threads تانية جوه الـ browser. الـ JS بيبدأ العملية ويرجع فورًا، ولما النتيجة توصل الـ callback بيتحط في queue، والـ event loop بيدخله الـ stack لما يفضى. يعني الـ **concurrency** جاية من الـ runtime، مش من الـ JS نفسه.',
          'The engine has a single call stack, but the runtime (the browser) provides Web APIs such as `fetch` and timers that run on other browser threads. JS starts the operation and returns immediately; when the result arrives, the callback is queued, and the event loop pushes it onto the stack once it is empty. **Concurrency** comes from the runtime, not from JS itself.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [
          t('إيه اللي يحصل لو عندك loop تقيلة بتاخد 5 ثواني؟', 'What happens if you run a loop that takes 5 seconds?'),
          t('إزاي تشغل حسابات تقيلة من غير ما تجمد الـ UI؟', 'How would you run heavy computation without freezing the UI?'),
        ],
        mistakes: [
          t('إنك تقول إن JS multi-threaded أو إن `setTimeout` بيعمل thread جديد.', 'Claiming JS is multi-threaded or that `setTimeout` creates a new thread.'),
          t('إنك تنسى إن الـ rendering كمان على نفس الـ main thread.', 'Forgetting that rendering also happens on the same main thread.'),
        ],
      },
      {
        q: t('إيه مشاكل الـ callbacks غير شكل الـ pyramid؟', 'Beyond the pyramid shape, what are the real problems with callbacks?'),
        a: t(
          'المشكلة الأساسية هي **inversion of control**: الـ library ممكن تنادي الـ callback مرتين، أو ما تناديهوش خالص، أو تناديه sync مرة و async مرة (Zalgo)، أو تبلع الـ error. كمان مفيش مكان واحد للـ error handling، والـ `try/catch` مش بيشتغل عبر حدود الـ async، ومفيش طريقة سهلة تعمل composition أو parallel. الـ Promises بتحل ده بإنها object بيتحسم مرة واحدة، والـ handlers دايمًا async، والـ errors بتعدي في الـ chain.',
          'The core problem is **inversion of control**: a library may call your callback twice, never, sometimes synchronously and sometimes asynchronously (Zalgo), or swallow errors. There is also no single place for error handling, `try/catch` does not work across async boundaries, and composition or parallelism is awkward. Promises fix this: they settle exactly once, handlers always run asynchronously, and errors propagate along the chain.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('اكتب `once` wrapper.', 'Write a `once` wrapper.'), t('يعني إيه releasing Zalgo؟', 'What does releasing Zalgo mean?')],
        mistakes: [t('إنك تقصر الإجابة على \"الكود بيبقى شكله وحش\".', 'Reducing the answer to \"the code looks ugly\".')],
      },
    ],
    related: ['browser-promises', 'browser-event-loop', 'js-advanced-closures', 'node'],
    realWorld: [
      t('الـ event listeners في الـ DOM و Node `EventEmitter` لسه مبنيين على callbacks.', 'DOM event listeners and Node `EventEmitter` are still callback-based.'),
      t('APIs قديمة في Node (`fs.readFile` بالـ callback) و libraries قديمة بتستخدم error-first callbacks، وبنعملها wrap بـ `util.promisify`.', 'Legacy Node APIs (`fs.readFile` with callbacks) and older libraries use error-first callbacks, usually wrapped with `util.promisify`.'),
      t('SDKs بتاعة payments و analytics بتاخد callbacks، والـ `once` guard بيحمي من الأوردرات المكررة.', 'Payment and analytics SDKs that accept callbacks, where a `once` guard prevents duplicated orders.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 2. promises
  {
    id: 'browser-promises',
    title: t('الـ Promises', 'Promises'),
    summary: t(
      'الـ Promise object بيمثل نتيجة هتيجي بعدين: الـ states بتاعته، `then/catch/finally`، الـ chaining، وإزاي الـ errors بتمشي في الـ chain.',
      'A Promise object represents a future result: its states, `then/catch/finally`, chaining, and how errors propagate through the chain.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: GROUP,
    prerequisites: ['browser-async-intro'],
    objectives: [
      t('تعمل Promise بـ `new Promise` وتفهم إن الـ executor بيتنفذ sync', 'Create a promise with `new Promise` and understand that the executor runs synchronously'),
      t('تشرح الـ states: pending و fulfilled و rejected، ويعني إيه settled', 'Explain the states pending, fulfilled, rejected, and what settled means'),
      t('تستخدم `then` و `catch` و `finally` وتعرف كل واحدة بترجع إيه', 'Use `then`, `catch`, and `finally` and know what each returns'),
      t('تبني chains مسطحة وتفهم إزاي الـ return value والـ thrown error بيتنقلوا', 'Build flat chains and understand how return values and thrown errors flow'),
      t('تحوّل API قائم على callbacks لـ Promise (promisify)', 'Convert a callback-based API to a promise (promisify)'),
    ],
    sections: [
      sec('what', t('يعني إيه Promise؟', 'What is a Promise?'), [
        p(
          "الـ **Promise** هو object بيمثل **نتيجة عملية async لسه ما خلصتش**. فكر فيه زي الـ buzzer اللي بياخده من الكاشير في مطعم: لسه مفيش أكل في إيدك، بس معاك حاجة **حقيقية** تقدر تمسكها وتديها لحد، وهتعرف من خلالها لما الأكل يجهز أو لو حصلت مشكلة. الفرق عن الـ callback إنك **إنت** اللي ماسك الـ object، مش بتدي الـ function بتاعتك لحد.",
          "A **Promise** is an object representing **the eventual result of an async operation that has not finished yet**. Think of the pager a restaurant hands you: there is no food in your hand yet, but you hold something **real** you can pass around, and it will tell you when the food is ready or if something went wrong. Unlike a callback, **you** hold the object instead of handing your function to someone else.",
        ),
        code('javascript', `
          console.log('A');
          const promise = new Promise((resolve, reject) => {
            console.log('B: executor runs synchronously');
            resolve('pizza');
            resolve('burger');
            reject(new Error('too late'));
          });
          promise.then((value) => console.log('D:', value));
          console.log('C');
        `, {
          title: t('إنشاء Promise', 'Creating a promise'),
          notes: [
            [2, 'الـ `new Promise` بياخد **executor** function. الـ engine بيديله `resolve` و `reject`.', '`new Promise` takes an **executor** function. The engine passes it `resolve` and `reject`.'],
            [3, 'الـ executor بيتنفذ **فورًا وبشكل sync** وقت إنشاء الـ Promise، عشان كده B بتطلع قبل C.', 'The executor runs **immediately and synchronously** during construction, which is why B prints before C.'],
            ['5-6', 'بعد أول `resolve` الـ Promise بقى settled. أي `resolve` أو `reject` بعد كده بيتجاهل بصمت.', 'After the first `resolve` the promise is settled. Any later `resolve` or `reject` is silently ignored.'],
            [8, 'الـ handler بيتنفذ async حتى لو الـ Promise اتحسم خلاص، عشان كده D بتطلع بعد C.', 'The handler runs asynchronously even though the promise is already settled, so D prints after C.'],
          ],
          output: `
            A
            B: executor runs synchronously
            C
            D: pizza
          `,
        }),
        info(
          "لو الـ executor نفسه عمل `throw`، الـ Promise بيبقى rejected أوتوماتيك بالـ error ده. بس لو الـ throw حصل جوه `setTimeout` جوه الـ executor، مش هيتمسك، لأنه بيحصل في call stack تاني. عشان كده جوه الـ callbacks استخدم `reject(err)` صراحة.",
          "If the executor itself throws, the promise is automatically rejected with that error. But a throw inside a `setTimeout` inside the executor is not caught, because it happens on a different call stack. Inside callbacks, call `reject(err)` explicitly.",
        ),
      ]),

      sec('states', t('الـ States ودورة حياة الـ Promise', 'Promise states and lifecycle'), [
        p(
          "كل Promise بيبقى في state من 3: **pending** (لسه مستني)، **fulfilled** (نجح ومعاه value)، أو **rejected** (فشل ومعاه reason، غالبًا `Error`). لما يبقى fulfilled أو rejected بنقول عليه **settled**، ومن اللحظة دي **ما بيتغيرش تاني أبدًا**. ده بالظبط الضمان اللي الـ callbacks ما كانتش بتديهولنا: مستحيل الـ handler يتنادى مرتين لنفس الـ Promise.",
          "Every promise is in one of 3 states: **pending** (still waiting), **fulfilled** (succeeded with a value), or **rejected** (failed with a reason, usually an `Error`). Once fulfilled or rejected it is **settled**, and from that moment it **never changes again**. That is exactly the guarantee callbacks lacked: a handler can never be called twice for the same promise.",
        ),
        diagram(t(`
          stateDiagram-v2
            [*] --> Pending: new Promise / الـ executor اشتغل
            Pending --> Fulfilled: resolve value
            Pending --> Rejected: reject reason أو throw
            state Settled {
              Fulfilled
              Rejected
            }
            Fulfilled --> Microtask: الـ then handlers بتتحط في الـ microtask queue
            Rejected --> Microtask: الـ catch handlers بتتحط في الـ microtask queue
            Microtask --> [*]
            note right of Settled: الحالة النهائية مش بتتغير تاني
        `, `
          stateDiagram-v2
            [*] --> Pending: new Promise / executor runs
            Pending --> Fulfilled: resolve value
            Pending --> Rejected: reject reason or throw
            state Settled {
              Fulfilled
              Rejected
            }
            Fulfilled --> Microtask: then handlers queued as microtasks
            Rejected --> Microtask: catch handlers queued as microtasks
            Microtask --> [*]
            note right of Settled: final state never changes
        `), t('دورة حياة الـ Promise: pending لحد ما يتحسم، وبعدها الـ handlers بتتنفذ كـ microtasks.', 'Promise lifecycle: pending until settled, then handlers run as microtasks.')),
        p(
          "نقطة مهمة جدًا: الـ handlers اللي بتسجلها بـ `then` **عمرها ما بتتنفذ sync**. لو الـ Promise لسه pending، الـ handler بيستنى. ولو هو settled خلاص، الـ handler بيتحط في الـ **microtask queue** ويتنفذ بعد ما الكود الـ sync الحالي يخلص. ده بيمنع مشكلة \"Zalgo\" اللي شفناها في [[browser-async-intro]]. التفاصيل في [[browser-event-loop]].",
          "A crucial point: handlers registered with `then` **never run synchronously**. If the promise is still pending, the handler waits. If it is already settled, the handler is queued on the **microtask queue** and runs after the current synchronous code finishes. This prevents the \"Zalgo\" problem from [[browser-async-intro]]. Details are in [[browser-event-loop]].",
        ),
        code('javascript', `
          const p = Promise.resolve('cached');
          p.then((v) => console.log('handler:', v));
          console.log('sync code after then()');
        `, {
          notes: [
            [1, '`Promise.resolve(x)` بيعمل Promise fulfilled جاهز.', '`Promise.resolve(x)` creates an already-fulfilled promise.'],
            [2, 'رغم إنه fulfilled، الـ handler بيتحط كـ microtask.', 'Even though it is fulfilled, the handler is queued as a microtask.'],
          ],
          output: `
            sync code after then()
            handler: cached
          `,
        }),
        table(
          [t('المصطلح', 'Term'), t('المعنى', 'Meaning')],
          ['pending', t('لسه ما اتحسمش', 'Not settled yet')],
          ['fulfilled', t('نجح ومعاه value', 'Succeeded with a value')],
          ['rejected', t('فشل ومعاه reason', 'Failed with a reason')],
          ['settled', t('fulfilled أو rejected (نهائي)', 'Either fulfilled or rejected (final)')],
          ['resolved', t('اتعمله resolve: ممكن يبقى لسه pending لو اتعمله resolve بـ Promise تاني لسه ما خلصش', 'resolve was called: may still be pending if resolved with another unsettled promise')],
        ),
      ]),

      sec('consuming', t('الـ then و catch و finally', 'then, catch, and finally'), [
        p(
          "عندنا 3 methods بنستهلك بيهم الـ Promise، و**كل واحدة فيهم بترجع Promise جديد**:",
          "There are three methods for consuming a promise, and **each returns a new promise**:",
        ),
        ul(
          ["`then(onFulfilled, onRejected?)`: بتتنادى بالـ value لو نجح. التاني اختياري للـ rejection.", "`then(onFulfilled, onRejected?)`: called with the value on success. The second argument optionally handles rejection."],
          ["`catch(onRejected)`: اختصار لـ `then(undefined, onRejected)`.", "`catch(onRejected)`: shorthand for `then(undefined, onRejected)`."],
          ["`finally(onFinally)`: بتتنادى في الحالتين **من غير arguments**، ومش بتغير الـ value اللي بتعدي (إلا لو عملت throw أو رجعت Promise rejected).", "`finally(onFinally)`: called in both cases **with no arguments**, and does not change the value passing through (unless it throws or returns a rejected promise)."],
        ),
        code('javascript', `
          Promise.resolve('data')
            .finally(() => {
              console.log('finally sees no value');
              return 'ignored';
            })
            .then((v) => console.log('then gets:', v));
        `, {
          title: t('الـ finally شفاف للـ value', 'finally is transparent to the value'),
          notes: [
            [4, 'الـ return value من `finally` بيتجاهل؛ الـ value الأصلي بيعدي.', 'The return value of `finally` is ignored; the original value passes through.'],
          ],
          output: `
            finally sees no value
            then gets: data
          `,
        }),
        code('javascript', `
          Promise.reject(new Error('original'))
            .finally(() => {
              throw new Error('from finally');
            })
            .catch((e) => console.log('catch gets:', e.message));
        `, {
          title: t('بس الـ throw جوه finally بيغطي على الـ error الأصلي', 'But throwing inside finally overrides the original error'),
          notes: [
            [3, 'الـ error الأصلي ضاع. عشان كده خلي الـ `finally` للـ cleanup بس (زي إخفاء loading spinner).', 'The original error is lost. Keep `finally` for cleanup only (e.g. hiding a loading spinner).'],
          ],
          output: 'catch gets: from finally',
        }),
      ]),

      sec('chaining', t('الـ Chaining: إزاي القيم بتعدي', 'Chaining: how values flow'), [
        p(
          "السر كله إن `then` بترجع **Promise جديد**، والـ Promise ده بيتحسم حسب اللي الـ handler عمله:",
          "The whole secret is that `then` returns a **new promise**, settled according to what the handler did:",
        ),
        table(
          [t('الـ handler عمل إيه', 'Handler does'), t('الـ Promise الجديد', 'The new promise')],
          [t('رجّع value عادي', 'Returns a plain value'), t('fulfilled بالـ value ده', 'Fulfilled with that value')],
          [t('ما رجعش حاجة', 'Returns nothing'), t('fulfilled بـ `undefined`', 'Fulfilled with `undefined`')],
          [t('رجّع Promise (أو thenable)', 'Returns a promise (or thenable)'), t('بيستنى ويتبع نتيجته (flattening)', 'Waits for and adopts its outcome (flattening)')],
          [t('عمل throw', 'Throws'), t('rejected بالـ error ده', 'Rejected with that error')],
        ),
        code('javascript', `
          const wait = (ms, value) =>
            new Promise((resolve) => setTimeout(() => resolve(value), ms));

          wait(100, 2)
            .then((n) => {
              console.log('step 1 got', n);
              return n * 10;
            })
            .then((n) => {
              console.log('step 2 got', n);
              return wait(100, n + 1);
            })
            .then((n) => {
              console.log('step 3 got', n);
            })
            .then((n) => {
              console.log('step 4 got', n);
            });
        `, {
          title: t('القيم بتعدي في الـ chain', 'Values flowing through the chain'),
          notes: [
            [7, 'رجعنا value عادي، فالـ then اللي بعده بياخده على طول.', 'Returning a plain value passes it straight to the next `then`.'],
            [11, 'رجعنا Promise: الـ chain بتستنى 100ms كمان وتاخد نتيجته (مش الـ Promise نفسه). ده الـ **flattening**.', 'Returning a promise: the chain waits another 100 ms and receives its result (not the promise object). This is **flattening**.'],
            [14, 'ما رجعناش حاجة، فالخطوة 4 بتاخد `undefined`.', 'No return value, so step 4 receives `undefined`.'],
          ],
          output: `
            step 1 got 2
            step 2 got 20
            step 3 got 21
            step 4 got undefined
          `,
        }),
        code('javascript', `
          const first = Promise.resolve(1);
          const second = first.then((n) => n + 1);
          console.log(first === second);
          console.log(second instanceof Promise);
          second.then((n) => console.log('second resolved with', n));
        `, {
          notes: [[3, 'كل `then` بيعمل Promise **جديد**؛ الـ Promise الأصلي ما بيتغيرش.', 'Each `then` creates a **new** promise; the original is untouched.']],
          output: `
            false
            true
            second resolved with 2
          `,
        }),
        p(
          "قارن ده بالـ pyramid في [[browser-async-intro]]: بدل ما كل خطوة تدخل جوه اللي قبلها، كل خطوة بترجع Promise والـ chain بتفضل **مسطحة**:",
          "Compare this with the pyramid in [[browser-async-intro]]: instead of nesting each step inside the previous one, each step returns a promise and the chain stays **flat**:",
        ),
        code('javascript', `
          getUser(7)
            .then((user) => getOrders(user.id))
            .then((orders) => getOrderDetails(orders[0].id))
            .then((details) => getShipping(details.trackingId))
            .then((status) => console.log('Shipping status:', status))
            .catch((err) => console.error('Something failed:', err.message));
        `, {
          title: t('نفس الـ pyramid بس chain مسطحة', 'The same pyramid as a flat chain'),
          notes: [
            [2, 'الـ arrow function بترجع الـ Promise ضمنيًا (implicit return)، فالـ chain بتستناه.', 'The arrow function implicitly returns the promise, so the chain waits for it.'],
            [6, '`catch` واحد بيمسك أي error من أي خطوة فوق.', 'A single `catch` handles an error from any step above.'],
          ],
        }),
      ]),

      sec('errors', t('الـ Error Propagation', 'Error propagation'), [
        p(
          "لما Promise يبقى rejected، الـ chain **بتتخطى** كل الـ `then` (onFulfilled) لحد ما تلاقي أول handler للـ rejection (`catch` أو تاني argument لـ `then`). ده شبه الـ `throw` في الكود الـ sync اللي بيطلع لحد أقرب `catch`. ولو الـ `catch` رجّع value عادي، الـ chain **بترجع تنجح** تاني (recovery).",
          "When a promise is rejected, the chain **skips** every `then` (onFulfilled) until it finds the first rejection handler (`catch` or the second argument of `then`). It mirrors a synchronous `throw` bubbling up to the nearest `catch`. If the `catch` returns a normal value, the chain **recovers** and continues as fulfilled.",
        ),
        code('javascript', `
          Promise.resolve(1)
            .then((n) => {
              console.log('then 1:', n);
              throw new Error('payment failed');
            })
            .then(() => {
              console.log('then 2: skipped');
            })
            .catch((err) => {
              console.log('catch:', err.message);
              return 'fallback';
            })
            .then((v) => {
              console.log('then 3:', v);
            })
            .finally(() => {
              console.log('finally: cleanup');
            });
        `, {
          notes: [
            [4, 'الـ throw جوه handler بيخلي الـ Promise الجديد rejected.', 'Throwing inside a handler rejects the new promise.'],
            [6, 'الـ then ده اتخطى لأنه مالوش onRejected.', 'This `then` is skipped because it has no onRejected.'],
            [11, 'الـ catch رجّع value، فالـ chain رجعت fulfilled.', 'The `catch` returned a value, so the chain is fulfilled again.'],
          ],
          output: `
            then 1: 1
            catch: payment failed
            then 3: fallback
            finally: cleanup
          `,
        }),
        h('then(a, b) مقابل then(a).catch(b)', 'then(a, b) vs then(a).catch(b)'),
        code('javascript', `
          Promise.resolve('ok')
            .then(
              (v) => { throw new Error('bug in success handler'); },
              (err) => console.log('never called'),
            )
            .catch((err) => console.log('catch:', err.message));
        `, {
          notes: [
            [3, 'الـ error ده من الـ onFulfilled نفسه.', 'This error comes from onFulfilled itself.'],
            [4, 'الـ onRejected في **نفس** الـ `then` مش بيمسك errors الـ onFulfilled اللي جنبه؛ بس بيمسك rejection الـ Promise اللي قبله.', 'The onRejected in the **same** `then` does not catch errors from its sibling onFulfilled; it only handles rejection of the previous promise.'],
          ],
          output: 'catch: bug in success handler',
        }),
        warn(
          "لو Promise اتعمله reject ومفيش أي handler خالص، الـ browser بيطلع `Uncaught (in promise) Error` وبيعمل event اسمه `unhandledrejection` على `window`. في Node 15+ الـ process بيقفل by default. دايمًا خلي آخر الـ chain فيها `catch` أو رجّع الـ Promise لحد يتعامل معاه.",
          "If a promise is rejected with no handler at all, the browser logs `Uncaught (in promise) Error` and fires an `unhandledrejection` event on `window`. In Node 15+ the process exits by default. Always end a chain with `catch` or return the promise to a caller who handles it.",
        ),
      ]),

      sec('promisify', t('تحويل الـ Callbacks لـ Promises', 'Promisifying callbacks'), [
        p(
          "أشهر استخدام لـ `new Promise` هو إنك **تلف** API قديم قائم على callbacks. أبسط مثال: `delay` بيلف `setTimeout`. وبعدين نلف function بتتبع error-first convention.",
          "The most common use of `new Promise` is **wrapping** an old callback-based API. The simplest example is a `delay` that wraps `setTimeout`. Then we wrap a function that follows the error-first convention.",
        ),
        code('javascript', `
          const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

          console.log('ordering...');
          delay(500).then(() => console.log('500ms later: food ready'));
        `, {
          title: t('Promisify لـ setTimeout', 'Promisifying setTimeout'),
          notes: [[1, 'بنمرر `resolve` نفسه كـ callback للـ timer. مفيش reject لأن الـ timer مش بيفشل.', 'We pass `resolve` itself as the timer callback. There is no reject because a timer cannot fail.']],
          output: `
            ordering...
            500ms later: food ready
          `,
        }),
        code('javascript', `
          function getUserCb(id, callback) {
            setTimeout(() => {
              if (id <= 0) return callback(new Error('Invalid id'));
              callback(null, { id, name: 'Mona' });
            }, 100);
          }

          function getUser(id) {
            return new Promise((resolve, reject) => {
              getUserCb(id, (err, user) => {
                if (err) reject(err);
                else resolve(user);
              });
            });
          }

          getUser(7).then((u) => console.log('ok:', u.name));
          getUser(0).catch((e) => console.log('error:', e.message));
        `, {
          title: t('Promisify لـ error-first callback', 'Promisifying an error-first callback'),
          notes: [
            [9, 'بنرجع Promise جديد ونربط نتيجة الـ callback بيه.', 'Return a new promise and wire the callback outcome into it.'],
            ['11-12', 'الـ err يتحول لـ reject والنتيجة لـ resolve. حتى لو الـ callback اتنادى مرتين، الـ Promise هيتحسم مرة واحدة بس.', 'err maps to reject and the result to resolve. Even if the callback fires twice, the promise settles only once.'],
          ],
          output: `
            ok: Mona
            error: Invalid id
          `,
        }),
        tip(
          "في Node مش محتاج تكتب ده بإيدك: `util.promisify(fn)` بيعملها ليك، وأغلب الـ core APIs ليها نسخة promise جاهزة زي `fs/promises` و `timers/promises`.",
          "In Node you rarely write this by hand: `util.promisify(fn)` does it, and most core APIs ship promise versions such as `fs/promises` and `timers/promises`.",
        ),
        version(
          "`Promise.withResolvers()` (ES2024، متاح في كل الـ browsers الحديثة و Node 22+) بيرجعلك `{ promise, resolve, reject }` مرة واحدة، فتقدر تعمل resolve للـ Promise من **برّه** الـ executor. مفيد في الـ queues والـ events.",
          "`Promise.withResolvers()` (ES2024, available in all modern browsers and Node 22+) returns `{ promise, resolve, reject }` in one go, letting you resolve the promise from **outside** an executor. Handy for queues and event-driven code.",
        ),
        code('javascript', `
          const { promise, resolve } = Promise.withResolvers();
          promise.then((meal) => console.log('Delivered:', meal));
          setTimeout(() => resolve('shawarma'), 200);
          console.log('waiting for the kitchen...');
        `, {
          title: t('Promise.withResolvers', 'Promise.withResolvers'),
          output: `
            waiting for the kitchen...
            Delivered: shawarma
          `,
        }),
        playground({
          title: t('جرب الـ chain و الـ errors', 'Experiment with chains and errors'),
          html: `
            <button id="ok">Order (success)</button>
            <button id="fail">Order (kitchen fails)</button>
          `,
          js: `
            const delay = (ms) => new Promise((r) => setTimeout(r, ms));

            function cook(dish, shouldFail) {
              return delay(400).then(() => {
                if (shouldFail) throw new Error('Out of ' + dish);
                return dish + ' cooked';
              });
            }

            function order(shouldFail) {
              console.log('--- new order ---');
              cook('molokhia', shouldFail)
                .then((msg) => { console.log(msg); return delay(300).then(() => msg + ' & packed'); })
                .then((msg) => console.log(msg))
                .catch((err) => console.log('Sorry:', err.message))
                .finally(() => console.log('order closed'));
            }

            document.getElementById('ok').onclick = () => order(false);
            document.getElementById('fail').onclick = () => order(true);
          `,
        }),
      ]),

      sec('pitfalls', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
        mistake(
          "**نسيان الـ return جوه then**: لو كتبت `.then(user => { getOrders(user.id); })` بالأقواس من غير `return`، الـ then اللي بعده هياخد `undefined` فورًا ومش هيستنى الـ orders، والـ error بتاعهم مش هيوصل للـ catch (floating promise).",
          "**Forgetting to return inside then**: writing `.then(user => { getOrders(user.id); })` with braces and no `return` makes the next `then` receive `undefined` immediately without waiting for the orders, and their error never reaches the catch (a floating promise).",
        ),
        mistake(
          "**الـ nesting جوه then**: `p.then(a => q.then(b => ...))` بيرجعك للـ pyramid. رجّع الـ Promise وكمل الـ chain برّه. استثناء: لو محتاج قيمتين من خطوتين مختلفتين، ساعتها async/await أنضف ([[browser-async-await]]).",
          "**Nesting inside then**: `p.then(a => q.then(b => ...))` brings the pyramid back. Return the promise and continue the chain outside. Exception: when you need values from two different steps, async/await is cleaner ([[browser-async-await]]).",
        ),
        mistake(
          "**الـ explicit construction anti-pattern**: إنك تلف Promise موجود بـ `new Promise` من غير لازمة: `new Promise((res, rej) => fetchX().then(res).catch(rej))`. ده كود زيادة وممكن يضيع errors. ببساطة `return fetchX()`. استخدم `new Promise` بس لما تلف API مش بيرجع Promise.",
          "**The explicit-construction anti-pattern**: wrapping an existing promise in `new Promise` for no reason: `new Promise((res, rej) => fetchX().then(res).catch(rej))`. It is redundant and can lose errors. Just `return fetchX()`. Use `new Promise` only to wrap APIs that do not return promises.",
        ),
        best(
          "اعمل reject دايمًا بـ `Error` object (مش string) عشان يبقى معاك stack trace. حط `catch` واحد في آخر الـ chain أو في الـ layer اللي فعلًا تقدر تتعامل مع الـ error. وخلي `finally` للـ cleanup زي إخفاء الـ loading.",
          "Always reject with an `Error` object (not a string) so you get a stack trace. Put one `catch` at the end of the chain, or in the layer that can actually handle the error. Reserve `finally` for cleanup like hiding a loading indicator.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الـ output؟ `new Promise(r => { console.log(1); r(); }).then(() => console.log(3)); console.log(2);`', 'What is printed? `new Promise(r => { console.log(1); r(); }).then(() => console.log(3)); console.log(2);`'),
        options: [t('1 2 3', '1 2 3'), t('2 1 3', '2 1 3'), t('1 3 2', '1 3 2'), t('2 3 1', '2 3 1')],
        answer: 0,
        explanation: t('الـ executor sync فبيطبع 1، بعدين 2 من الكود الـ sync، وبعدين الـ handler كـ microtask بيطبع 3.', 'The executor is synchronous so it prints 1, then the sync code prints 2, then the handler runs as a microtask and prints 3.'),
        difficulty: 'intermediate',
      },
      {
        q: t('Promise اتعمله `resolve(1)` وبعدين `reject(new Error())`. إيه الـ state النهائية؟', 'A promise calls `resolve(1)` then `reject(new Error())`. What is its final state?'),
        options: [t('rejected', 'rejected'), t('fulfilled بـ 1', 'fulfilled with 1'), t('pending', 'pending'), t('بيعمل throw', 'It throws')],
        answer: 1,
        explanation: t('أول استدعاء بيحسم الـ Promise، وأي حاجة بعده بتتجاهل.', 'The first call settles the promise; anything after is ignored.'),
        difficulty: 'beginner',
      },
      {
        q: t('`.then(() => { fetchData(); })` إيه المشكلة؟', '`.then(() => { fetchData(); })` — what is wrong?'),
        options: [
          t('مفيش مشكلة', 'Nothing'),
          t('مفيش return، فالـ chain مش هتستنى `fetchData` وأخطاؤه مش هتتمسك', 'No return, so the chain does not wait for `fetchData` and its errors are not caught'),
          t('لازم تستخدم function عادية', 'You must use a regular function'),
          t('الـ then مش بيقبل functions من غير parameters', 'then does not accept zero-parameter functions'),
        ],
        answer: 1,
        explanation: t('من غير `return` الـ handler بيرجع `undefined`، فالـ Promise الجديد بيتحسم فورًا والـ Promise بتاع `fetchData` بيبقى floating.', 'Without `return` the handler returns `undefined`, so the new promise settles immediately and the `fetchData` promise is left floating.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`Promise.resolve(5).finally(() => 10).then(v => console.log(v))` بيطبع إيه؟', 'What does `Promise.resolve(5).finally(() => 10).then(v => console.log(v))` print?'),
        options: [t('10', '10'), t('5', '5'), t('undefined', 'undefined'), t('15', '15')],
        answer: 1,
        explanation: t('الـ return value من `finally` بيتجاهل (إلا لو rejection)، فالـ 5 بيعدي زي ما هو.', 'The return value of `finally` is ignored (unless it is a rejection), so 5 passes through.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اعمل `retry` بالـ Promises', 'Implement `retry` with promises'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب `retry(fn, attempts, delayMs)` بتنادي `fn()` (اللي بترجع Promise).', 'Write `retry(fn, attempts, delayMs)` that calls `fn()` (which returns a promise).'),
          t('لو فشلت، تستنى `delayMs` وتجرب تاني لحد `attempts` مرات.', 'If it fails, wait `delayMs` and try again, up to `attempts` times.'),
          t('لو كل المحاولات فشلت، ترجع Promise rejected بآخر error.', 'If every attempt fails, return a promise rejected with the last error.'),
          t('من غير async/await: Promises و then/catch بس.', 'No async/await: only promises with then/catch.'),
        ],
        hints: [
          t('استخدم recursion: الـ `catch` يرجّع `delay(ms).then(() => retry(fn, attempts - 1, ms))`.', 'Use recursion: the `catch` returns `delay(ms).then(() => retry(fn, attempts - 1, ms))`.'),
          t('لما `attempts` توصل 1، رجّع `fn()` على طول من غير catch.', 'When `attempts` reaches 1, just return `fn()` without a catch.'),
        ],
        expected: t('مع `fn` بتفشل مرتين وتنجح في التالتة: `attempt 1`، `attempt 2`، `attempt 3`، `result: ok`.', 'With an `fn` that fails twice then succeeds: `attempt 1`, `attempt 2`, `attempt 3`, `result: ok`.'),
        solution: {
          lang: 'javascript',
          code: `
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function retry(fn, attempts, delayMs) {
  if (attempts <= 1) return fn();
  return fn().catch(() => delay(delayMs).then(() => retry(fn, attempts - 1, delayMs)));
}

let calls = 0;
function flaky() {
  calls++;
  console.log('attempt', calls);
  return calls < 3 ? Promise.reject(new Error('network down')) : Promise.resolve('ok');
}

retry(flaky, 5, 100)
  .then((r) => console.log('result:', r))
  .catch((e) => console.log('gave up:', e.message));
`,
        },
        explanation: t(
          'كل محاولة فاشلة بترجع Promise جديد من جوه الـ `catch`، فالـ chain بتستناه (flattening). في آخر محاولة مفيش catch، فالـ rejection بيوصل للي نادى `retry`. لاحظ إن الكود مفيهوش أي `new Promise` غير في `delay`.',
          'Each failed attempt returns a new promise from inside `catch`, so the chain waits for it (flattening). The final attempt has no catch, so its rejection reaches the caller. Note there is no `new Promise` anywhere except in `delay`.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين resolved و fulfilled؟', 'What is the difference between resolved and fulfilled?'),
        a: t(
          '**fulfilled** state نهائية معناها نجح بـ value. **resolved** معناها إن `resolve` اتنادت والمصير اتحدد: لو اتعمل resolve بـ value عادي هيبقى fulfilled على طول، لكن لو اتعمل resolve بـ Promise تاني، هيفضل **pending** ويتبع (adopt) نتيجة الـ Promise ده، وممكن في الآخر يبقى rejected. عشان كده resolved مش دايمًا معناها نجح.',
          '**Fulfilled** is a final state meaning success with a value. **Resolved** means `resolve` was called and the fate is locked: resolving with a plain value fulfills immediately, but resolving with another promise keeps it **pending** while it adopts that promise\'s outcome, and it may end up rejected. So resolved does not always mean succeeded.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه الـ thenable؟', 'What is a thenable?')],
        mistakes: [t('إنك تعتبرهم مترادفين.', 'Treating them as synonyms.')],
      },
      {
        q: t('ليه الـ then handlers بتتنفذ async حتى لو الـ Promise settled خلاص؟', 'Why do then handlers run asynchronously even if the promise is already settled?'),
        a: t(
          'عشان الترتيب يبقى **ثابت ومتوقع**: الكود اللي بعد `.then()` دايمًا بيتنفذ قبل الـ handler، سواء البيانات كانت في cache أو جاية من الشبكة. ده بيمنع \"Zalgo\". تقنيًا الـ handler بيتحط كـ PromiseReactionJob في الـ microtask queue، اللي بتفضى بعد ما الـ call stack يخلص وقبل أي macrotask.',
          'To make ordering **consistent and predictable**: code after `.then()` always runs before the handler, whether the data came from a cache or the network. This prevents \"Zalgo\". Technically the handler is enqueued as a PromiseReactionJob on the microtask queue, which drains after the call stack empties and before any macrotask.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه ترتيب `setTimeout(0)` و `Promise.resolve().then()`؟', 'What is the order of `setTimeout(0)` vs `Promise.resolve().then()`?')],
      },
      {
        q: t('صلّح الكود ده: الـ loader بيختفي قبل ما الـ data توصل، والـ errors مش بتتمسك.', 'Fix this: the loader hides before data arrives, and errors are not caught.'),
        a: t(
          'المشكلة إن الـ handler بيستخدم أقواس من غير `return`، فالـ chain ما بتستناش `loadOrders`. الحل: `return loadOrders(user.id)` (أو arrow من غير أقواس)، وتحط `catch` قبل `finally`.',
          'The handler uses braces with no `return`, so the chain does not wait for `loadOrders`. Fix: `return loadOrders(user.id)` (or a brace-less arrow), and add a `catch` before `finally`.',
        ),
        level: 'junior',
        kind: 'debugging',
        code: {
          lang: 'javascript',
          code: `
showLoader();
loadUser()
  .then((user) => {
    loadOrders(user.id); // missing return
  })
  .finally(hideLoader);
`,
        },
        mistakes: [t('إنك تحط `hideLoader` جوه الـ then بدل `finally`، فمش هيستخبى لو حصل error.', 'Putting `hideLoader` inside then instead of `finally`, so it never hides on error.')],
      },
    ],
    related: ['browser-async-intro', 'browser-async-await', 'browser-promise-combinators', 'browser-event-loop'],
    realWorld: [
      t('`fetch` وكل APIs الـ browser الحديثة (Clipboard, Permissions, Service Workers) بترجع Promises.', '`fetch` and every modern browser API (Clipboard, Permissions, Service Workers) return promises.'),
      t('Libraries زي axios وأي database driver في Node بيرجعوا Promises.', 'Libraries like axios and every Node database driver return promises.'),
      t('Promisify لـ APIs قديمة زي `FileReader` أو `IDBRequest` أو SDKs قائمة على callbacks.', 'Promisifying legacy APIs such as `FileReader`, `IDBRequest`, or callback-based SDKs.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 3. async-await
  {
    id: 'browser-async-await',
    title: t('الـ async/await', 'async/await'),
    summary: t(
      'إزاي تكتب كود async شكله sync: الـ async function بترجع Promise دايمًا، الـ await بيعمل pause للـ function بس، والـ error handling بـ try/catch، والفرق بين sequential و parallel.',
      'Writing async code that reads like sync code: async functions always return promises, await pauses only the function, try/catch error handling, and sequential versus parallel awaits.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: GROUP,
    prerequisites: ['browser-promises'],
    objectives: [
      t('تفهم إن الـ async function بترجع Promise دايمًا وإيه اللي بيحصل للـ return والـ throw', 'Understand that an async function always returns a promise and what happens to return and throw'),
      t('تشرح الـ await بيعمل إيه بالظبط وإنه مش بيوقف الـ thread', 'Explain exactly what await does and that it does not block the thread'),
      t('تتعامل مع الـ errors بـ try/catch/finally وتعرف إمتى `return await` مهم', 'Handle errors with try/catch/finally and know when `return await` matters'),
      t('تختار بين الـ sequential والـ parallel awaits وتتجنب waterfall مش لازم', 'Choose between sequential and parallel awaits and avoid needless waterfalls'),
      t('تستخدم await جوه الـ loops صح وتعرف ليه `forEach` مش بيستنى', 'Use await inside loops correctly and know why `forEach` does not wait'),
    ],
    sections: [
      sec('what', t('يعني إيه async/await؟', 'What is async/await?'), [
        p(
          "الـ **async/await** (من ES2017) مش mechanism جديد؛ هو **syntax** فوق الـ Promises بيخليك تكتب الكود الـ async كأنه sync: من فوق لتحت، بـ `const` عادي و `try/catch` عادي. كل حاجة اتعلمناها في [[browser-promises]] لسه شغالة تحت الغطا.",
          "**async/await** (ES2017) is not a new mechanism; it is **syntax** on top of promises that lets you write async code as if it were sync: top to bottom, with plain `const` and plain `try/catch`. Everything from [[browser-promises]] still applies under the hood.",
        ),
        p(
          "قاعدتين بس: (1) أي function عليها `async` **بترجع Promise دايمًا**. الـ `return x` بيبقى fulfilled بـ `x`، والـ `throw e` بيبقى rejected بـ `e`. (2) الـ `await` بيستخدم جوه async function (أو في الـ top level بتاع module)، وبيعمل **pause للـ function دي بس** لحد ما الـ Promise يتحسم، ويرجع الـ value أو يعمل throw بالـ reason.",
          "Just two rules: (1) any function marked `async` **always returns a promise**. `return x` fulfills it with `x`; `throw e` rejects it with `e`. (2) `await` is used inside an async function (or at a module's top level) and **pauses only that function** until the promise settles, then yields the value or throws the reason.",
        ),
        code('javascript', `
          async function getNumber() {
            return 42;
          }
          async function fail() {
            throw new Error('nope');
          }
          const result = getNumber();
          console.log(result instanceof Promise);
          result.then((v) => console.log('value:', v));
          fail().catch((e) => console.log('rejected:', e.message));
        `, {
          notes: [
            [2, 'رجعنا رقم عادي، بس الـ caller هياخد `Promise<number>`.', 'We return a plain number, but the caller receives a `Promise<number>`.'],
            [5, 'الـ throw جوه async function مش بيطلع sync؛ بيتحول لـ rejected Promise.', 'A throw inside an async function does not escape synchronously; it becomes a rejected promise.'],
          ],
          output: `
            true
            value: 42
            rejected: nope
          `,
        }),
      ]),

      sec('how-await-works', t('الـ await بيشتغل إزاي من جوه؟', 'How await works internally'), [
        p(
          "لما الـ engine يوصل لـ `await promise`: بيوقف الـ function ويحفظ الـ state بتاعها (الـ local variables ومكانها في الكود)، **وبيشيلها من الـ call stack**، وبيرجع للي ناداها. لما الـ Promise يتحسم، الباقي من الـ function بيتحط كـ **microtask** ويكمل. يعني الـ await **مش بيعمل block للـ thread**: الكاشير مش واقف مستني الأكل، هو اداك الـ buzzer وراح للي بعدك.",
          "When the engine hits `await promise`, it suspends the function and saves its state (locals and position), **removes it from the call stack**, and returns to the caller. When the promise settles, the rest of the function is queued as a **microtask** and resumes. So await **does not block the thread**: the cashier is not standing still waiting for your food; they gave you the pager and moved on.",
        ),
        code('javascript', `
          const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

          async function cook() {
            console.log('1: start cooking');
            await delay(100);
            console.log('3: done cooking');
            return 'fatta';
          }

          cook().then((dish) => console.log('4: served', dish));
          console.log('2: cashier keeps working');
        `, {
          notes: [
            [4, 'الجزء ده لحد أول `await` بيتنفذ **sync** وقت النداء.', 'Everything up to the first `await` runs **synchronously** when called.'],
            [5, 'هنا الـ function بتتعلق وبترجع Promise pending للـ caller.', 'Here the function suspends and hands a pending promise to the caller.'],
            [11, 'ده بيتنفذ قبل ما الـ function تكمل، لأن الـ await ما وقفش الـ thread.', 'This runs before the function resumes, because await did not block the thread.'],
          ],
          output: `
            1: start cooking
            2: cashier keeps working
            3: done cooking
            4: served fatta
          `,
        }),
        p(
          "الكود ده تقريبًا بيساوي الـ chain دي، وده بيوضح إن الـ await مجرد `then` متنكر:",
          "That code is roughly equivalent to this chain, showing that await is a disguised `then`:",
        ),
        code('javascript', `
          function cook() {
            console.log('1: start cooking');
            return delay(100).then(() => {
              console.log('3: done cooking');
              return 'fatta';
            });
          }
        `, {
          title: t('الـ desugaring التقريبي', 'Approximate desugaring'),
          notes: [[3, 'كل حاجة بعد الـ await بتبقى جوه callback للـ `then`.', 'Everything after the await lives inside a `then` callback.']],
        }),
        diagram(t(`
          sequenceDiagram
            participant C as "الـ Caller"
            participant F as "async cook"
            participant P as "الـ Promise بتاع delay"
            participant M as "الـ Microtask Queue"
            C->>F: "cook()"
            F->>F: "log 1 sync"
            F->>P: "await"
            F-->>C: "رجّع Promise pending"
            C->>C: "log 2"
            P-->>M: "اتحسم: كمّل cook"
            M->>F: "resume بعد الـ await"
            F->>F: "log 3, return"
            F-->>C: "الـ Promise بقى fulfilled"
        `, `
          sequenceDiagram
            participant C as "Caller"
            participant F as "async cook"
            participant P as "delay promise"
            participant M as "Microtask Queue"
            C->>F: "cook()"
            F->>F: "log 1 sync"
            F->>P: "await"
            F-->>C: "return pending promise"
            C->>C: "log 2"
            P-->>M: "settled: resume cook"
            M->>F: "resume after await"
            F->>F: "log 3, return"
            F-->>C: "promise fulfilled"
        `)),
        info(
          "الـ `await` على قيمة مش Promise (زي `await 5`) بيلفها في `Promise.resolve(5)`، فالـ function برضه بتتعلق لـ microtask واحد على الأقل. يعني الكود اللي بعد أي `await` **عمره ما بيتنفذ sync**.",
          "Awaiting a non-promise (like `await 5`) wraps it in `Promise.resolve(5)`, so the function still suspends for at least one microtask. Code after any `await` **never runs synchronously**.",
        ),
      ]),

      sec('errors', t('الـ Error Handling بـ try/catch', 'Error handling with try/catch'), [
        p(
          "أكبر مكسب: لو الـ Promise اتعمله reject، الـ `await` بيعمل **throw** للـ reason، فتقدر تمسكه بـ `try/catch` عادي، وده كان مستحيل مع الـ callbacks زي ما شفنا في [[browser-async-intro]].",
          "The biggest win: if the promise rejects, `await` **throws** the reason, so a plain `try/catch` catches it, something that was impossible with callbacks as we saw in [[browser-async-intro]].",
        ),
        code('javascript', `
          const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

          async function getUser(id) {
            await delay(100);
            if (id <= 0) throw new Error('User not found');
            return { id, name: 'Mona' };
          }

          async function showProfile(id) {
            try {
              const user = await getUser(id);
              console.log('Hello,', user.name);
            } catch (err) {
              console.log('Error:', err.message);
            } finally {
              console.log('hide spinner');
            }
          }

          await showProfile(7);
          await showProfile(-1);
        `, {
          notes: [
            [11, 'لو `getUser` اتعمله reject، السطر ده بيعمل throw والتنفيذ بينط للـ catch.', 'If `getUser` rejects, this line throws and execution jumps to catch.'],
            [16, 'الـ `finally` بيتنفذ في الحالتين، مكان مثالي للـ cleanup.', '`finally` runs in both cases, the ideal place for cleanup.'],
            [20, 'الـ top-level await شغال هنا لأن الملف ES module.', 'Top-level await works here because the file is an ES module.'],
          ],
          output: `
            Hello, Mona
            hide spinner
            Error: User not found
            hide spinner
          `,
        }),
        h('`return` مقابل `return await` جوه try', '`return` vs `return await` inside try'),
        code('javascript', `
          async function load() {
            throw new Error('db down');
          }
          async function withoutAwait() {
            try {
              return load();
            } catch {
              return 'fallback';
            }
          }
          async function withAwait() {
            try {
              return await load();
            } catch {
              return 'fallback';
            }
          }
          withoutAwait().then(console.log, (e) => console.log('withoutAwait rejected:', e.message));
          withAwait().then((v) => console.log('withAwait:', v));
        `, {
          notes: [
            [6, 'بيرجع الـ Promise من غير ما يستناه، فالـ rejection بيحصل **برّه** الـ try والـ catch مش بيمسكه.', 'Returns the promise without waiting, so the rejection happens **outside** the try and the catch misses it.'],
            [13, 'الـ `await` بيخلي الـ rejection يتحول لـ throw **جوه** الـ try، فالـ catch بيمسكه.', '`await` turns the rejection into a throw **inside** the try, so the catch handles it.'],
          ],
          output: `
            withAwait: fallback
            withoutAwait rejected: db down
          `,
        }),
        best(
          "جوه `try` استخدم `return await` دايمًا. برّه `try` الاتنين بيدّوا نفس النتيجة، و `return await` كمان بيحسّن الـ async stack traces في V8.",
          "Inside a `try`, always use `return await`. Outside a `try` both give the same result, and `return await` also improves async stack traces in V8.",
        ),
      ]),

      sec('sequential-vs-parallel', t('Sequential مقابل Parallel', 'Sequential vs parallel awaits'), [
        p(
          "الـ await سهل لدرجة إنه بيخليك تعمل **waterfall** من غير ما تاخد بالك: كل request بيستنى اللي قبله حتى لو مالوش علاقة بيه. لو الـ requests **مستقلة**، ابدأهم كلهم الأول وبعدين استنى النتايج مع بعض بـ `Promise.all` (تفاصيله في [[browser-promise-combinators]]). زي ما تطلب من 3 مطاعم في نفس الوقت بدل ما تستنى الأول يوصل عشان تطلب من التاني.",
          "Await is so easy that it lets you build a **waterfall** without noticing: each request waits for the previous one even when unrelated. If the requests are **independent**, start them all first, then await the results together with `Promise.all` (details in [[browser-promise-combinators]]). It is like ordering from three restaurants at once instead of waiting for the first delivery before calling the second.",
        ),
        code('javascript', `
          const delay = (ms, v) => new Promise((resolve) => setTimeout(() => resolve(v), ms));
          const getUser = () => delay(300, 'user');
          const getProducts = () => delay(300, 'products');
          const getCart = () => delay(300, 'cart');
          const elapsed = (start) => Math.round((Date.now() - start) / 100) * 100;

          async function sequential() {
            const start = Date.now();
            const user = await getUser();
            const products = await getProducts();
            const cart = await getCart();
            console.log('sequential:', elapsed(start), 'ms');
          }

          async function parallel() {
            const start = Date.now();
            const [user, products, cart] = await Promise.all([getUser(), getProducts(), getCart()]);
            console.log('parallel:', elapsed(start), 'ms');
          }

          await sequential();
          await parallel();
        `, {
          notes: [
            ['9-11', 'كل `await` بيستنى 300ms قبل ما يبدأ اللي بعده: 3 × 300 = 900ms.', 'Each `await` waits 300 ms before the next starts: 3 × 300 = 900 ms.'],
            [17, 'التلاتة بيبدأوا فورًا، و `Promise.all` بيستنى أبطأهم: 300ms بس.', 'All three start immediately, and `Promise.all` waits for the slowest: just 300 ms.'],
          ],
          output: `
            sequential: 900 ms
            parallel: 300 ms
          `,
        }),
        diagram(`
          gantt
            dateFormat X
            axisFormat %L
            section Sequential
            getUser     :0, 300
            getProducts :300, 600
            getCart     :600, 900
            section Parallel
            getUser     :0, 300
            getProducts :0, 300
            getCart     :0, 300
        `, t('الـ sequential بياخد مجموع الأوقات، والـ parallel بياخد أطولهم.', 'Sequential takes the sum of durations; parallel takes the longest.')),
        table(
          [t('الحالة', 'Situation'), t('الأسلوب', 'Approach')],
          [t('خطوة محتاجة نتيجة اللي قبلها (user ثم orders بتاعته)', 'Step depends on the previous result (user, then their orders)'), t('sequential: `await` ورا `await`', 'Sequential: `await` after `await`')],
          [t('requests مستقلة ومحتاجهم كلهم', 'Independent requests, need all of them'), '`await Promise.all([...])`'],
          [t('requests مستقلة وعايز اللي نجح حتى لو فيه فشل', 'Independent, want successes even if some fail'), '`await Promise.allSettled([...])`'],
          [t('عدد كبير (1000 request)', 'Large count (1000 requests)'), t('parallel بـ limit (batches أو concurrency pool)', 'Parallel with a concurrency limit (batches or a pool)')],
        ),
      ]),

      sec('loops', t('الـ await جوه الـ Loops', 'await inside loops'), [
        p(
          "الـ `for...of` (وكمان `for` و `while`) بيحترم الـ `await`: كل iteration بتستنى اللي قبلها. لكن `forEach` و `map` **ما بيستنوش** الـ async callback: هما بينادوا الـ callback، ياخدوا Promise، ويرموه ويكملوا.",
          "`for...of` (as well as `for` and `while`) respects `await`: each iteration waits for the previous one. But `forEach` and `map` **do not wait** for an async callback: they call it, get a promise back, discard it, and move on.",
        ),
        code('javascript', `
          const delay = (ms, v) => new Promise((resolve) => setTimeout(() => resolve(v), ms));
          const ids = [3, 1, 2];

          ids.forEach(async (id) => {
            await delay(id * 100);
            console.log('forEach item', id);
          });
          console.log('forEach finished?');
        `, {
          title: t('الـ forEach مش بيستنى', 'forEach does not wait'),
          notes: [
            [4, 'الـ `forEach` بيتجاهل الـ Promise اللي الـ async callback بترجعه.', '`forEach` ignores the promise returned by the async callback.'],
            [8, 'بيتطبع **الأول** رغم إنه آخر سطر، والـ items بتخلص بترتيب الوقت مش ترتيب الـ array.', 'Prints **first** despite being last, and items finish in timing order rather than array order.'],
          ],
          output: `
            forEach finished?
            forEach item 1
            forEach item 2
            forEach item 3
          `,
        }),
        code('javascript', `
          const delay = (ms, v) => new Promise((resolve) => setTimeout(() => resolve(v), ms));
          const fetchItem = (id) => delay(id * 100, 'item-' + id);
          const ids = [3, 1, 2];

          async function inSequence() {
            const results = [];
            for (const id of ids) {
              results.push(await fetchItem(id));
            }
            return results;
          }

          async function inParallel() {
            return Promise.all(ids.map((id) => fetchItem(id)));
          }

          console.log(await inSequence());
          console.log(await inParallel());
        `, {
          title: t('الطريقتين الصح', 'The two correct approaches'),
          notes: [
            [8, 'sequential: 300 + 100 + 200 = 600ms. استخدمه لو الترتيب مهم أو عشان ما تضغطش على الـ server.', 'Sequential: 300 + 100 + 200 = 600 ms. Use it when order matters or to avoid hammering the server.'],
            [14, 'parallel: الـ `map` بيرجع array من Promises و `Promise.all` بيستناهم: 300ms. الترتيب محفوظ حسب الـ input.', 'Parallel: `map` returns an array of promises and `Promise.all` waits for them: 300 ms. Order follows the input.'],
          ],
          output: `
            [ 'item-3', 'item-1', 'item-2' ]
            [ 'item-3', 'item-1', 'item-2' ]
          `,
        }),
      ]),

      sec('top-level-await', t('الـ Top-level await', 'Top-level await'), [
        version(
          "الـ top-level await (ES2022) شغال بس في **ES modules**: `<script type=\"module\">`، أو ملفات `.mjs`، أو Node مع `\"type\": \"module\"`. مش شغال في الـ classic scripts ولا CommonJS.",
          "Top-level await (ES2022) works only in **ES modules**: `<script type=\"module\">`, `.mjs` files, or Node with `\"type\": \"module\"`. It does not work in classic scripts or CommonJS.",
        ),
        code('javascript', `
          // config.js (ES module)
          const response = await fetch('/config.json');
          export const config = await response.json();

          // main.js
          import { config } from './config.js';
          console.log(config.apiUrl); // already loaded
        `, {
          notes: [
            [2, 'الـ module ده بيتعلق لحد ما الـ config ييجي.', 'This module suspends until the config arrives.'],
            [6, 'أي module بيعمل import لـ `config.js` بيستنى لحد ما يخلص evaluation، فالـ `config` جاهز.', 'Any module importing `config.js` waits for it to finish evaluating, so `config` is ready.'],
          ],
        }),
        warn(
          "الـ top-level await بيأخر كل الـ modules اللي بتعمل import للـ module ده. ما تستخدموش لحاجة بطيئة في الـ critical path، وخلي بالك من الـ circular imports عشان ممكن تعمل deadlock.",
          "Top-level await delays every module that imports this one. Avoid it for slow work on the critical path, and beware of circular imports, which can deadlock.",
        ),
      ]),

      sec('comparison-pitfalls', t('مقارنة وأخطاء شائعة', 'Comparison and common mistakes'), [
        table(
          [t('الجانب', 'Aspect'), t('then chain', 'then chain'), 'async/await'],
          [t('القراءة', 'Readability'), t('كويسة للـ pipelines البسيطة', 'Good for simple pipelines'), t('ممتازة، شبه الكود الـ sync', 'Excellent, reads like sync code')],
          [t('استخدام نتايج خطوات قديمة', 'Using results from earlier steps'), t('صعب: nesting أو متغيرات برّه', 'Awkward: nesting or outer variables'), t('سهل: كلها `const` في نفس الـ scope', 'Easy: all `const` in one scope')],
          [t('الـ errors', 'Errors'), '`.catch()`', '`try/catch/finally`'],
          [t('الـ conditions والـ loops', 'Conditionals and loops'), t('معقدة (recursion)', 'Complicated (recursion)'), t('`if` و `for` عادي', 'Plain `if` and `for`')],
          [t('الـ debugging', 'Debugging'), t('stepping صعب بين الـ callbacks', 'Hard to step across callbacks'), t('stepping سطر بسطر', 'Step line by line')],
        ),
        code('javascript', `
          async function isAdmin(user) {
            return user.role === 'admin';
          }
          const user = { role: 'guest' };
          if (isAdmin(user)) {
            console.log('Access granted?!');
          }
          if (await isAdmin(user)) {
            console.log('never printed');
          } else {
            console.log('Access denied');
          }
        `, {
          title: t('نسيان الـ await = ثغرة أمنية', 'A missing await = a security hole'),
          notes: [
            [5, 'من غير `await` الشرط بيشيك على Promise object، وده دايمًا truthy!', 'Without `await` the condition checks a Promise object, which is always truthy!'],
          ],
          output: `
            Access granted?!
            Access denied
          `,
        }),
        mistake(
          "**نسيان الـ await**: الكود بيكمل بـ Promise بدل الـ value، والـ errors بتبقى unhandled rejections. استخدم ESLint rules زي `@typescript-eslint/no-floating-promises` و `no-misused-promises` عشان يمسكوها.",
          "**Forgetting await**: execution continues with a promise instead of the value, and errors become unhandled rejections. Use ESLint rules such as `@typescript-eslint/no-floating-promises` and `no-misused-promises` to catch them.",
        ),
        mistake(
          "**`await` جوه `forEach`** متوقع إنه يستنى. استخدم `for...of` للـ sequential أو `Promise.all(arr.map(...))` للـ parallel.",
          "**`await` inside `forEach`** expecting it to wait. Use `for...of` for sequential or `Promise.all(arr.map(...))` for parallel.",
        ),
        mistake(
          "**Waterfall مش لازم**: `const a = await getA(); const b = await getB();` لما `getB` مش محتاجة `a`. ابدأهم مع بعض.",
          "**Needless waterfall**: `const a = await getA(); const b = await getB();` when `getB` does not need `a`. Start them together.",
        ),
        best(
          "خلي الـ `try/catch` في المكان اللي فعلًا يقدر **يتصرف** في الـ error (يعرض رسالة، يرجع fallback). ما تلفش كل `await` بـ try/catch يعمل `console.log` ويبلع الـ error؛ سيبه يطلع للـ caller.",
          "Put `try/catch` where you can actually **act** on the error (show a message, return a fallback). Do not wrap every `await` in a try/catch that logs and swallows; let it propagate to the caller.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`async function f() { return 1; }` إيه نوع `f()`؟', '`async function f() { return 1; }` — what is the type of `f()`?'),
        options: [t('`number`', '`number`'), t('`Promise` بيتحسم بـ 1', 'A `Promise` fulfilled with 1'), t('`undefined`', '`undefined`'), t('حسب الـ caller', 'Depends on the caller')],
        answer: 1,
        explanation: t('الـ async function بترجع Promise دايمًا، والـ return value بيبقى الـ fulfillment value.', 'An async function always returns a promise; the return value becomes the fulfillment value.'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ `await` بيعمل إيه للـ main thread؟', 'What does `await` do to the main thread?'),
        options: [t('بيوقفه لحد ما الـ Promise يخلص', 'Blocks it until the promise settles'), t('بيعلق الـ async function بس والـ thread بيكمل شغل تاني', 'Suspends only the async function; the thread keeps doing other work'), t('بيعمل thread جديد', 'Creates a new thread'), t('بيعمل busy-wait', 'Busy-waits')],
        answer: 1,
        explanation: t('الـ function بتتشال من الـ stack وبترجع لما الـ Promise يتحسم كـ microtask، والـ thread حر.', 'The function is removed from the stack and resumes as a microtask when the promise settles; the thread stays free.'),
        difficulty: 'intermediate',
      },
      {
        q: t('3 requests مستقلة كل واحد 200ms بـ `await` ورا بعض. هياخدوا قد إيه تقريبًا؟', 'Three independent 200 ms requests awaited one after another. Roughly how long?'),
        options: [t('200ms', '200 ms'), t('400ms', '400 ms'), t('600ms', '600 ms'), t('0ms', '0 ms')],
        answer: 2,
        explanation: t('كل await بيستنى اللي قبله يخلص قبل ما يبدأ: 3 × 200. مع `Promise.all` هتبقى 200ms.', 'Each await waits before the next one starts: 3 × 200. With `Promise.all` it would be 200 ms.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `return load()` جوه `try` ممكن ما يتمسكش في الـ catch؟', 'Why can `return load()` inside `try` escape the catch?'),
        options: [
          t('لأن الـ catch مش بيشتغل مع async', 'Because catch does not work in async functions'),
          t('لأن الـ Promise بيترجع من غير انتظار، فالـ rejection بيحصل بعد ما الـ try خلص', 'Because the promise is returned unawaited, so the rejection happens after the try has exited'),
          t('لأن `load` sync', 'Because `load` is sync'),
          t('لأنه syntax error', 'Because it is a syntax error'),
        ],
        answer: 1,
        explanation: t('من غير `await` الـ function بتخرج من الـ try فورًا، والـ rejection بيوصل للـ caller مباشرة.', 'Without `await` the function leaves the try immediately and the rejection goes straight to the caller.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Dashboard loader بـ async/await', 'A dashboard loader with async/await'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك `getUser()` و `getOrders(userId)` و `getNotifications()` كلهم بيرجعوا Promises (حاكيهم بـ `setTimeout`).', 'You have `getUser()`, `getOrders(userId)`, and `getNotifications()` returning promises (simulate them with `setTimeout`).'),
          t('`getOrders` محتاجة الـ user id، لكن `getNotifications` مستقلة.', '`getOrders` needs the user id, but `getNotifications` is independent.'),
          t('اكتب `loadDashboard()` بأقل وقت ممكن، وترجع `{ user, orders, notifications }`.', 'Write `loadDashboard()` in the minimum possible time, returning `{ user, orders, notifications }`.'),
          t('لو أي حاجة فشلت، اطبع الـ error ورجّع `null`، واطبع `loading done` في كل الحالات.', 'If anything fails, log the error and return `null`; always print `loading done`.'),
        ],
        hints: [
          t('ابدأ `getNotifications()` من غير await قبل ما تستنى الـ user.', 'Start `getNotifications()` without awaiting before you await the user.'),
          t('استخدم `try/catch/finally`.', 'Use `try/catch/finally`.'),
        ],
        expected: t('لو كل واحدة 200ms، الإجمالي حوالي 400ms مش 600ms.', 'With 200 ms each, total is about 400 ms, not 600 ms.'),
        solution: {
          lang: 'javascript',
          code: `
const delay = (ms, v) => new Promise((resolve) => setTimeout(() => resolve(v), ms));
const getUser = () => delay(200, { id: 7, name: 'Mona' });
const getOrders = (userId) => delay(200, [{ id: 1, userId }]);
const getNotifications = () => delay(200, ['Welcome!']);

async function loadDashboard() {
  const start = Date.now();
  try {
    const notificationsPromise = getNotifications(); // starts now
    const user = await getUser();
    const [orders, notifications] = await Promise.all([
      getOrders(user.id),
      notificationsPromise,
    ]);
    return { user, orders, notifications };
  } catch (err) {
    console.error('Dashboard failed:', err.message);
    return null;
  } finally {
    console.log('loading done in ~' + Math.round((Date.now() - start) / 100) * 100 + 'ms');
  }
}

console.log(await loadDashboard());
`,
        },
        explanation: t(
          'الـ notifications بتبدأ فورًا بالتوازي مع الـ user. لما الـ user يوصل (200ms)، بنبدأ الـ orders ونستنى الاتنين مع بعض؛ الـ notifications خلصت خلاص فالإجمالي ~400ms. خلي بالك: لو `notificationsPromise` اتعمله reject قبل ما نعمله await ممكن يطلع unhandled rejection warning لحظي، عشان كده بنضمه لـ `Promise.all` في أقرب وقت.',
          'Notifications start immediately, in parallel with the user. Once the user arrives (200 ms), we start orders and await both together; notifications are already done, so the total is ~400 ms. Caveat: if `notificationsPromise` rejects before being awaited you can get a transient unhandled-rejection warning, which is why we attach it to `Promise.all` as soon as possible.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه اللي بيحصل بالظبط لما الـ engine يقابل `await`؟', 'What exactly happens when the engine reaches `await`?'),
        a: t(
          'الـ engine بيحول الـ operand لـ Promise (`Promise.resolve`)، بيعلق الـ function ويحفظ الـ execution context بتاعها، بيشيلها من الـ call stack، وبيرجع Promise pending للـ caller (لو ده أول await). لما الـ Promise يتحسم، الـ continuation بيتحط في الـ microtask queue، ولما الـ event loop يوصله الـ function بتكمل من نفس النقطة: إما بالـ value أو بـ throw للـ reason.',
          'The engine converts the operand to a promise (`Promise.resolve`), suspends the function and saves its execution context, pops it off the call stack, and returns a pending promise to the caller (on the first await). When the promise settles, the continuation is queued as a microtask; when the event loop reaches it, the function resumes at the same point, either with the value or by throwing the reason.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('الـ await بيعمل block للـ thread؟', 'Does await block the thread?'), t('إيه ترتيب الكود ده: log قبل await، log بعد await، log بعد نداء الـ function؟', 'What is the order: log before await, log after await, log after calling the function?')],
        mistakes: [t('إنك تقول إن الـ await بيوقف البرنامج كله.', 'Saying await pauses the whole program.')],
      },
      {
        q: t('عندك list فيها 500 user id ومحتاج تجيب بياناتهم. هتعمل إيه؟', 'You have 500 user ids and must fetch each one. How do you do it?'),
        a: t(
          '`for...of` مع `await` بطيء جدًا (500 × latency). `Promise.all` على 500 request مرة واحدة ممكن يضغط على الـ server أو يعدي الـ rate limit أو يملى الـ browser connection pool. الحل الأحسن **concurrency limit**: تشغل مثلًا 5 أو 10 في نفس الوقت (pool أو batches)، أو أحسن من الكل endpoint بيقبل batch ids. ولو الفشل الجزئي مقبول، `Promise.allSettled`.',
          '`for...of` with `await` is very slow (500 × latency). `Promise.all` over 500 requests at once can overload the server, hit rate limits, or saturate the browser connection pool. The better answer is a **concurrency limit**: run, say, 5 or 10 at a time (a pool or batches), or better still, an endpoint that accepts a batch of ids. If partial failure is acceptable, use `Promise.allSettled`.',
        ),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('اكتب `mapWithConcurrency(items, limit, fn)`.', 'Write `mapWithConcurrency(items, limit, fn)`.')],
        mistakes: [t('إنك تستخدم `forEach(async ...)` وتفتكر إنه هيستنى.', 'Using `forEach(async ...)` and assuming it waits.')],
      },
    ],
    related: ['browser-promises', 'browser-promise-combinators', 'browser-event-loop', 'js-basics-error-handling', 'js-basics-modules'],
    realWorld: [
      t('أغلب كود الـ data fetching في React و Angular services بيتكتب بـ async/await.', 'Most data-fetching code in React components and Angular services is written with async/await.'),
      t('الـ route handlers في Express و Next.js server actions كلها async functions.', 'Express route handlers and Next.js server actions are async functions.'),
      t('الـ scripts بتاعة الـ migrations والـ seeding في Node بتستخدم top-level await.', 'Node migration and seeding scripts use top-level await.'),
    ],
  },
];

export default lessons;
