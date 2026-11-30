import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-node',
    title: t('أسئلة إنترفيو: Node.js', 'Interview Questions: Node.js'),
    summary: t(
      'الـ event loop والـ libuv، blocking vs non-blocking، الـ streams والـ backpressure، الـ concurrency (cluster و worker threads)، الـ errors، والأداء.',
      'The event loop and libuv, blocking vs non-blocking, streams and backpressure, concurrency (cluster and worker threads), errors, and performance.',
    ),
    difficulty: 'intermediate',
    minutes: 30,
    group: t('الباك إند', 'Backend'),
    prerequisites: ['node', 'interview-prep-javascript'],
    objectives: [
      t('تشرح الـ event loop phases وترتيب الـ microtasks', 'Explain event loop phases and microtask ordering'),
      t('تكتشف الكود اللي بيعمل block للـ event loop وتصلحه', 'Spot and fix code that blocks the event loop'),
      t('تختار بين cluster و worker threads و child processes', 'Choose between cluster, worker threads and child processes'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'أي إنترفيو Node هيوصل لسؤال واحد بأشكال مختلفة: "Node single-threaded، إزاي بيخدم آلاف الـ requests؟ وإيه اللي يبوظ ده؟" لو تقدر ترسم الـ event loop وتقول إمتى الـ thread pool بيشتغل، وتدي مثال على حاجة بتعمل block، إنت في أمان. راجع [[node]] و [[interview-prep-javascript]].',
          'Every Node interview reaches one question in different shapes: "Node is single-threaded — how does it serve thousands of requests, and what breaks that?" If you can draw the event loop, say when the thread pool is used, and give an example of something that blocks, you are in good shape. Review [[node]] and [[interview-prep-javascript]].',
        ),
        table(
          [t('الموضوع', 'Topic'), t('سؤال نموذجي', 'Typical question')],
          ['Event loop', t('ترتيب `nextTick` و Promise و `setTimeout` و `setImmediate`', 'Order of `nextTick`, Promise, `setTimeout`, `setImmediate`')],
          ['libuv', t('إيه اللي بيروح الـ thread pool؟', 'What goes to the thread pool?')],
          ['Streams', t('إيه هو الـ backpressure؟', 'What is backpressure?')],
          ['Concurrency', 'cluster vs worker_threads vs child_process'],
          ['Errors', t('unhandled rejections، graceful shutdown', 'Unhandled rejections, graceful shutdown')],
        ),
        tip(
          'لما تتكلم عن الأداء، قول "قست الأول": `--cpu-prof`، `clinic.js`، أو `perf_hooks.monitorEventLoopDelay`. الـ interviewer عايز يشوف إنك مابتخمنش.',
          'When discussing performance, say "I measure first": `--cpu-prof`, `clinic.js`, or `perf_hooks.monitorEventLoopDelay`. The interviewer wants to see you do not guess.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('Node.js single-threaded؟ إزاي بيخدم آلاف الـ connections؟', 'Is Node.js single-threaded? How does it handle thousands of connections?'),
        a: t('الـ JavaScript بتاعك بيتنفذ على thread واحد (الـ main thread مع V8). لكن Node نفسه مش single-threaded: الـ I/O بتاع الـ network بيستخدم آليات الـ OS غير المتزامنة (epoll/kqueue/IOCP) عن طريق libuv، وعمليات زي `fs` و `dns.lookup` و `crypto.pbkdf2` و `zlib` بتروح الـ libuv thread pool (4 threads by default، `UV_THREADPOOL_SIZE`). الـ thread الرئيسي بيسجل الـ callback ويكمل؛ لما العملية تخلص الـ event loop بينفذ الـ callback. عشان كده ممتاز للـ I/O-bound workloads وضعيف في الـ CPU-bound لو مانقلتش الشغل.', 'Your JavaScript runs on one thread (the main thread with V8). But Node itself is not single-threaded: network I/O uses the OS async mechanisms (epoll/kqueue/IOCP) via libuv, and operations like `fs`, `dns.lookup`, `crypto.pbkdf2` and `zlib` go to the libuv thread pool (4 threads by default, `UV_THREADPOOL_SIZE`). The main thread registers a callback and moves on; when the operation completes, the event loop runs the callback. That is why it excels at I/O-bound workloads and struggles with CPU-bound work unless you offload it.'),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه `dns.lookup` ممكن يبقى bottleneck؟', 'Why can `dns.lookup` become a bottleneck?')],
        mistakes: [t('القول إن كل الـ I/O بيروح الـ thread pool — الـ network sockets لأ', 'Saying all I/O goes to the thread pool — network sockets do not')],
      },
      {
        q: t('إيه الـ output بتاع الكود ده؟ واشرح ليه.', 'What does this code print, and why?'),
        a: t('`sync` الأول (كود متزامن). بعدين الـ microtasks: queue الـ `process.nextTick` بتتفرغ قبل الـ Promise microtasks، فـ `nextTick` ثم `promise`. بعدها الـ event loop: `setTimeout(0)` و `setImmediate` من الـ main module ترتيبهم **مش مضمون** (بيعتمد على أداء الجهاز وقت دخول الـ loop). لكن جوا I/O callback، `setImmediate` دايمًا قبل الـ `setTimeout` لأن الـ check phase بتيجي بعد الـ poll مباشرة.', '`sync` first (synchronous code). Then microtasks: the `process.nextTick` queue drains before Promise microtasks, so `nextTick` then `promise`. Then the event loop: `setTimeout(0)` vs `setImmediate` from the main module is **not deterministic** (depends on timing when the loop starts). Inside an I/O callback, however, `setImmediate` always runs before `setTimeout` because the check phase directly follows the poll phase.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'javascript', code: `setTimeout(() => console.log('timeout'), 0);
setImmediate(() => console.log('immediate'));
Promise.resolve().then(() => console.log('promise'));
process.nextTick(() => console.log('nextTick'));
console.log('sync');
// sync, nextTick, promise, then timeout/immediate (order not guaranteed here)

require('fs').readFile(__filename, () => {
  setTimeout(() => console.log('timeout (io)'), 0);
  setImmediate(() => console.log('immediate (io)'));   // always first here
});` },
        followUps: [t('سمّي الـ event loop phases بالترتيب.', 'Name the event loop phases in order.')],
        mistakes: [t('`process.nextTick` recursive بيجوّع الـ I/O لأن الـ queue مابتخلصش', 'Recursive `process.nextTick` starves I/O because the queue never empties')],
      },
      {
        q: t('API بقى بطيء جدًا لكل المستخدمين لما واحد بيرفع ملف CSV كبير. إيه السبب المحتمل؟', 'An API becomes very slow for everyone when one user uploads a large CSV. What is the likely cause?'),
        a: t('الـ event loop متعمله block: حاجة CPU-bound متزامنة على الـ main thread — `JSON.parse` لـ payload ضخم، `fs.readFileSync`، parsing الـ CSV كله في الميموري، regex فيه catastrophic backtracking، أو `bcrypt.hashSync`. طول ما الـ loop مشغول مفيش أي request تاني بيتخدم. الحل: streaming parse (`fs.createReadStream` + csv parser) عشان الشغل يتقسم chunks، نقل الشغل التقيل لـ `worker_threads` أو queue (BullMQ) وworker منفصل، واستخدام الـ async APIs. وقيس بـ `monitorEventLoopDelay`.', 'The event loop is blocked: synchronous CPU-bound work on the main thread — `JSON.parse` of a huge payload, `fs.readFileSync`, parsing the whole CSV in memory, a regex with catastrophic backtracking, or `bcrypt.hashSync`. While the loop is busy no other request is served. Fix: streaming parse (`fs.createReadStream` + a CSV parser) so work is chunked, move heavy work to `worker_threads` or a queue (BullMQ) with a separate worker, and use async APIs. Measure with `monitorEventLoopDelay`.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'javascript', code: `const { monitorEventLoopDelay } = require('node:perf_hooks');
const h = monitorEventLoopDelay({ resolution: 20 });
h.enable();
setInterval(() => {
  console.log('p99 loop delay ms', (h.percentile(99) / 1e6).toFixed(1));
  h.reset();
}, 5000);` },
        mistakes: [t('تحويل الـ function لـ `async` وتفتكر كده مابقتش blocking — `async` مابيحولش CPU work لـ thread تاني', 'Marking the function `async` and believing it no longer blocks — `async` does not move CPU work to another thread')],
      },
      {
        q: t('إيه الفرق بين `cluster` و `worker_threads` و `child_process`؟', 'What is the difference between `cluster`, `worker_threads` and `child_process`?'),
        a: t('**cluster**: كذا process من نفس السيرفر بيشاركوا نفس الـ port — عشان تستغل كل الـ CPU cores للـ HTTP throughput. كل process معزول بميموري لوحده. (في الـ containers غالبًا بتعمل scale بعدد الـ containers بدل كده). **worker_threads**: threads جوا نفس الـ process، كل واحد له V8 isolate و event loop، وتقدر تشارك ميموري بـ `SharedArrayBuffer` — للشغل الـ CPU-heavy (image processing، hashing، parsing). **child_process**: تشغل برنامج خارجي (`ffmpeg`، script بايثون) بـ `spawn`/`exec`، أو `fork` لـ Node script بقناة IPC.', '**cluster**: multiple processes of the same server sharing one port — to use all CPU cores for HTTP throughput. Each process has isolated memory. (In containers you usually scale by container count instead.) **worker_threads**: threads within one process, each with its own V8 isolate and event loop, able to share memory via `SharedArrayBuffer` — for CPU-heavy work (image processing, hashing, parsing). **child_process**: run an external program (`ffmpeg`, a Python script) via `spawn`/`exec`, or `fork` a Node script with an IPC channel.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'javascript', code: `// main.js
const { Worker } = require('node:worker_threads');
function runHeavy(data) {
  return new Promise((resolve, reject) => {
    const w = new Worker('./heavy.js', { workerData: data });
    w.once('message', resolve);
    w.once('error', reject);
  });
}

// heavy.js
const { parentPort, workerData } = require('node:worker_threads');
parentPort.postMessage(expensiveComputation(workerData));` },
        followUps: [t('ليه تستخدم worker pool (زي Piscina) بدل worker جديد لكل task؟', 'Why use a worker pool (like Piscina) instead of a new worker per task?')],
      },
      {
        q: t('إيه هي الـ Streams؟ وإيه هو الـ backpressure؟', 'What are Streams, and what is backpressure?'),
        a: t('الـ Stream بيعالج الداتا chunks بدل ما يحملها كلها في الميموري: Readable و Writable و Duplex و Transform. الـ backpressure لما الـ producer أسرع من الـ consumer (قراءة disk سريعة والكتابة لـ client بطيء): `writable.write()` بيرجع `false` لما الـ buffer يعدي `highWaterMark`، والمفروض توقف القراءة لحد event `drain`. `pipeline()` من `node:stream/promises` بيعمل ده لوحده، وكمان بيعمل cleanup و error propagation صح — بعكس `.pipe()` اللي مابيقفلش الـ streams لو حصل error.', 'A Stream processes data in chunks instead of loading it all into memory: Readable, Writable, Duplex and Transform. Backpressure happens when the producer is faster than the consumer (fast disk read, slow client): `writable.write()` returns `false` once the buffer passes `highWaterMark`, and you should pause reading until the `drain` event. `pipeline()` from `node:stream/promises` handles this automatically, plus proper cleanup and error propagation — unlike `.pipe()`, which does not close streams on error.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'javascript', code: `const { pipeline } = require('node:stream/promises');
const fs = require('node:fs');
const zlib = require('node:zlib');

app.get('/export', async (req, res) => {
  res.setHeader('Content-Encoding', 'gzip');
  try {
    await pipeline(fs.createReadStream('big.csv'), zlib.createGzip(), res);
  } catch (err) {
    req.log.error(err); // client disconnects end up here too
  }
});` },
        mistakes: [t('`fs.readFile` لملف 2GB ثم `res.send` — الميموري بتنفجر', '`fs.readFile` of a 2GB file then `res.send` — memory blows up')],
      },
      {
        q: t('إزاي تتعامل مع الـ errors في Node؟ وإيه اللي يحصل مع unhandled rejection؟', 'How do you handle errors in Node, and what happens on an unhandled rejection?'),
        a: t('فيه نوعين: **operational** (network timeout، input غلط، DB مش متاح) — اتعامل معاها وارجع response مناسب أو retry. و **programmer errors** (bug، undefined) — الأمان إنك تعمل crash وتعمل restart. من Node 15، الـ unhandled rejection بيوقف الـ process by default (`--unhandled-rejections=throw`). `process.on("uncaughtException")` للـ logging وبعدين exit — مش عشان تكمل كأن مفيش حاجة، لأن الـ state ممكن يكون بايظ. ولازم graceful shutdown: على `SIGTERM` وقف استقبال connections، خلّص اللي شغال، اقفل الـ DB pool، وبعدين exit.', 'There are two kinds: **operational** errors (network timeout, bad input, DB unavailable) — handle them and return a suitable response or retry. And **programmer errors** (bugs, undefined) — the safe move is to crash and restart. Since Node 15, an unhandled rejection terminates the process by default (`--unhandled-rejections=throw`). `process.on("uncaughtException")` is for logging then exiting — not for continuing as if nothing happened, since state may be corrupt. And you need graceful shutdown: on `SIGTERM` stop accepting connections, finish in-flight work, close the DB pool, then exit.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'javascript', code: `const server = app.listen(3000);
process.on('SIGTERM', () => {
  server.close(async () => {          // stop accepting, wait for in-flight
    await db.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref(); // hard deadline
});` },
        mistakes: [t('`try/catch` حوالين `setTimeout` أو callback وتفتكر إنه هيمسك الـ error جواه', 'Wrapping `setTimeout` or a callback in `try/catch` expecting it to catch errors thrown inside')],
      },
      {
        q: t('إيه الفرق بين CommonJS و ES Modules في Node؟', 'What is the difference between CommonJS and ES Modules in Node?'),
        a: t('CJS: `require`/`module.exports`، synchronous، الـ exports نسخة وقت الـ require، و `__dirname` متاح. ESM: `import`/`export`، static analysis (tree-shaking)، live bindings، top-level `await`، و `import.meta.dirname` (Node 20.11+). بتختار بـ `"type": "module"` في `package.json` أو امتداد `.mjs`/`.cjs`. ESM يقدر يعمل import لـ CJS. والعكس: من Node 22 (وبقى stable في 20.19/22.12+) `require()` لـ ESM بقى مسموح طالما مفيهوش top-level await.', 'CJS: `require`/`module.exports`, synchronous, exports are a snapshot at require time, and `__dirname` is available. ESM: `import`/`export`, static analysis (tree-shaking), live bindings, top-level `await`, and `import.meta.dirname` (Node 20.11+). You choose via `"type": "module"` in `package.json` or `.mjs`/`.cjs` extensions. ESM can import CJS. The reverse: since Node 22 (unflagged in 20.19/22.12+) `require()` of ESM is allowed as long as it has no top-level await.'),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه هو الـ dual package hazard؟', 'What is the dual package hazard?')],
      },
      {
        q: t('ميموري السيرفر بتزيد باستمرار لحد ما يعمل crash. هتدور على إيه؟', 'Server memory grows steadily until it crashes. What do you look for?'),
        a: t('Memory leak: references فاضلة ماسكة objects. أشهر الأسباب: cache في `Map` global من غير حد أو TTL، event listeners بتتضاف مع كل request ومابتتشالش (وتحذير `MaxListenersExceededWarning`)، closures ماسكة objects كبيرة، timers (`setInterval`) مابتتمسحش، أو تخزين الـ request objects في array. الأدوات: خد heap snapshots على فترات (`--inspect` + Chrome DevTools أو `v8.writeHeapSnapshot()`) وقارن مين بيكبر. الحل: LRU cache بحد (`lru-cache`)، `once` أو `removeListener`، `WeakMap` لـ metadata مربوطة بـ object.', 'A memory leak: lingering references holding objects. Common causes: an unbounded global `Map` cache without limits or TTL, event listeners added per request and never removed (plus a `MaxListenersExceededWarning`), closures retaining large objects, uncleared `setInterval` timers, or storing request objects in an array. Tools: take heap snapshots over time (`--inspect` + Chrome DevTools or `v8.writeHeapSnapshot()`) and compare what grows. Fixes: a bounded LRU cache (`lru-cache`), `once` or `removeListener`, `WeakMap` for metadata tied to an object.'),
        level: 'advanced',
        kind: 'debugging',
        code: { lang: 'javascript', code: `// Leak: grows forever
const cache = new Map();
app.get('/user/:id', async (req, res) => {
  if (!cache.has(req.params.id)) cache.set(req.params.id, await loadUser(req.params.id));
  res.json(cache.get(req.params.id));
});

// Fix: bounded + TTL
const { LRUCache } = require('lru-cache');
const users = new LRUCache({ max: 5000, ttl: 60_000 });` },
        mistakes: [t('زيادة `--max-old-space-size` كحل — بيأجل الـ crash بس', 'Raising `--max-old-space-size` as the fix — it only delays the crash')],
      },
      {
        q: t('إزاي تأمن تطبيق Node في الـ production؟', 'How do you secure a Node application in production?'),
        a: t('1) الـ dependencies: `npm audit`، lockfile، Dependabot/Renovate، وقلل الـ packages (supply-chain attacks). 2) الـ input: validation بـ schema (zod)، و parameterized queries ضد SQL/NoSQL injection. 3) الـ secrets في env/secret manager مش في الكود. 4) HTTP: `helmet` للـ headers، rate limiting، حد لحجم الـ body، CORS محدد. 5) ماتستخدمش `eval` أو `child_process.exec` بـ input من المستخدم (command injection) — `execFile` بـ args. 6) شغّل بـ user مش root، و Node LTS متحدث. 7) Node 20+ فيه Permission Model (`--permission`) لتقييد الـ fs و child processes.', '1) Dependencies: `npm audit`, a lockfile, Dependabot/Renovate, and fewer packages (supply-chain attacks). 2) Input: schema validation (zod) and parameterized queries against SQL/NoSQL injection. 3) Secrets in env/a secret manager, not in code. 4) HTTP: `helmet` for headers, rate limiting, body size limits, a specific CORS policy. 5) Never `eval` or `child_process.exec` with user input (command injection) — use `execFile` with args. 6) Run as a non-root user on a current Node LTS. 7) Node 20+ has a Permission Model (`--permission`) to restrict fs and child processes.'),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إيه هو الـ prototype pollution؟', 'What is prototype pollution?')],
      },
      {
        q: t('اكتب function بتعمل retry لـ async operation مع exponential backoff.', 'Write a function that retries an async operation with exponential backoff.'),
        a: t('الفكرة: حاول، ولو فشل استنى `base * 2^attempt` مع jitter عشوائي (عشان الـ clients ماترجعش كلها في نفس اللحظة — thundering herd)، ووقف بعد عدد محاولات. Retry بس على الـ errors المؤقتة (timeouts، 503) مش على 400. ولازم الـ operation تكون idempotent.', 'Idea: try, and on failure wait `base * 2^attempt` plus random jitter (so clients do not retry in lockstep — the thundering herd), stopping after a max number of attempts. Retry only transient errors (timeouts, 503), not 400s. And the operation must be idempotent.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `import { setTimeout as sleep } from 'node:timers/promises';

export async function retry<T>(
  fn: () => Promise<T>,
  { attempts = 5, baseMs = 100, isRetryable = (_e: unknown) => true } = {},
): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i >= attempts - 1 || !isRetryable(err)) throw err;
      const delay = baseMs * 2 ** i;
      await sleep(delay / 2 + Math.random() * delay / 2); // jitter
    }
  }
}` },
        mistakes: [t('retry لـ POST مش idempotent (زي الدفع) من غير idempotency key', 'Retrying a non-idempotent POST (like a payment) without an idempotency key')],
      },
    ],
    related: ['node', 'interview-prep-javascript', 'interview-prep-express', 'interview-prep-nestjs'],
    realWorld: [
      t('أغلب حوادث Node في الـ production: event loop متعمله block بـ JSON ضخم أو regex، memory leak من cache مالوش حد، أو process بيقع من unhandled rejection.', 'Most Node production incidents: an event loop blocked by huge JSON or a regex, a memory leak from an unbounded cache, or a process dying from an unhandled rejection.'),
    ],
  },
];
export default lessons;
