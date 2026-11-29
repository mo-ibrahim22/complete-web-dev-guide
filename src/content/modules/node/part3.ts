import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── node-events
  {
    id: 'node-events',
    title: t('الـ Events و EventEmitter', 'Events and EventEmitter'),
    summary: t(
      'الـ pattern اللي Node كله مبني عليه: إزاي تعمل emit و listen، الـ error event، الـ memory leaks، و `events.once` مع async/await.',
      'The pattern all of Node is built on: emitting and listening, the error event, listener leaks, and `events.once` with async/await.',
    ),
    difficulty: 'beginner',
    minutes: 14,
    prerequisites: ['node-modules', 'node-event-loop'],
    objectives: [
      t('تستخدم `on` و `once` و `emit` و `off` صح', 'Use `on`, `once`, `emit` and `off` correctly'),
      t('تفهم إن الـ listeners بتتنفذ synchronously بالترتيب', 'Understand that listeners run synchronously, in order'),
      t('تتعامل مع الـ `error` event من غير ما الـ process يقع', 'Handle the `error` event without crashing the process'),
      t('تعمل class بتورث من EventEmitter وتمنع الـ listener leaks', 'Build a class that extends EventEmitter and avoid listener leaks'),
    ],
    sections: [
      sec('what', t('يعني إيه EventEmitter؟', 'What is an EventEmitter?'), [
        p(
          "بص، الـ EventEmitter هو تطبيق للـ Observer pattern: object بيقول \"حصل كذا\" (emit)، وأي حد مهتم يكون مسجل function (listener) تتنفذ لما ده يحصل. زي جرس المطعم: الكاشير بيضرب الجرس لما الأوردر يجهز، واللي مستني بس هو اللي بيقوم.",
          'An EventEmitter implements the Observer pattern: an object announces "something happened" (emit), and anyone interested registers a function (listener) that runs when it does. Like a restaurant buzzer: the cashier rings it when an order is ready and only the people waiting react.',
        ),
        p(
          "تقريبا كل حاجة في Node بتورث منه: `http.Server` بيعمل emit لـ `request`، الـ streams بتعمل `data` و `end`، و `process` نفسه بيعمل `exit` و `SIGTERM`. فلو فهمت EventEmitter هتفهم نص الـ APIs بتاعة Node.",
          'Almost everything in Node extends it: `http.Server` emits `request`, streams emit `data` and `end`, and `process` itself emits `exit` and `SIGTERM`. Understand EventEmitter and you understand half of Node\'s APIs.',
        ),
        code('javascript', `
          import { EventEmitter } from 'node:events';

          const orders = new EventEmitter();

          orders.on('ready', (order) => console.log('Notify customer', order.id));
          orders.once('ready', () => console.log('First order of the day!'));

          console.log('before emit');
          orders.emit('ready', { id: 1 });
          orders.emit('ready', { id: 2 });
          console.log('after emit');
        `, {
          notes: [
            [5, '`on` بيسجل listener يفضل شغال لحد ما تشيله.', '`on` registers a listener that stays until removed.'],
            [6, '`once` بيتشال أوتوماتيك بعد أول مرة.', '`once` is removed automatically after the first call.'],
            [9, '`emit` بينادي الـ listeners **synchronously** — مش بيستنى event loop.', '`emit` calls listeners **synchronously** — no event-loop hop.'],
          ],
          output: `
            before emit
            Notify customer 1
            First order of the day!
            Notify customer 2
            after emit
          `,
        }),
        warn(
          "خلي بالك: الـ `emit` synchronous. لو listener عمل شغل تقيل هيعطّل اللي عمل emit وكل الـ event loop. لو عايز تأجل استخدم `setImmediate` جوه الـ listener.",
          'Careful: `emit` is synchronous. A heavy listener blocks the emitter and the whole event loop. Defer with `setImmediate` inside the listener if needed.',
        ),
      ]),
      sec('custom-class', t('تعمل class بتعمل emit', 'Building a class that emits'), [
        p(
          "الاستخدام الحقيقي إنك تورث من EventEmitter عشان الـ class بتاعتك تبلغ عن حاجات بتحصل جواها من غير ما تعرف مين بيسمع. ده بيقلل الـ coupling.",
          'The real use is extending EventEmitter so your class reports what happens inside it without knowing who listens. That reduces coupling.',
        ),
        code('javascript', `
          import { EventEmitter } from 'node:events';

          class Uploader extends EventEmitter {
            async upload(files) {
              this.emit('start', files.length);
              for (const [i, f] of files.entries()) {
                await new Promise((r) => setTimeout(r, 50));
                this.emit('progress', { file: f, percent: Math.round(((i + 1) / files.length) * 100) });
              }
              this.emit('done');
            }
          }

          const up = new Uploader();
          up.on('start', (n) => console.log('uploading', n, 'files'));
          up.on('progress', ({ file, percent }) => console.log(file, percent + '%'));
          up.on('done', () => console.log('all done'));
          await up.upload(['a.png', 'b.png']);
        `, {
          notes: [
            [3, 'الـ class بقت تقدر تعمل `on`/`emit` زي أي emitter.', 'The class can now `on`/`emit` like any emitter.'],
            [8, 'الـ Uploader مايعرفش مين بيعرض الـ progress — UI ولا log ولا WebSocket.', 'The Uploader does not know who displays progress — UI, log or WebSocket.'],
          ],
          output: `
            uploading 2 files
            a.png 50%
            b.png 100%
            all done
          `,
        }),
      ]),
      sec('error-event', t('الـ error event الخاص', 'The special error event'), [
        p(
          "الـ event اللي اسمه `error` ليه معاملة خاصة: لو عملت `emit('error', err)` ومافيش ولا listener عليه، Node بيعمل **throw** للـ error، ولو محدش مسكه الـ process بيقع. ده مقصود عشان الأخطاء ماتتبلعش في صمت.",
          'The `error` event is special: if you `emit(\'error\', err)` with no listener attached, Node **throws** it, and if nothing catches it the process crashes. This is deliberate so errors are never silently swallowed.',
        ),
        code('javascript', `
          import { EventEmitter } from 'node:events';
          const e = new EventEmitter();

          e.on('error', (err) => console.error('handled:', err.message));
          e.emit('error', new Error('disk full'));

          const bare = new EventEmitter();
          try {
            bare.emit('error', new Error('nobody listens'));
          } catch (err) {
            console.log('thrown:', err.message);
          }
        `, {
          output: `
            handled: disk full
            thrown: nobody listens
          `,
        }),
        mistake(
          "إنك تستخدم stream أو socket من غير `.on('error', ...)`. أول ECONNRESET هيوقع السيرفر كله.",
          'Using a stream or socket without `.on(\'error\', ...)`. The first ECONNRESET takes the whole server down.',
        ),
      ]),
      sec('async', t('Events مع async/await', 'Events with async/await'), [
        p(
          "`events.once(emitter, name)` بترجع Promise بتتحل أول ما الـ event يحصل (وبتعمل reject لو حصل `error`). و `events.on` بترجع async iterator تلف عليه بـ `for await`.",
          '`events.once(emitter, name)` returns a Promise resolved on the first occurrence (and rejected on `error`). `events.on` returns an async iterator you consume with `for await`.',
        ),
        code('javascript', `
          import { once, on, EventEmitter } from 'node:events';
          import { createServer } from 'node:http';

          const server = createServer((req, res) => res.end('ok'));
          server.listen(3000);
          await once(server, 'listening');
          console.log('server ready on 3000');

          const ticker = new EventEmitter();
          setTimeout(() => { ticker.emit('tick', 1); ticker.emit('tick', 2); }, 10);
          const ac = new AbortController();
          setTimeout(() => ac.abort(), 50);
          try {
            for await (const [n] of on(ticker, 'tick', { signal: ac.signal })) console.log('tick', n);
          } catch (err) {
            if (err.name !== 'AbortError') throw err;
          }
          server.close();
        `, {
          notes: [
            [6, 'بدل callback، بنستنى الـ event كـ Promise.', 'Instead of a callback, await the event as a Promise.'],
            [14, 'كل قيمة بتيجي array من الـ arguments بتاعة الـ emit.', 'Each value is an array of the emit arguments.'],
          ],
          output: `
            server ready on 3000
            tick 1
            tick 2
          `,
        }),
      ]),
      sec('leaks', t('الـ listener leaks', 'Listener leaks'), [
        p(
          "لو كل request بيعمل `on` على emitter عايش طول عمر التطبيق ومش بيعمل `off`، الـ listeners بتتراكم والـ closures بتمسك memory. Node بيحذرك لما تعدي 10 listeners على نفس الـ event: `MaxListenersExceededWarning`.",
          'If every request calls `on` on a long-lived emitter and never calls `off`, listeners pile up and their closures hold memory. Node warns past 10 listeners per event: `MaxListenersExceededWarning`.',
        ),
        code('javascript', `
          // BAD: one listener per request, never removed
          app.get('/live', (req, res) => {
            bus.on('price', (p) => res.write(JSON.stringify(p) + '\\n'));
          });

          // GOOD: remove when the client disconnects
          app.get('/live', (req, res) => {
            const onPrice = (p) => res.write(JSON.stringify(p) + '\\n');
            bus.on('price', onPrice);
            req.on('close', () => bus.off('price', onPrice));
          });
        `, {
          notes: [[9, 'لازم reference لنفس الـ function عشان `off` تشتغل.', 'You need a reference to the same function for `off` to work.']],
        }),
        tip(
          "ماتعملش `setMaxListeners(0)` عشان تسكّت التحذير — ده غالبا leak حقيقي. صلّح السبب.",
          'Do not silence the warning with `setMaxListeners(0)` — it usually signals a real leak. Fix the cause.',
        ),
      ]),
      sec('compare', t('EventEmitter مقابل Promises والـ callbacks', 'EventEmitter vs Promises and callbacks'), [
        table(
          [t('الأداة', 'Tool'), t('عدد النتايج', 'Results'), t('مثال', 'Example')],
          ['Callback', t('واحدة', 'One'), '`fs.readFile(cb)`'],
          ['Promise', t('واحدة', 'One'), '`await readFile()`'],
          ['EventEmitter', t('كتير على مدار الوقت', 'Many over time'), '`server.on(\'request\')`'],
          ['Async iterator / Stream', t('كتير مع backpressure', 'Many with backpressure'), '`for await (chunk of stream)`'],
        ),
        best(
          "استخدم EventEmitter للحاجات اللي بتتكرر ومش مرتبطة بطلب واحد. لو هي نتيجة واحدة، Promise أوضح.",
          'Use EventEmitter for recurring things not tied to one call. For a single result, a Promise is clearer.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي بيحصل لو عملت `emit(\'error\')` ومافيش listener؟', 'What happens on `emit(\'error\')` with no listener?'),
        options: [t('مفيش حاجة', 'Nothing'), t('الـ error بيتعمله throw', 'The error is thrown'), t('بيتطبع warning بس', 'Only a warning is printed'), t('بيتأجل للـ tick الجاي', 'It is deferred to the next tick')],
        answer: 1,
        explanation: t('ده سلوك خاص بالـ `error` event عشان الأخطاء ماتضيعش.', 'That is special behavior of the `error` event so errors are not lost.'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ listeners بتتنفذ إمتى بعد `emit`؟', 'When do listeners run after `emit`?'),
        options: [t('فورا وبالترتيب، synchronously', 'Immediately, in order, synchronously'), t('في الـ microtask queue', 'In the microtask queue'), t('في الـ check phase', 'In the check phase'), t('بترتيب عشوائي', 'In random order')],
        answer: 0,
        explanation: t('`emit` بيلف على الـ listeners وينادي كل واحد قبل ما يرجع.', '`emit` loops over listeners and calls each before returning.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `bus.off(\'x\', () => {...})` مابيشيلش الـ listener؟', 'Why does `bus.off(\'x\', () => {...})` not remove the listener?'),
        options: [t('عشان off deprecated', 'off is deprecated'), t('عشان دي function جديدة مش نفس الـ reference', 'It is a new function, not the same reference'), t('عشان لازم removeAll', 'You must use removeAll'), t('عشان arrow functions مش مسموحة', 'Arrow functions are not allowed')],
        answer: 1,
        explanation: t('المقارنة بالـ reference؛ لازم تحتفظ بالـ function في variable.', 'Comparison is by reference; keep the function in a variable.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Job queue بيعمل emit', 'An emitting job queue'),
        difficulty: 'intermediate',
        requirements: [
          t('class `Queue extends EventEmitter` فيها `add(fn)` بتشغل الـ jobs واحد ورا التاني', 'A `Queue extends EventEmitter` class with `add(fn)` running jobs one at a time'),
          t('تعمل emit لـ `success` بالنتيجة و `failed` بالـ error و `drain` لما تفضى', 'Emit `success` with the result, `failed` with the error and `drain` when empty'),
          t('error في job مايوقفش الـ queue', 'A failing job must not stop the queue'),
        ],
        hints: [t('خلي flag `running` وشغّل loop بـ `while`', 'Keep a `running` flag and process with a `while` loop')],
        solution: {
          lang: 'javascript',
          code: `import { EventEmitter } from 'node:events';

export class Queue extends EventEmitter {
  #jobs = [];
  #running = false;

  add(fn) {
    this.#jobs.push(fn);
    if (!this.#running) this.#run();
  }

  async #run() {
    this.#running = true;
    while (this.#jobs.length) {
      const job = this.#jobs.shift();
      try {
        this.emit('success', await job());
      } catch (err) {
        this.emit('failed', err);
      }
    }
    this.#running = false;
    this.emit('drain');
  }
}`,
        },
        explanation: t(
          'استخدمنا `failed` مش `error` عشان لو محدش سامع مايعملش throw ويوقع الـ process. الـ try/catch حوالين كل job بيخلي الـ queue تكمل.',
          'We used `failed` rather than `error` so a missing listener does not throw and crash the process. The per-job try/catch keeps the queue going.',
        ),
      },
    ],
    interview: [
      {
        q: t('هل EventEmitter asynchronous؟', 'Is EventEmitter asynchronous?'),
        a: t(
          'لأ. `emit` بينادي كل الـ listeners synchronously بترتيب التسجيل. الحاجة الـ async بتيجي من مصدر الـ event (socket، timer)، مش من EventEmitter نفسه.',
          'No. `emit` calls every listener synchronously in registration order. The asynchrony comes from the event source (a socket, a timer), not from EventEmitter itself.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تخلي listener يشتغل async؟', 'How do you make a listener run asynchronously?')],
      },
      {
        q: t('ظهر `MaxListenersExceededWarning` في production. تعمل إيه؟', '`MaxListenersExceededWarning` shows up in production. What do you do?'),
        a: t(
          'ده غالبا leak: حد بيسجل listener جديد في كل request ومش بيشيله. شغّل بـ `--trace-warnings` عشان تشوف الـ stack، وصلّح بإنك تعمل `off` في `close`/`finally` أو تستخدم `once` أو `AbortSignal`. رفع الـ limit حل مؤقت بس لو فعلا محتاج أكتر من 10.',
          'Usually a leak: something registers a new listener per request and never removes it. Run with `--trace-warnings` to get the stack, then fix by calling `off` on `close`/`finally`, using `once`, or an `AbortSignal`. Raising the limit is only valid when you genuinely need more than 10.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['node-buffers-streams', 'node-http', 'patterns'],
    realWorld: [
      t('Socket.IO و ws مبنيين على EventEmitter: `socket.on(\'message\')`.', 'Socket.IO and ws are built on EventEmitter: `socket.on(\'message\')`.'),
      t('Mongoose بيعمل emit لـ `connected` و `disconnected` على الـ connection عشان تعمل monitoring.', 'Mongoose emits `connected` and `disconnected` on the connection for monitoring.'),
    ],
  },

  // ─────────────────────────────────────────────── node-buffers-streams
  {
    id: 'node-buffers-streams',
    title: t('الـ Buffers والـ Streams', 'Buffers and Streams'),
    summary: t(
      'إزاي Node بيتعامل مع البيانات الـ binary، وليه الـ streams بتخليك تعالج ملفات بالـ GB بذاكرة MB، ومعنى الـ backpressure و `pipeline`.',
      'How Node handles binary data, why streams let you process GB files with MB of memory, and what backpressure and `pipeline` mean.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['node-events', 'node-fs-path'],
    objectives: [
      t('تتعامل مع Buffer وتحوله من وإلى string بـ encodings مختلفة', 'Work with Buffers and convert them to/from strings with different encodings'),
      t('تفرق بين الأنواع الأربعة: Readable و Writable و Duplex و Transform', 'Distinguish the four stream types: Readable, Writable, Duplex, Transform'),
      t('تفهم الـ backpressure وتستخدم `pipeline` بدل `pipe`', 'Understand backpressure and use `pipeline` instead of `pipe`'),
      t('تكتب Transform stream بتاعك', 'Write your own Transform stream'),
    ],
    sections: [
      sec('buffers', t('الـ Buffer: bytes خام', 'Buffer: raw bytes'), [
        p(
          "الـ JavaScript أصلا معمولة للـ strings، بس السيرفر بيتعامل مع bytes: ملفات صور، TCP packets، hashes. الـ `Buffer` هو chunk ثابت الحجم من الـ memory خارج الـ V8 heap، وهو subclass من `Uint8Array`.",
          'JavaScript was designed around strings, but servers deal with bytes: image files, TCP packets, hashes. A `Buffer` is a fixed-size chunk of memory outside the V8 heap and a subclass of `Uint8Array`.',
        ),
        code('javascript', `
          const b = Buffer.from('سلام Hi', 'utf8');
          console.log(b.length);
          console.log(b);
          console.log(b.toString('hex').slice(0, 8));
          console.log(b.toString('base64'));
          console.log(Buffer.from('SGk=', 'base64').toString());

          const zeroed = Buffer.alloc(4);
          zeroed.writeUInt32BE(258);
          console.log(zeroed);
        `, {
          notes: [
            [2, 'الطول بالـ bytes مش بالحروف: كل حرف عربي = 2 bytes في UTF-8.', 'Length is in bytes, not characters: each Arabic letter is 2 bytes in UTF-8.'],
            [8, '`alloc` بيصفّر الـ memory. `allocUnsafe` أسرع بس ممكن يكون فيه بيانات قديمة.', '`alloc` zero-fills. `allocUnsafe` is faster but may contain old data.'],
          ],
          output: `
            11
            <Buffer d8 b3 d9 84 d8 a7 d9 85 20 48 69>
            d8b3d984
            2LPZhNin2YUgSGk=
            Hi
            <Buffer 00 00 01 02>
          `,
        }),
        mistake(
          "إنك تعمل `chunk.toString()` لكل chunk لوحده وتجمعهم. حرف UTF-8 ممكن يتقسم بين chunkين فيطلع `�`. استخدم `setEncoding('utf8')` على الـ stream أو `StringDecoder`.",
          'Calling `chunk.toString()` on each chunk separately and concatenating. A UTF-8 character may be split across two chunks, producing `�`. Use `setEncoding(\'utf8\')` on the stream or a `StringDecoder`.',
        ),
      ]),
      sec('why-streams', t('ليه Streams؟', 'Why streams?'), [
        p(
          "تخيل عايز تبعت ملف فيديو 2GB للـ user. `readFile` هيحمّل الـ 2GB كلهم في الـ RAM الأول، ولو 10 users طلبوه في نفس الوقت = 20GB. الـ stream بيقرا chunk (64KB افتراضي للملفات)، يبعته، وبعدين اللي بعده. الذاكرة ثابتة مهما كان حجم الملف، والـ user بيبتدي يستلم فورا.",
          'Imagine sending a 2GB video. `readFile` loads all 2GB into RAM first; ten concurrent users means 20GB. A stream reads a chunk (64KB by default for files), sends it, then the next. Memory stays flat regardless of file size and the user starts receiving immediately.',
        ),
        code('javascript', `
          import { createReadStream } from 'node:fs';
          import { createServer } from 'node:http';
          import { pipeline } from 'node:stream/promises';

          createServer(async (req, res) => {
            res.setHeader('Content-Type', 'video/mp4');
            try {
              await pipeline(createReadStream('./movie.mp4'), res);
            } catch (err) {
              console.error('stream failed:', err.code);
            }
          }).listen(3000);
        `, {
          notes: [[8, '`pipeline` بيوصل الـ streams، بيحترم الـ backpressure، وبيقفل كل حاجة لو حصل error.', '`pipeline` connects streams, respects backpressure and destroys everything on error.']],
        }),
        table(
          [t('النوع', 'Type'), t('بيعمل إيه', 'Does'), t('أمثلة', 'Examples')],
          ['Readable', t('مصدر بيانات', 'A data source'), '`fs.createReadStream`, `req` (server), `process.stdin`'],
          ['Writable', t('وجهة بيانات', 'A data destination'), '`fs.createWriteStream`, `res` (server), `process.stdout`'],
          ['Duplex', t('الاتنين مستقلين', 'Both, independently'), '`net.Socket`'],
          ['Transform', t('Duplex بيحوّل اللي داخل', 'Duplex that transforms input'), '`zlib.createGzip()`, `crypto.createHash` (as stream)'],
        ),
      ]),
      sec('backpressure', t('الـ Backpressure', 'Backpressure'), [
        p(
          "لو بتقرا من disk سريع وبتكتب لـ client على نت بطيء، البيانات هتتكوم في الـ memory. الـ backpressure هو آلية \"استنى شوية\": `writable.write()` بترجع `false` لما الـ buffer الداخلي يعدي `highWaterMark`، فالمفروض توقف قراية لحد ما يحصل `drain`.",
          'If you read from a fast disk and write to a client on a slow network, data piles up in memory. Backpressure is the "wait a bit" mechanism: `writable.write()` returns `false` when the internal buffer exceeds `highWaterMark`, so you should pause reading until `drain`.',
        ),
        diagram(`
          flowchart LR
            R["Readable: fs file"] -->|"chunk"| T["Transform: gzip"]
            T -->|"chunk"| W["Writable: HTTP response"]
            W -. "write() returned false: pause" .-> T
            T -. "pause" .-> R
            W -. "drain event: resume" .-> R
        `, t('الـ pipeline بيوقف المصدر لما الوجهة تتملي ويكمّل بعد `drain`.', 'The pipeline pauses the source when the destination is full and resumes on `drain`.')),
        p(
          "الخبر الحلو: `pipeline` و `for await` بيعملوا ده لوحدهم. المشكلة بتحصل لما تكتب بإيدك في loop من غير ما تبص على قيمة `write()`.",
          'The good news: `pipeline` and `for await` handle it for you. The problem arises when you write manually in a loop and ignore the return value of `write()`.',
        ),
        code('javascript', `
          import { createWriteStream } from 'node:fs';
          import { once } from 'node:events';

          const out = createWriteStream('big.txt');
          for (let i = 0; i < 1_000_000; i++) {
            if (!out.write('line ' + i + '\\n')) {
              await once(out, 'drain');
            }
          }
          out.end();
          await once(out, 'finish');
          console.log('written');
        `, {
          notes: [[6, 'لما `write` ترجع false بنستنى `drain` بدل ما نكوّم مليون string في الـ memory.', 'When `write` returns false we await `drain` instead of buffering a million strings.']],
          output: 'written',
        }),
        mistake(
          "استخدام `a.pipe(b)` في كود جديد. `pipe` مابيعملش forward للـ errors ومابيقفلش الـ source لو الـ destination وقع، فبيحصل file descriptor leak. استخدم `pipeline`.",
          'Using `a.pipe(b)` in new code. `pipe` does not forward errors nor destroy the source if the destination fails, leaking file descriptors. Use `pipeline`.',
        ),
      ]),
      sec('transform', t('تكتب Transform stream', 'Writing a Transform stream'), [
        p(
          "مثال عملي: ملف CSV ضخم عايز تحوله لـ NDJSON (سطر JSON لكل row) وتضغطه، من غير ما تحمّله في الذاكرة.",
          'A practical example: convert a huge CSV into NDJSON (one JSON line per row) and gzip it, without loading it into memory.',
        ),
        code('javascript', `
          import { createReadStream, createWriteStream } from 'node:fs';
          import { Transform } from 'node:stream';
          import { pipeline } from 'node:stream/promises';
          import { createGzip } from 'node:zlib';

          function csvToNdjson() {
            let leftover = '';
            let headers;
            return new Transform({
              transform(chunk, _enc, cb) {
                const lines = (leftover + chunk).split('\\n');
                leftover = lines.pop();
                for (const line of lines) {
                  const cells = line.split(',');
                  if (!headers) { headers = cells; continue; }
                  this.push(JSON.stringify(Object.fromEntries(headers.map((h, i) => [h, cells[i]]))) + '\\n');
                }
                cb();
              },
              flush(cb) {
                if (leftover && headers) {
                  const cells = leftover.split(',');
                  this.push(JSON.stringify(Object.fromEntries(headers.map((h, i) => [h, cells[i]]))) + '\\n');
                }
                cb();
              },
            });
          }

          await pipeline(
            createReadStream('users.csv', 'utf8'),
            csvToNdjson(),
            createGzip(),
            createWriteStream('users.ndjson.gz'),
          );
          console.log('done');
        `, {
          notes: [
            [12, 'آخر سطر ممكن يكون ناقص (الـ chunk اتقطع في نصه)، فبنحتفظ بيه للـ chunk الجاي.', 'The last line may be incomplete (the chunk was cut mid-line), so we keep it for the next chunk.'],
            [17, '`this.push` بيبعت بيانات للـ stream اللي بعده.', '`this.push` sends data to the next stream.'],
            [19, 'لازم تنادي `cb()` وإلا الـ stream هيقف.', 'You must call `cb()` or the stream stalls.'],
            [21, '`flush` بيتنادى قبل النهاية عشان تطلّع أي بيانات فاضلة.', '`flush` runs before the end so you can emit any remaining data.'],
          ],
          output: 'done',
        }),
        info(
          "الـ CSV parser ده تعليمي (مابيدعمش quotes جوه القيم). في production استخدم مكتبة زي `csv-parse` اللي هي نفسها Transform stream.",
          'This CSV parser is educational (it does not handle quoted values). In production use a library like `csv-parse`, which is itself a Transform stream.',
        ),
      ]),
      sec('async-iter', t('Streams كـ async iterators', 'Streams as async iterators'), [
        p(
          "أي Readable stream تقدر تلف عليه بـ `for await` — أسهل طريقة تقرا بيها وفيها backpressure أوتوماتيك. ومع `readline` تقرا ملف سطر سطر.",
          'Any Readable can be consumed with `for await` — the simplest approach, with automatic backpressure. Combined with `readline` you can read a file line by line.',
        ),
        code('javascript', `
          import { createReadStream } from 'node:fs';
          import { createInterface } from 'node:readline';

          const rl = createInterface({ input: createReadStream('access.log'), crlfDelay: Infinity });
          let errors = 0;
          for await (const line of rl) {
            if (line.includes(' 500 ')) errors++;
          }
          console.log('5xx lines:', errors);
        `, { output: '5xx lines: 42' }),
        best(
          "القاعدة: أي حاجة حجمها مش معروف أو ممكن تكبر (uploads، exports، logs، proxying) اتعامل معاها كـ stream. الحاجات الصغيرة المعروفة (config JSON) عادي `readFile`.",
          'Rule of thumb: anything of unknown or growing size (uploads, exports, logs, proxying) should be streamed. Small, known things (a config JSON) can use `readFile`.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`Buffer.from(\'مرحبا\').length` بيساوي كام؟', 'What is `Buffer.from(word).length` for a 5-letter Arabic word (e.g. "marhaba" written in Arabic)?'),
        options: [t('5', '5'), t('10', '10'), t('15', '15'), t('20', '20')],
        answer: 1,
        explanation: t('5 حروف عربي × 2 bytes في UTF-8 = 10.', '5 Arabic letters × 2 bytes in UTF-8 = 10.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`writable.write()` رجعت `false`. ده معناه إيه؟', '`writable.write()` returned `false`. What does it mean?'),
        options: [t('الكتابة فشلت', 'The write failed'), t('الـ buffer الداخلي اتملى؛ استنى `drain`', 'The internal buffer is full; wait for `drain`'), t('الـ stream اتقفل', 'The stream is closed'), t('لازم تعيد الكتابة', 'You must retry the write')],
        answer: 1,
        explanation: t('الـ chunk اتقبل، بس ده إشارة backpressure.', 'The chunk was accepted, but this is a backpressure signal.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `pipeline` أحسن من `pipe`؟', 'Why is `pipeline` better than `pipe`?'),
        options: [t('أسرع', 'It is faster'), t('بيعمل propagate للـ errors وبيقفل كل الـ streams', 'It propagates errors and destroys all streams'), t('بيدعم Buffers بس', 'It supports Buffers only'), t('مافيش فرق', 'No difference')],
        answer: 1,
        explanation: t('`pipe` بيسيب الـ streams مفتوحة لو حصل error في النص.', '`pipe` leaves streams open if an error happens midway.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`gzip` يعتبر نوع stream إيه؟', 'What kind of stream is `gzip`?'),
        options: [t('Readable', 'Readable'), t('Writable', 'Writable'), t('Transform', 'Transform'), t('مش stream', 'Not a stream')],
        answer: 2,
        explanation: t('بياخد bytes ويطلّع bytes مضغوطة.', 'It takes bytes in and emits compressed bytes.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('عدّاد كلمات بالـ streams', 'A streaming word counter'),
        difficulty: 'intermediate',
        requirements: [
          t('CLI: `node wc.js file.txt` يطبع عدد السطور والكلمات والـ bytes', 'CLI: `node wc.js file.txt` prints lines, words and bytes'),
          t('يشتغل على ملف 5GB بذاكرة ثابتة', 'Works on a 5GB file with constant memory'),
        ],
        hints: [t('عد الـ bytes من `chunk.length` قبل أي decoding', 'Count bytes from `chunk.length` before any decoding')],
        solution: {
          lang: 'javascript',
          code: `import { createReadStream } from 'node:fs';
import { StringDecoder } from 'node:string_decoder';

const file = process.argv[2];
let bytes = 0, lines = 0, words = 0, inWord = false;
const decoder = new StringDecoder('utf8');

for await (const chunk of createReadStream(file)) {
  bytes += chunk.length;
  for (const ch of decoder.write(chunk)) {
    if (ch === '\\n') lines++;
    const space = /\\s/.test(ch);
    if (!space && !inWord) words++;
    inWord = !space;
  }
}
console.log(lines, words, bytes, file);`,
        },
        explanation: t(
          '`StringDecoder` بيحتفظ بالـ bytes الناقصة من حرف متقطع لحد الـ chunk الجاي. والـ `inWord` flag بيتنقل بين الـ chunks عشان كلمة متقسمة ماتتعدش مرتين.',
          '`StringDecoder` keeps incomplete bytes of a split character until the next chunk. The `inWord` flag carries across chunks so a split word is not counted twice.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ backpressure ومثال لو اتجاهلته.', 'Explain backpressure and what happens if you ignore it.'),
        a: t(
          'الـ backpressure هو إن المستهلك البطيء يقدر يقول للمنتج السريع \"بطّأ\". في Node، `write()` بترجع false فوق `highWaterMark`. لو اتجاهلته — مثلا بتعمل proxy لملف كبير لـ client بطيء — البيانات بتتكوم في memory السيرفر لحد ما يحصل OOM. `pipeline` و `for await` بيحلوها أوتوماتيك.',
          'Backpressure lets a slow consumer tell a fast producer to slow down. In Node, `write()` returns false above `highWaterMark`. Ignore it — e.g. proxying a large file to a slow client — and data piles up in server memory until OOM. `pipeline` and `for await` handle it automatically.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('عايز تعمل endpoint بيعمل export لـ 2 مليون row كـ CSV. هتعمله إزاي؟', 'Design an endpoint that exports 2 million rows as CSV.'),
        a: t(
          'ماحمّلش الـ rows في array. استخدم database cursor (مثلا Mongoose `.cursor()` أو `pg-query-stream`) كـ Readable، وبعده Transform يحوّل كل row لسطر CSV، وبعدين `res` (ممكن مع gzip)، كله جوه `pipeline`. لو الـ client قفل الاتصال، `pipeline` هيقفل الـ cursor.',
          'Never load rows into an array. Use a database cursor (Mongoose `.cursor()` or `pg-query-stream`) as a Readable, a Transform that maps each row to a CSV line, then `res` (optionally through gzip), all inside `pipeline`. If the client disconnects, `pipeline` closes the cursor.',
        ),
        level: 'advanced',
        kind: 'system-design',
      },
    ],
    related: ['node-fs-path', 'node-http', 'node-performance-security'],
    realWorld: [
      t('رفع الملفات لـ S3 بيتعمل بـ streams عشان الملف مايتخزنش كله على السيرفر.', 'Uploads to S3 are streamed so the file is never fully stored on the server.'),
      t('الـ reverse proxies المكتوبة بـ Node زي `http-proxy` هي pipeline بين request و upstream.', 'Node reverse proxies like `http-proxy` are pipelines between request and upstream.'),
    ],
  },

  // ─────────────────────────────────────────────── node-http
  {
    id: 'node-http',
    title: t('الـ http module: سيرفر من الصفر', 'The http Module: A Server From Scratch'),
    summary: t(
      'تبني HTTP server من غير framework عشان تفهم Express بيعمل إيه تحت: الـ routing، قراية الـ body، الـ status codes، والـ headers.',
      'Build an HTTP server without a framework to understand what Express does underneath: routing, body parsing, status codes and headers.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    prerequisites: ['node-buffers-streams', 'http'],
    objectives: [
      t('تعمل server بـ `createServer` وتفهم `req` و `res`', 'Create a server with `createServer` and understand `req` and `res`'),
      t('تعمل routing يدوي بـ `URL` و method', 'Route manually with `URL` and method'),
      t('تقرا JSON body بأمان مع حد أقصى للحجم', 'Read a JSON body safely with a size limit'),
      t('تعمل HTTP requests من Node بـ `fetch`', 'Make outgoing HTTP requests from Node with `fetch`'),
    ],
    sections: [
      sec('basic', t('أبسط سيرفر', 'The simplest server'), [
        p(
          "`http.createServer` بياخد function بتتنادى مع كل request. الـ `req` هو Readable stream (فيه الـ method والـ url والـ headers والـ body)، والـ `res` هو Writable stream بتكتب فيه الرد.",
          '`http.createServer` takes a function called for each request. `req` is a Readable stream (method, url, headers and body), and `res` is a Writable stream you write the response to.',
        ),
        code('javascript', `
          import { createServer } from 'node:http';

          const server = createServer((req, res) => {
            console.log(req.method, req.url, req.headers['user-agent']);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.end('أهلا من Node');
          });

          server.listen(3000, () => console.log('http://localhost:3000'));
        `, {
          notes: [
            [4, 'الـ headers كلها lowercase في `req.headers`.', 'All header names are lowercased in `req.headers`.'],
            [8, '`end` بيبعت آخر chunk ويقفل الـ response. من غيره الـ client هيفضل مستني.', '`end` sends the last chunk and finishes the response. Without it the client hangs.'],
          ],
          output: `
            http://localhost:3000
            GET / curl/8.5.0
          `,
        }),
      ]),
      sec('routing', t('Routing يدوي', 'Manual routing'), [
        p(
          "Node مافيهوش router. بنحلل الـ URL بـ `new URL` وبنقارن الـ method والـ pathname. ده بالظبط الشغل اللي Express بيعمله عنك.",
          'Node has no router. We parse the URL with `new URL` and match the method and pathname. This is exactly the work Express does for you.',
        ),
        code('javascript', `
          import { createServer } from 'node:http';

          const todos = [{ id: 1, title: 'Learn streams', done: false }];

          function send(res, status, data) {
            const body = JSON.stringify(data);
            res.writeHead(status, {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(body),
            });
            res.end(body);
          }

          createServer(async (req, res) => {
            const url = new URL(req.url, 'http://' + req.headers.host);
            const match = url.pathname.match(/^\\/todos\\/(\\d+)$/);

            try {
              if (req.method === 'GET' && url.pathname === '/todos') {
                const done = url.searchParams.get('done');
                const list = done === null ? todos : todos.filter((t) => String(t.done) === done);
                return send(res, 200, list);
              }
              if (req.method === 'GET' && match) {
                const todo = todos.find((t) => t.id === Number(match[1]));
                return todo ? send(res, 200, todo) : send(res, 404, { error: 'Not found' });
              }
              if (req.method === 'POST' && url.pathname === '/todos') {
                const body = await readJson(req);
                if (typeof body.title !== 'string') return send(res, 422, { error: 'title required' });
                const todo = { id: todos.length + 1, title: body.title, done: false };
                todos.push(todo);
                return send(res, 201, todo);
              }
              send(res, 404, { error: 'Route not found' });
            } catch (err) {
              send(res, err.status ?? 500, { error: err.status ? err.message : 'Internal error' });
            }
          }).listen(3000);
        `, {
          notes: [
            [9, '`Buffer.byteLength` مش `body.length` — الفرق بيظهر مع الحروف العربي.', '`Buffer.byteLength`, not `body.length` — the difference shows with non-ASCII text.'],
            [15, '`req.url` فيه path و query بس، فبنديله base عشان `URL` يشتغل.', '`req.url` holds only path and query, so we give `URL` a base.'],
            [21, '`searchParams.get` بيرجع string أو null.', '`searchParams.get` returns a string or null.'],
            [38, 'مانرجعش رسالة الـ error الداخلية للـ client — ممكن تكشف تفاصيل.', 'Never leak internal error messages to the client.'],
          ],
        }),
      ]),
      sec('body', t('قراية الـ body بأمان', 'Reading the body safely'), [
        p(
          "الـ body بيوصل chunks على الـ `req` stream. لازم تجمعها، تحط حد أقصى (وإلا أي حد يبعت 10GB ويوقع السيرفر)، وتتأكد من الـ Content-Type، وبعدين تعمل parse.",
          'The body arrives in chunks on the `req` stream. You must collect them, enforce a limit (or anyone can send 10GB and kill your server), check the Content-Type, then parse.',
        ),
        code('javascript', `
          class HttpError extends Error {
            constructor(status, message) { super(message); this.status = status; }
          }

          async function readJson(req, limit = 1_000_000) {
            if (!req.headers['content-type']?.startsWith('application/json')) {
              throw new HttpError(415, 'Expected application/json');
            }
            const chunks = [];
            let size = 0;
            for await (const chunk of req) {
              size += chunk.length;
              if (size > limit) throw new HttpError(413, 'Body too large');
              chunks.push(chunk);
            }
            try {
              return JSON.parse(Buffer.concat(chunks).toString('utf8'));
            } catch {
              throw new HttpError(400, 'Invalid JSON');
            }
          }
        `, {
          notes: [
            [11, '`req` Readable stream فنقدر نلف عليه بـ `for await`.', '`req` is a Readable stream, so we can iterate it with `for await`.'],
            [17, 'بنجمع الـ Buffers الأول وبعدين نحولها string مرة واحدة — آمن مع UTF-8.', 'Concatenate Buffers first, decode once — safe for UTF-8.'],
          ],
        }),
        code('bash', `
          curl -i -X POST localhost:3000/todos -H 'Content-Type: application/json' -d '{"title":"Ship it"}'
        `, {
          output: `
            HTTP/1.1 201 Created
            Content-Type: application/json
            Content-Length: 39

            {"id":2,"title":"Ship it","done":false}
          `,
        }),
      ]),
      sec('fetch', t('تعمل requests من Node', 'Making outgoing requests'), [
        version(
          "`fetch` بقى global و stable من Node 21، ومبني على مكتبة `undici`. مش محتاج axios أو node-fetch لأغلب الحالات.",
          '`fetch` is global and stable since Node 21, built on `undici`. You no longer need axios or node-fetch for most cases.',
        ),
        code('javascript', `
          const res = await fetch('https://api.github.com/repos/nodejs/node', {
            headers: { Accept: 'application/vnd.github+json' },
            signal: AbortSignal.timeout(5000),
          });
          if (!res.ok) throw new Error('GitHub responded ' + res.status);
          const repo = await res.json();
          console.log(repo.full_name, repo.stargazers_count > 100000);
        `, {
          notes: [
            [3, 'دايما حط timeout لأي external call — من غيره request معلق ممكن يفضل للأبد.', 'Always set a timeout on external calls — otherwise a hung request can wait forever.'],
            [5, '`fetch` مابيعملش reject على 4xx/5xx؛ لازم تشيك `res.ok`.', '`fetch` does not reject on 4xx/5xx; check `res.ok`.'],
          ],
          output: 'nodejs/node true',
        }),
      ]),
      sec('to-express', t('من هنا لـ Express', 'From here to Express'), [
        p(
          "لاحظ قد إيه كتبنا كود عشان حاجات بسيطة: parsing الـ URL، الـ routing بـ regex، الـ body، الـ errors. Express بيديك ده كله في سطور قليلة، و [[express]] هيبني على نفس الـ `req`/`res` دول (هو بيوسّعهم مش بيستبدلهم).",
          'Notice how much code simple things required: URL parsing, regex routing, body parsing, errors. Express gives you all of this in a few lines, and [[express]] builds on these same `req`/`res` objects (extending them, not replacing them).',
        ),
        table(
          [t('المهمة', 'Task'), t('Node خام', 'Raw Node'), 'Express'],
          [t('Routing', 'Routing'), t('if/regex يدوي', 'Manual if/regex'), '`app.get(\'/todos/:id\')`'],
          [t('JSON body', 'JSON body'), t('stream + limit + parse', 'stream + limit + parse'), '`express.json()`'],
          [t('رد JSON', 'JSON reply'), '`writeHead` + `JSON.stringify`', '`res.status(201).json(x)`'],
          [t('Errors', 'Errors'), t('try/catch في كل handler', 'try/catch in each handler'), t('error middleware واحد', 'One error middleware')],
        ),
        best(
          "في production ماتكتبش سيرفر بـ `http` الخام لـ API كامل. بس افهمه كويس — هتحتاجه لما تـ debug مشاكل headers أو streams أو timeouts.",
          'In production do not hand-roll a full API on raw `http`. But understand it well — you will need it when debugging headers, streams or timeouts.',
        ),
        tip(
          "اظبط `server.headersTimeout` و `server.requestTimeout` (الـ default 300 ثانية) حسب الحاجة، وده من أول خطوط الدفاع ضد Slowloris.",
          'Tune `server.headersTimeout` and `server.requestTimeout` (default 300s) as needed; they are an early defense against Slowloris.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`req` في `createServer` نوعه إيه؟', 'What type is `req` in `createServer`?'),
        options: [t('Readable stream (IncomingMessage)', 'Readable stream (IncomingMessage)'), t('Writable stream', 'Writable stream'), t('Promise', 'Promise'), t('JSON object جاهز', 'A parsed JSON object')],
        answer: 0,
        explanation: t('الـ body مش متقري؛ لازم تستهلك الـ stream.', 'The body is not read yet; you must consume the stream.'),
        difficulty: 'beginner',
      },
      {
        q: t('`fetch` رجع 404. إيه اللي بيحصل؟', '`fetch` got a 404. What happens?'),
        options: [t('الـ Promise بتعمل reject', 'The Promise rejects'), t('بترجع Response و `ok === false`', 'It resolves with `ok === false`'), t('بيرمي TypeError', 'It throws TypeError'), t('بيعيد المحاولة', 'It retries')],
        answer: 1,
        explanation: t('`fetch` بيعمل reject بس على network errors.', '`fetch` rejects only on network errors.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه نحط حد أقصى لحجم الـ body؟', 'Why enforce a body size limit?'),
        options: [t('عشان JSON.parse مايدعمش الكبير', 'JSON.parse cannot handle large input'), t('عشان نمنع استنزاف الذاكرة (DoS)', 'To prevent memory exhaustion (DoS)'), t('عشان HTTP بيمنع', 'HTTP forbids it'), t('مش محتاجين', 'We do not need to')],
        answer: 1,
        explanation: t('أي client يقدر يبعت body ضخم ويملى الـ RAM.', 'Any client can send a huge body and fill the RAM.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Static file server صغير', 'A tiny static file server'),
        difficulty: 'intermediate',
        requirements: [
          t('يخدم ملفات من فولدر `public` بالـ streams', 'Serve files from `public` using streams'),
          t('يحط الـ Content-Type حسب الامتداد (html, css, js, png)', 'Set Content-Type by extension (html, css, js, png)'),
          t('يرجع 404 للملفات المش موجودة ويمنع path traversal', 'Return 404 for missing files and block path traversal'),
        ],
        solution: {
          lang: 'javascript',
          code: `import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';

const root = path.resolve('public');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png' };

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  const file = path.resolve(root, '.' + decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const info = await stat(file);
    if (!info.isFile()) throw Object.assign(new Error(), { code: 'ENOENT' });
    res.writeHead(200, {
      'Content-Type': types[path.extname(file)] ?? 'application/octet-stream',
      'Content-Length': info.size,
    });
    await pipeline(createReadStream(file), res);
  } catch (err) {
    if (err.code === 'ENOENT') res.writeHead(404).end('Not found');
    else if (!res.headersSent) res.writeHead(500).end();
  }
}).listen(8080);`,
        },
        explanation: t(
          'الـ `path.resolve` + `startsWith(root + sep)` بيمنع `../../etc/passwd`. و `headersSent` مهم: لو الـ stream فشل بعد ما بعتنا الـ headers مانقدرش نغير الـ status.',
          '`path.resolve` + `startsWith(root + sep)` blocks `../../etc/passwd`. `headersSent` matters: if the stream fails after headers are sent we cannot change the status.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه اللي Express بيضيفه فوق الـ http module؟', 'What does Express add on top of the http module?'),
        a: t(
          'Express بيستخدم نفس `http.createServer` وبيمرر function واحدة (`app`) كـ request handler. فوقيها بيضيف: router بيدعم params، middleware pipeline، helpers على `req`/`res` زي `res.json` و `req.query`، و error handling مركزي. مابيغيرش الـ performance model — لسه event loop واحد.',
          'Express uses the same `http.createServer` and passes one function (`app`) as the request handler. On top it adds a param-aware router, a middleware pipeline, helpers on `req`/`res` such as `res.json` and `req.query`, and centralized error handling. It does not change the performance model — still one event loop.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('client قفل الاتصال وأنت لسه بتعالج الطلب. تعرف إزاي وتعمل إيه؟', 'The client disconnects while you are still processing. How do you detect and handle it?'),
        a: t(
          'اسمع على `req.on(\'close\')` أو `res.on(\'close\')` وشيك `res.writableFinished`. لو اتقفل قبل ما تخلص، الغي الشغل المكلف بـ `AbortController` (مثلا db query أو fetch بتديله `signal`). `pipeline` بيعمل destroy للـ streams أوتوماتيك.',
          'Listen to `req.on(\'close\')` or `res.on(\'close\')` and check `res.writableFinished`. If it closed early, cancel expensive work via an `AbortController` (pass its `signal` to fetch or the DB driver). `pipeline` destroys streams automatically.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['express', 'http', 'node-buffers-streams'],
    realWorld: [
      t('Express و Fastify و NestJS كلهم في الآخر بيستخدموا `node:http` تحت.', 'Express, Fastify and NestJS all ultimately sit on `node:http`.'),
      t('Health check endpoints بسيطة في microservices أحيانا بتتكتب بـ `http` مباشرة لتقليل الـ dependencies.', 'Simple health-check endpoints in microservices are sometimes written on raw `http` to minimize dependencies.'),
    ],
  },

  // ─────────────────────────────────────────────── node-process-env
  {
    id: 'node-process-env',
    title: t('الـ process والـ Environment Variables والـ Error Handling', 'process, Environment Variables and Error Handling'),
    summary: t(
      'الـ `process` object، الـ config بالـ env vars و `--env-file`، استراتيجية الـ errors في Node، والـ graceful shutdown.',
      'The `process` object, configuration via env vars and `--env-file`, Node\'s error-handling strategy, and graceful shutdown.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    prerequisites: ['node-events'],
    objectives: [
      t('تستخدم `process.argv` و `env` و `exitCode` و signals', 'Use `process.argv`, `env`, `exitCode` and signals'),
      t('تحمل config من `.env` بـ `--env-file` وتعمله validation عند الـ startup', 'Load config from `.env` with `--env-file` and validate it at startup'),
      t('تفرق بين operational errors و programmer errors', 'Distinguish operational errors from programmer errors'),
      t('تعمل graceful shutdown على SIGTERM', 'Implement graceful shutdown on SIGTERM'),
    ],
    sections: [
      sec('process', t('الـ process object', 'The process object'), [
        p(
          "`process` global بيمثل الـ process الحالي: بيديك الـ arguments، الـ environment، الـ memory، وبيعمل emit لـ events زي signals وأخطاء ماتمسكتش.",
          '`process` is a global representing the current process: arguments, environment, memory, and it emits events such as signals and uncaught errors.',
        ),
        code('javascript', `
          // node info.js --port 4000
          console.log(process.argv.slice(2));
          console.log(process.pid, process.platform, process.version);
          console.log(Math.round(process.memoryUsage().heapUsed / 1e6), 'MB heap');
          console.log(process.cwd());
          console.log(process.uptime() < 1);

          import { parseArgs } from 'node:util';
          const { values } = parseArgs({ options: { port: { type: 'string', default: '3000' } } });
          console.log('port =', Number(values.port));
        `, {
          notes: [
            [2, 'أول عنصرين هما مسار node ومسار الـ script.', 'The first two elements are the node binary and script paths.'],
            [8, '`util.parseArgs` built-in — مش محتاج yargs لـ CLI بسيط.', '`util.parseArgs` is built in — no yargs needed for simple CLIs.'],
          ],
          output: `
            [ '--port', '4000' ]
            48213 linux v22.12.0
            5 MB heap
            /home/me/app
            true
            port = 4000
          `,
        }),
        tip(
          "استخدم `process.exitCode = 1` بدل `process.exit(1)` لما ممكن. `exit()` بيقفل فورا ومش بيستنى الـ stdout يخلص أو الـ connections تتقفل.",
          'Prefer `process.exitCode = 1` over `process.exit(1)` when possible. `exit()` terminates immediately without waiting for stdout to flush or connections to close.',
        ),
      ]),
      sec('env', t('الـ Environment variables والـ config', 'Environment variables and config'), [
        p(
          "مبدأ الـ 12-factor: الـ config (DB URL، secrets، ports) بييجي من الـ environment مش من الكود. نفس الـ build يشتغل في dev و staging و production بقيم مختلفة.",
          'The 12-factor principle: config (DB URL, secrets, ports) comes from the environment, not code. The same build runs in dev, staging and production with different values.',
        ),
        version(
          "من Node 20.6 تقدر تعمل `node --env-file=.env app.js` من غير مكتبة `dotenv`. وفي Node 22 فيه `--env-file-if-exists` و `process.loadEnvFile()`.",
          'Since Node 20.6 you can run `node --env-file=.env app.js` without `dotenv`. Node 22 adds `--env-file-if-exists` and `process.loadEnvFile()`.',
        ),
        code('bash', `
          # .env  (never commit it — commit .env.example instead)
          PORT=4000
          DATABASE_URL=mongodb://localhost:27017/shop
          JWT_SECRET=change-me-to-a-long-random-string

          node --env-file=.env --watch src/server.js
        `),
        p(
          "الـ env vars كلها strings ومش مضمون إنها موجودة. اعمل validation مرة واحدة عند الـ startup و crash بدري لو حاجة ناقصة — أحسن من ما تكتشف ده في نص الليل لما أول request يحتاجها.",
          'Env vars are always strings and may be missing. Validate once at startup and crash early if something is missing — better than discovering it at night when the first request needs it.',
        ),
        code('javascript', `
          // src/config.js
          import { z } from 'zod';

          const schema = z.object({
            NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
            PORT: z.coerce.number().int().positive().default(3000),
            DATABASE_URL: z.string().url(),
            JWT_SECRET: z.string().min(32),
          });

          const parsed = schema.safeParse(process.env);
          if (!parsed.success) {
            console.error('Invalid environment:', parsed.error.flatten().fieldErrors);
            process.exit(1);
          }
          export const config = Object.freeze(parsed.data);
        `, {
          notes: [
            [6, '`coerce` بيحول الـ string `\"4000\"` لـ number.', '`coerce` turns the string `\"4000\"` into a number.'],
            [16, 'باقي التطبيق يستورد `config` بدل ما يقرا `process.env` مباشرة.', 'The rest of the app imports `config` instead of reading `process.env` directly.'],
          ],
          output: `
            Invalid environment: { JWT_SECRET: [ 'String must contain at least 32 character(s)' ] }
          `,
        }),
        mistake(
          "إنك تعمل `process.env.PORT || 3000` متفرقة في 20 ملف. أي typo في اسم الـ variable بيعدي في صمت ويستخدم الـ default.",
          'Scattering `process.env.PORT || 3000` across 20 files. A typo in a variable name passes silently and uses the default.',
        ),
      ]),
      sec('errors', t('استراتيجية الـ Error handling', 'Error-handling strategy'), [
        table(
          [t('النوع', 'Kind'), t('أمثلة', 'Examples'), t('تعمل إيه', 'What to do')],
          [t('Operational', 'Operational'), t('ECONNREFUSED، timeout، validation، 404', 'ECONNREFUSED, timeout, validation, 404'), t('تتعامل معاه: retry، رد 4xx/5xx، log', 'Handle it: retry, return 4xx/5xx, log')],
          [t('Programmer (bug)', 'Programmer (bug)'), t('TypeError، undefined is not a function', 'TypeError, undefined is not a function'), t('log و restart — الـ state ممكن يكون بايظ', 'Log and restart — state may be corrupted')],
        ),
        p(
          "في Node فيه 4 أشكال للأخطاء، ولكل واحد طريقة مسك: `throw` (try/catch)، Promise rejection (`await` جوه try أو `.catch`)، callback (`err` أول argument)، و `error` event على emitter.",
          'Node errors come in four shapes, each caught differently: `throw` (try/catch), Promise rejection (`await` inside try, or `.catch`), callbacks (`err` as first argument), and the `error` event on an emitter.',
        ),
        code('javascript', `
          class AppError extends Error {
            constructor(message, { status = 500, code, cause } = {}) {
              super(message, { cause });
              this.name = 'AppError';
              this.status = status;
              this.code = code;
            }
          }

          async function getUser(id) {
            try {
              return await db.users.findById(id);
            } catch (err) {
              throw new AppError('Could not load user', { status: 503, code: 'DB_DOWN', cause: err });
            }
          }
        `, {
          notes: [[3, '`cause` (ES2022) بيحفظ الـ error الأصلي عشان الـ stack trace مايضيعش.', '`cause` (ES2022) preserves the original error so the stack trace is not lost.']],
        }),
        code('javascript', `
          process.on('unhandledRejection', (reason) => {
            logger.fatal({ reason }, 'unhandled rejection');
            throw reason;
          });

          process.on('uncaughtException', (err, origin) => {
            logger.fatal({ err, origin }, 'uncaught exception — exiting');
            process.exit(1);
          });
        `, {
          notes: [
            [1, 'من Node 15 الـ unhandled rejection بيوقع الـ process افتراضيا — وده صح.', 'Since Node 15 an unhandled rejection crashes the process by default — which is correct.'],
            [8, 'ماتكملش بعد uncaughtException؛ اعمل log واخرج وسيب PM2/Kubernetes يعمل restart.', 'Do not continue after uncaughtException; log, exit, and let PM2/Kubernetes restart you.'],
          ],
        }),
        warn(
          "`uncaughtException` مش بديل للـ try/catch. هو آخر فرصة تكتب log قبل ما تموت، مش مكان تكمل منه.",
          '`uncaughtException` is not a substitute for try/catch. It is your last chance to log before dying, not a place to resume from.',
        ),
      ]),
      sec('shutdown', t('الـ Graceful shutdown', 'Graceful shutdown'), [
        p(
          "لما Kubernetes أو Docker أو PM2 يعمل deploy، بيبعت `SIGTERM` ويدّيك وقت (غالبا 30 ثانية) قبل `SIGKILL`. لو مااسمعتش عليه، الـ requests اللي شغالة هتتقطع في نصها.",
          'When Kubernetes, Docker or PM2 deploys, it sends `SIGTERM` and gives you time (often 30s) before `SIGKILL`. If you ignore it, in-flight requests are cut off mid-way.',
        ),
        diagram(`
          sequenceDiagram
            participant O as Orchestrator
            participant A as Node app
            participant D as Database
            O->>A: SIGTERM
            A->>A: stop accepting new connections
            A->>A: finish in-flight requests
            A->>D: close pool
            A-->>O: exit code 0
            Note over O,A: if still alive after timeout, SIGKILL
        `),
        code('javascript', `
          const server = app.listen(config.PORT);

          async function shutdown(signal) {
            console.log(signal, 'received, shutting down');
            const force = setTimeout(() => process.exit(1), 10_000).unref();
            server.close(async () => {
              await mongoose.disconnect();
              clearTimeout(force);
              process.exitCode = 0;
            });
            server.closeIdleConnections();
          }

          process.once('SIGTERM', shutdown);
          process.once('SIGINT', shutdown);
        `, {
          notes: [
            [5, 'safety net: لو حاجة علقت نخرج بالعافية. `unref` عشان الـ timer مايمنعش الخروج الطبيعي.', 'Safety net: force exit if something hangs. `unref` so the timer does not keep the process alive.'],
            [6, '`server.close` بيبطل يقبل connections جديدة ويستنى الحالية تخلص.', '`server.close` stops accepting new connections and waits for current ones.'],
            [11, 'الـ keep-alive connections الفاضية ممكن تأخر `close`؛ دي بتقفلها.', 'Idle keep-alive connections can delay `close`; this closes them.'],
          ],
        }),
        best(
          "في Docker شغّل `node` مباشرة كـ PID 1 (`CMD [\"node\", \"server.js\"]`) مش `npm start`، عشان الـ signals توصل للـ process بتاعك.",
          'In Docker run `node` directly as PID 1 (`CMD [\"node\", \"server.js\"]`), not `npm start`, so signals reach your process.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`process.env.PORT` نوعه إيه؟', 'What type is `process.env.PORT`?'),
        options: [t('number', 'number'), t('string أو undefined', 'string or undefined'), t('any', 'any'), t('حسب القيمة', 'Depends on the value')],
        answer: 1,
        explanation: t('الـ env vars دايما strings؛ لازم تحوّل.', 'Env vars are always strings; you must convert.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي ده programmer error؟', 'Which is a programmer error?'),
        options: [t('الـ DB مش متاحة', 'The DB is unreachable'), t('`Cannot read properties of undefined`', '`Cannot read properties of undefined`'), t('User بعت email غلط', 'A user sent an invalid email'), t('Timeout من API خارجي', 'A timeout from an external API')],
        answer: 1,
        explanation: t('ده bug في الكود، مش ظرف متوقع.', 'That is a bug in the code, not an expected condition.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ orchestrator بيبعت إيه الأول عشان يوقف الـ container؟', 'What does an orchestrator send first to stop a container?'),
        options: [t('SIGKILL', 'SIGKILL'), t('SIGTERM', 'SIGTERM'), t('SIGHUP', 'SIGHUP'), t('exit(0)', 'exit(0)')],
        answer: 1,
        explanation: t('SIGTERM قابل للمسك؛ SIGKILL لأ وبييجي بعد الـ grace period.', 'SIGTERM can be caught; SIGKILL cannot and comes after the grace period.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Config module بـ fail-fast', 'A fail-fast config module'),
        difficulty: 'intermediate',
        requirements: [
          t('اقرا `PORT` و `DATABASE_URL` و `LOG_LEVEL` (من `debug,info,warn,error`)', 'Read `PORT`, `DATABASE_URL` and `LOG_LEVEL` (one of `debug,info,warn,error`)'),
          t('من غير مكتبات: اكتب الـ validation بإيدك', 'Without libraries: write the validation by hand'),
          t('اطبع كل المشاكل مرة واحدة وأخرج بـ code 1', 'Print all problems at once and exit with code 1'),
        ],
        solution: {
          lang: 'javascript',
          code: `const errors = [];
const env = process.env;

const port = Number(env.PORT ?? 3000);
if (!Number.isInteger(port) || port <= 0) errors.push('PORT must be a positive integer');

if (!env.DATABASE_URL) errors.push('DATABASE_URL is required');
else {
  try { new URL(env.DATABASE_URL); } catch { errors.push('DATABASE_URL must be a URL'); }
}

const levels = ['debug', 'info', 'warn', 'error'];
const logLevel = env.LOG_LEVEL ?? 'info';
if (!levels.includes(logLevel)) errors.push('LOG_LEVEL must be one of ' + levels.join(','));

if (errors.length) {
  console.error('Config errors:\\n- ' + errors.join('\\n- '));
  process.exit(1);
}

export const config = Object.freeze({ port, databaseUrl: env.DATABASE_URL, logLevel });`,
        },
        explanation: t('جمع كل الأخطاء بدل أول واحد بس بيوفر دورات deploy كتير. `Object.freeze` بيمنع أي جزء من الكود يغير الـ config.', 'Collecting all errors instead of the first saves many deploy cycles. `Object.freeze` prevents any code from mutating the config.'),
      },
    ],
    interview: [
      {
        q: t('ينفع تكمل تشغيل بعد `uncaughtException`؟', 'Is it safe to keep running after `uncaughtException`?'),
        a: t(
          'لأ. الـ exception قطع الكود في نص حاجة — ممكن lock ماتفكش، أو transaction نصها اتعمل، أو state بايظ. الصح تعمل log وتخرج بـ code غير صفر، وتعتمد على process manager (PM2، systemd، Kubernetes) يشغلك تاني، ومع cluster أو replicas الخدمة ماتقعش.',
          'No. The exception interrupted code mid-operation — a lock may not be released, a transaction half-applied, state corrupted. The right move is to log, exit non-zero, and rely on a process manager (PM2, systemd, Kubernetes) to restart; with clustering or replicas the service stays up.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إزاي تدير الـ secrets في Node app؟', 'How do you manage secrets in a Node app?'),
        a: t(
          'في الـ dev من `.env` مش متعمله commit (و `.env.example` متعمله). في production من secret manager (AWS Secrets Manager، Vault، Kubernetes Secrets) بيتحقن كـ env vars. اعمل validation عند الـ startup، وماتطبعش `process.env` في الـ logs أبدا.',
          'In dev from an uncommitted `.env` (with a committed `.env.example`). In production from a secret manager (AWS Secrets Manager, Vault, Kubernetes Secrets) injected as env vars. Validate at startup and never log `process.env`.',
        ),
        level: 'junior',
        kind: 'scenario',
      },
    ],
    related: ['node-concurrency', 'node-performance-security', 'express'],
    realWorld: [
      t('Kubernetes بيستنى `terminationGracePeriodSeconds` (30 ثانية افتراضي) بعد SIGTERM.', 'Kubernetes waits `terminationGracePeriodSeconds` (30s by default) after SIGTERM.'),
      t('خدمات زي Heroku و Railway بتديك `PORT` كـ env var ولازم تسمع عليه.', 'Platforms like Heroku and Railway provide `PORT` as an env var you must listen on.'),
    ],
  },

  // ─────────────────────────────────────────────── node-concurrency
  {
    id: 'node-concurrency',
    title: t('Worker Threads و Child Processes و Cluster', 'Worker Threads, Child Processes and Cluster'),
    summary: t(
      'إزاي تكسر حدود الـ thread الواحد: worker threads للـ CPU-heavy، child processes لتشغيل برامج تانية، و cluster عشان تستخدم كل الـ cores.',
      'How to break past a single thread: worker threads for CPU-heavy work, child processes to run other programs, and cluster to use every core.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    prerequisites: ['node-architecture', 'node-event-loop', 'node-process-env'],
    objectives: [
      t('تعرف إمتى الكود CPU-bound بيعطّل السيرفر', 'Recognize when CPU-bound code blocks the server'),
      t('تنقل شغل تقيل لـ worker thread وتتواصل معاه بالـ messages', 'Offload heavy work to a worker thread and communicate via messages'),
      t('تستخدم `spawn` و `execFile` و `fork` بأمان', 'Use `spawn`, `execFile` and `fork` safely'),
      t('تفهم الـ cluster module ومقارنته بـ PM2 و containers', 'Understand the cluster module and how it compares to PM2 and containers'),
    ],
    sections: [
      sec('problem', t('المشكلة: CPU-bound بيوقف الكل', 'The problem: CPU-bound blocks everyone'), [
        p(
          "زي ما شفنا في [[node-event-loop]]، Node عنده thread واحد بينفذ الـ JavaScript. الـ I/O مش مشكلة لأنه بيتعمل في الخلفية. بس لو request عمل حساب تقيل (resize صورة، hash بـ bcrypt sync، parsing ملف JSON 200MB)، كل الـ users التانيين بيستنوا.",
          'As we saw in [[node-event-loop]], Node runs JavaScript on one thread. I/O is fine because it happens in the background. But if a request does heavy computation (image resize, sync bcrypt hashing, parsing a 200MB JSON), every other user waits.',
        ),
        code('javascript', `
          import express from 'express';
          const app = express();

          function fib(n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }

          app.get('/fib/:n', (req, res) => res.json({ result: fib(Number(req.params.n)) }));
          app.get('/health', (req, res) => res.send('ok'));
          app.listen(3000);
        `, {
          notes: [[6, '`/fib/45` بياخد ~10 ثواني؛ في الوقت ده حتى `/health` مش بيرد.', '`/fib/45` takes ~10s; during that time even `/health` does not respond.']],
        }),
        table(
          [t('الأداة', 'Tool'), t('بيشارك memory؟', 'Shares memory?'), t('التكلفة', 'Cost'), t('استخدمه لـ', 'Use for')],
          ['worker_threads', t('ممكن (SharedArrayBuffer)', 'Optionally (SharedArrayBuffer)'), t('خفيف (~MBs)', 'Light (~MBs)'), t('حسابات CPU جوه نفس التطبيق', 'CPU work inside the same app')],
          ['child_process', t('لأ', 'No'), t('process كامل', 'A full process'), t('تشغيل برامج تانية (ffmpeg، git، python)', 'Running other programs (ffmpeg, git, python)')],
          ['cluster', t('لأ', 'No'), t('process لكل core', 'A process per core'), t('توزيع HTTP traffic على الـ cores', 'Spreading HTTP traffic over cores')],
        ),
      ]),
      sec('workers', t('Worker threads', 'Worker threads'), [
        p(
          "الـ worker thread هو V8 isolate منفصل بـ event loop خاص بيه، جوه نفس الـ process. التواصل بيتم بـ `postMessage` والبيانات بتتنسخ (structured clone)، إلا لو بعت `ArrayBuffer` كـ transfer أو استخدمت `SharedArrayBuffer`.",
          'A worker thread is a separate V8 isolate with its own event loop, inside the same process. Communication uses `postMessage`; data is copied (structured clone) unless you transfer an `ArrayBuffer` or use a `SharedArrayBuffer`.',
        ),
        code('javascript', `
          // fib-worker.js
          import { parentPort, workerData } from 'node:worker_threads';
          function fib(n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }
          parentPort.postMessage(fib(workerData.n));
        `),
        code('javascript', `
          // server.js
          import { Worker } from 'node:worker_threads';

          function runFib(n) {
            return new Promise((resolve, reject) => {
              const worker = new Worker(new URL('./fib-worker.js', import.meta.url), { workerData: { n } });
              worker.once('message', resolve);
              worker.once('error', reject);
              worker.once('exit', (code) => code !== 0 && reject(new Error('worker exited ' + code)));
            });
          }

          app.get('/fib/:n', async (req, res) => {
            res.json({ result: await runFib(Number(req.params.n)) });
          });
        `, {
          notes: [
            [6, '`workerData` بيتنسخ للـ worker عند الإنشاء.', '`workerData` is cloned into the worker on creation.'],
            [13, 'الـ main thread فاضي يرد على `/health` وغيره وإحنا مستنيين.', 'The main thread stays free to answer `/health` while we wait.'],
          ],
        }),
        warn(
          "إنشاء worker جديد لكل request مكلف (~30-50ms و memory). في production استخدم **pool** ثابت — مكتبة `piscina` هي الاختيار الشائع.",
          'Creating a worker per request is costly (~30-50ms plus memory). In production use a fixed **pool** — `piscina` is the common choice.',
        ),
        code('javascript', `
          import Piscina from 'piscina';
          const pool = new Piscina({ filename: new URL('./resize.js', import.meta.url).href, maxThreads: 4 });

          app.post('/thumbnails', async (req, res) => {
            const out = await pool.run({ path: req.body.path, width: 200 });
            res.json(out);
          });
        `),
        mistake(
          "إنك تستخدم workers للـ I/O (DB queries، HTTP calls). ده مش هيسرّع حاجة — الـ I/O أصلا مش بيعطّل الـ loop. الـ workers للـ CPU بس.",
          'Using workers for I/O (DB queries, HTTP calls). It speeds nothing up — I/O does not block the loop anyway. Workers are for CPU only.',
        ),
      ]),
      sec('child', t('Child processes', 'Child processes'), [
        p(
          "`node:child_process` بيشغّل برنامج تاني خالص كـ process منفصل. فيه 4 functions أساسية:",
          '`node:child_process` runs an entirely separate program as its own process. There are four main functions:',
        ),
        table(
          [t('الـ Function', 'Function'), t('Shell؟', 'Shell?'), t('الـ Output', 'Output'), t('مناسب لـ', 'Good for')],
          ['`spawn`', t('لأ (افتراضي)', 'No (default)'), t('Streams', 'Streams'), t('output كبير أو طويل (ffmpeg)', 'Large/long output (ffmpeg)')],
          ['`execFile`', t('لأ', 'No'), t('Buffered', 'Buffered'), t('أوامر قصيرة بـ args آمنة', 'Short commands with safe args')],
          ['`exec`', t('أيوه', 'Yes'), t('Buffered', 'Buffered'), t('scripts داخلية بس — خطر injection', 'Internal scripts only — injection risk')],
          ['`fork`', t('لأ', 'No'), t('IPC channel', 'IPC channel'), t('Node script تاني مع messages', 'Another Node script with messages')],
        ),
        code('javascript', `
          import { spawn, execFile } from 'node:child_process';
          import { promisify } from 'node:util';
          const execFileAsync = promisify(execFile);

          const { stdout } = await execFileAsync('git', ['log', '-1', '--format=%h %s']);
          console.log('last commit:', stdout.trim());

          const ff = spawn('ffmpeg', ['-i', 'in.mov', '-vf', 'scale=640:-2', 'out.mp4']);
          ff.stderr.on('data', (d) => process.stdout.write('.'));
          ff.on('close', (code) => console.log('\\nffmpeg exited', code));
        `, {
          notes: [
            [5, 'الـ args array بيتبعت للبرنامج مباشرة من غير shell — مافيش injection.', 'The args array goes straight to the program without a shell — no injection.'],
            [9, 'ffmpeg بيكتب الـ progress على stderr كـ stream.', 'ffmpeg writes progress to stderr as a stream.'],
          ],
          output: `
            last commit: a1b2c3d fix: handle empty cart
            ..........
            ffmpeg exited 0
          `,
        }),
        mistake(
          "`exec('convert ' + req.body.filename + ' out.png')`. لو الـ filename كان `x; rm -rf /` اتنفذ. استخدم `execFile`/`spawn` مع args array دايما لأي input من user.",
          '`exec(\'convert \' + req.body.filename + \' out.png\')`. If the filename is `x; rm -rf /`, it runs. Always use `execFile`/`spawn` with an args array for any user input.',
        ),
      ]),
      sec('cluster', t('Cluster: process لكل core', 'Cluster: one process per core'), [
        p(
          "السيرفر عنده 8 cores بس Node بيستخدم واحد للـ JS. الـ `cluster` module بيعمل fork لـ workers (processes كاملة)، والـ primary بيوزع الـ connections عليهم (round-robin على Linux). كل worker عنده memory منفصلة — مافيش shared state.",
          'Your server has 8 cores but Node uses one for JS. The `cluster` module forks workers (full processes), and the primary distributes connections among them (round-robin on Linux). Each worker has separate memory — no shared state.',
        ),
        diagram(`
          flowchart TB
            C["Clients"] --> P["Primary process: port 3000"]
            P --> W1["Worker 1: event loop + V8"]
            P --> W2["Worker 2: event loop + V8"]
            P --> W3["Worker 3: event loop + V8"]
            W1 --> R[("Redis: shared sessions/cache")]
            W2 --> R
            W3 --> R
        `),
        code('javascript', `
          import cluster from 'node:cluster';
          import { availableParallelism } from 'node:os';
          import { createServer } from 'node:http';

          if (cluster.isPrimary) {
            const n = availableParallelism();
            console.log('primary', process.pid, 'forking', n);
            for (let i = 0; i < n; i++) cluster.fork();
            cluster.on('exit', (worker, code) => {
              console.log('worker', worker.process.pid, 'died with', code, '- restarting');
              cluster.fork();
            });
          } else {
            createServer((req, res) => res.end('handled by ' + process.pid)).listen(3000);
          }
        `, {
          notes: [
            [6, '`availableParallelism` أدق من `cpus().length` في الـ containers.', '`availableParallelism` is more accurate than `cpus().length` in containers.'],
            [9, 'لو worker وقع بنشغل واحد مكانه.', 'If a worker dies we fork a replacement.'],
            [14, 'كل الـ workers بيعملوا listen على نفس الـ port — الـ primary بيشارك الـ handle.', 'All workers listen on the same port — the primary shares the handle.'],
          ],
          output: `
            primary 1200 forking 8
          `,
        }),
        info(
          "عمليا نادرا ما بتكتب cluster بإيدك: `pm2 start app.js -i max` بيعمل نفس الحاجة مع zero-downtime reload. وفي Kubernetes الأشيع إنك تشغّل process واحد لكل container وتزوّد الـ replicas.",
          'In practice you rarely hand-write cluster code: `pm2 start app.js -i max` does the same with zero-downtime reload. On Kubernetes it is more common to run one process per container and scale replicas.',
        ),
        mistake(
          "تخزين sessions أو cache أو rate-limit counters في memory الـ process مع cluster. كل worker عنده نسخة مختلفة، فالـ user هيتعمله logout عشوائي. استخدم Redis.",
          'Storing sessions, caches or rate-limit counters in process memory under cluster. Each worker has its own copy, so users get randomly logged out. Use Redis.',
        ),
      ]),
      sec('choose', t('تختار إيه؟', 'Which one?'), [
        ol(
          ["شغل I/O كتير؟ مش محتاج حاجة — الـ event loop كفاية.", 'Lots of I/O? You need nothing — the event loop is enough.'],
          ["حساب CPU تقيل جوه request؟ worker thread pool (piscina).", 'Heavy CPU work inside a request? A worker-thread pool (piscina).'],
          ["محتاج تشغّل برنامج خارجي؟ `spawn`/`execFile`.", 'Need to run an external program? `spawn`/`execFile`.'],
          ["عايز تستخدم كل الـ cores لـ HTTP؟ PM2 cluster mode أو replicas في Kubernetes.", 'Want all cores serving HTTP? PM2 cluster mode or Kubernetes replicas.'],
          ["شغل طويل مش لازم يخلص جوه الـ request؟ background queue (BullMQ) — شوف [[caching-messaging]].", 'Long work that need not finish within the request? A background queue (BullMQ) — see [[caching-messaging]].'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه أنسب حل لـ resize صور جوه API؟', 'Best fit for resizing images inside an API?'),
        options: [t('cluster', 'cluster'), t('worker thread pool', 'A worker-thread pool'), t('`exec` مع shell', '`exec` with a shell'), t('async/await بس', 'Just async/await')],
        answer: 1,
        explanation: t('ده CPU-bound؛ الـ workers بيشيلوه من الـ main thread.', 'It is CPU-bound; workers move it off the main thread.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `exec` خطر مع input من user؟', 'Why is `exec` dangerous with user input?'),
        options: [t('عشان بطيء', 'It is slow'), t('عشان بيشغّل الأمر جوه shell فممكن command injection', 'It runs through a shell, enabling command injection'), t('عشان deprecated', 'It is deprecated'), t('عشان مابيرجعش output', 'It returns no output')],
        answer: 1,
        explanation: t('الـ shell بيفسر `;` و `|` و `$()`.', 'The shell interprets `;`, `|` and `$()`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في cluster mode، workers بيشاركوا الـ variables؟', 'In cluster mode, do workers share variables?'),
        options: [t('أيوه', 'Yes'), t('لأ، كل worker process منفصل', 'No, each worker is a separate process'), t('بس الـ const', 'Only consts'), t('بس لو استخدمت SharedArrayBuffer', 'Only with SharedArrayBuffer')],
        answer: 1,
        explanation: t('Processes منفصلة = memory منفصلة. SharedArrayBuffer للـ threads مش الـ processes.', 'Separate processes = separate memory. SharedArrayBuffer is for threads, not processes.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Hashing pool', 'A hashing pool'),
        difficulty: 'advanced',
        requirements: [
          t('اكتب pool صغير من N workers بيعمل `pbkdf2Sync` لكلمات سر', 'Write a small pool of N workers computing `pbkdf2Sync` for passwords'),
          t('`pool.run(password)` ترجع Promise', '`pool.run(password)` returns a Promise'),
          t('لو كل الـ workers مشغولين، الطلبات تقف في queue', 'When all workers are busy, requests wait in a queue'),
        ],
        hints: [t('ابعت `id` مع كل message عشان تربط الرد بالـ Promise', 'Send an `id` with each message to match replies to Promises')],
        solution: {
          lang: 'javascript',
          code: `// hash-worker.js
import { parentPort } from 'node:worker_threads';
import { pbkdf2Sync } from 'node:crypto';
parentPort.on('message', ({ id, password, salt }) => {
  const hash = pbkdf2Sync(password, salt, 210000, 32, 'sha256').toString('hex');
  parentPort.postMessage({ id, hash });
});

// pool.js
import { Worker } from 'node:worker_threads';
export class HashPool {
  #idle = []; #queue = []; #pending = new Map(); #seq = 0;
  constructor(size = 4) {
    for (let i = 0; i < size; i++) {
      const w = new Worker(new URL('./hash-worker.js', import.meta.url));
      w.on('message', ({ id, hash }) => {
        this.#pending.get(id).resolve(hash);
        this.#pending.delete(id);
        this.#idle.push(w);
        this.#next();
      });
      this.#idle.push(w);
    }
  }
  run(password, salt) {
    return new Promise((resolve, reject) => {
      this.#queue.push({ id: ++this.#seq, password, salt, resolve, reject });
      this.#next();
    });
  }
  #next() {
    while (this.#idle.length && this.#queue.length) {
      const job = this.#queue.shift();
      this.#pending.set(job.id, job);
      this.#idle.pop().postMessage({ id: job.id, password: job.password, salt: job.salt });
    }
  }
}`,
        },
        explanation: t(
          'الـ pool بيخلي عدد الـ threads ثابت فالـ CPU مايتزحمش. عمليا `crypto.pbkdf2` الـ async بيستخدم الـ libuv thread pool أصلا — التمرين ده لفهم الفكرة اللي piscina بتطبقها.',
          'The pool caps thread count so the CPU is not oversubscribed. In practice async `crypto.pbkdf2` already uses the libuv thread pool — this exercise illustrates the idea piscina implements.',
        ),
      },
    ],
    interview: [
      {
        q: t('Node single-threaded، إزاي بيستفيد من multi-core؟', 'Node is single-threaded; how does it use multiple cores?'),
        a: t(
          'الـ JS بيتنفذ على thread واحد لكل process، بس: (1) libuv thread pool بيعمل fs و crypto و dns على threads تانية، (2) worker_threads لحسابات CPU، (3) cluster أو PM2 أو replicas بيشغّلوا process لكل core ويوزعوا الـ traffic. الـ state المشترك يروح Redis أو DB.',
          'JS runs on one thread per process, but: (1) the libuv thread pool runs fs, crypto and dns on other threads, (2) worker_threads handle CPU work, (3) cluster, PM2 or replicas run a process per core and spread traffic. Shared state goes to Redis or a DB.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('الفرق بين worker thread و libuv thread pool؟', 'Difference between a worker thread and the libuv thread pool?')],
      },
      {
        q: t('API بقى بطيء وكل الـ endpoints بتاخد ثواني حتى البسيطة. تشخّص إزاي؟', 'An API is slow and even trivial endpoints take seconds. How do you diagnose it?'),
        a: t(
          'ده عرض event loop blocking. أقيس الـ event loop delay بـ `perf_hooks.monitorEventLoopDelay`، وأعمل CPU profile بـ `--cpu-prof` أو clinic flame عشان ألاقي الـ function التقيلة (JSON كبير، regex catastrophic backtracking، sync crypto). الحل: أحسّن الـ algorithm، أو أنقلها لـ worker، أو أعملها stream.',
          'Classic event-loop blocking. Measure event loop delay with `perf_hooks.monitorEventLoopDelay`, take a CPU profile via `--cpu-prof` or clinic flame to find the hot function (huge JSON, catastrophic regex backtracking, sync crypto). Fix by improving the algorithm, moving it to a worker, or streaming it.',
        ),
        level: 'advanced',
        kind: 'debugging',
      },
    ],
    related: ['node-event-loop', 'node-performance-security', 'scalability'],
    realWorld: [
      t('Vite و esbuild و Jest بيستخدموا worker pools عشان يوزعوا الـ transforms والـ tests على الـ cores.', 'Vite, esbuild and Jest use worker pools to spread transforms and tests across cores.'),
      t('خدمات الفيديو بتعمل `spawn` لـ ffmpeg وتعمل stream للـ output مباشرة لـ S3.', 'Video services `spawn` ffmpeg and stream its output straight to S3.'),
    ],
  },

  // ─────────────────────────────────────────────── node-performance-security
  {
    id: 'node-performance-security',
    title: t('الـ Performance والـ Security في Node', 'Node.js Performance and Security'),
    summary: t(
      'إزاي تقيس قبل ما تحسّن (profiling، event loop delay، memory leaks)، وأهم ثغرات Node وإزاي تتقيها: dependencies، ReDoS، prototype pollution، والـ permission model.',
      'Measure before optimizing (profiling, event loop delay, memory leaks), and the key Node vulnerabilities and defenses: dependencies, ReDoS, prototype pollution and the permission model.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    prerequisites: ['node-concurrency', 'node-process-env'],
    objectives: [
      t('تقيس الـ event loop delay وتعمل CPU profile', 'Measure event loop delay and take a CPU profile'),
      t('تلاقي memory leak بالـ heap snapshots', 'Find a memory leak with heap snapshots'),
      t('تأمّن الـ dependencies وتتجنب ReDoS و prototype pollution', 'Secure dependencies and avoid ReDoS and prototype pollution'),
      t('تعرف الـ permission model الجديد في Node', 'Know Node\'s new permission model'),
    ],
    sections: [
      sec('measure', t('قيس الأول', 'Measure first'), [
        p(
          "أكبر غلطة في الـ performance إنك تخمّن. في Node فيه 3 أسئلة: هل الـ event loop متعطّل؟ (CPU) هل الـ memory بتزيد ومش بتنزل؟ (leak) هل الـ I/O بطيء؟ (DB/network). كل سؤال ليه أداة.",
          'The biggest performance mistake is guessing. In Node ask three questions: is the event loop blocked? (CPU) Is memory growing without dropping? (leak) Is I/O slow? (DB/network). Each has a tool.',
        ),
        code('javascript', `
          import { monitorEventLoopDelay, performance } from 'node:perf_hooks';

          const h = monitorEventLoopDelay({ resolution: 20 });
          h.enable();
          setInterval(() => {
            console.log('loop p99 delay ms:', (h.percentile(99) / 1e6).toFixed(1),
                        'ELU:', performance.eventLoopUtilization().utilization.toFixed(2));
            h.reset();
          }, 5000).unref();
        `, {
          notes: [
            [6, 'p99 فوق 50-100ms = في حاجة بتعطّل الـ loop.', 'p99 above 50-100ms means something is blocking the loop.'],
            [7, 'ELU قريب من 1 = الـ thread مشغول طول الوقت (CPU saturated).', 'ELU near 1 means the thread is always busy (CPU-saturated).'],
          ],
          output: 'loop p99 delay ms: 21.3 ELU: 0.18',
        }),
        code('bash', `
          # load test
          npx autocannon -c 100 -d 20 http://localhost:3000/products

          # CPU profile -> open the .cpuprofile in Chrome DevTools
          node --cpu-prof src/server.js

          # live debugging with DevTools (chrome://inspect)
          node --inspect src/server.js
        `),
      ]),
      sec('quick-wins', t('تحسينات بتفرق فعلا', 'Optimizations that actually matter'), [
        table(
          [t('المشكلة', 'Problem'), t('الحل', 'Fix')],
          [t('N+1 queries', 'N+1 queries'), t('`populate`/joins أو batching (DataLoader)', '`populate`/joins or batching (DataLoader)')],
          [t('نفس الداتا بتتحسب كل request', 'Same data recomputed per request'), t('cache في Redis مع TTL', 'Cache in Redis with a TTL')],
          [t('JSON ضخم', 'Huge JSON'), t('pagination أو streaming', 'Pagination or streaming')],
          [t('awaits ورا بعض ومستقلين', 'Independent sequential awaits'), t('`Promise.all`', '`Promise.all`')],
          [t('Sync APIs في الـ handlers', 'Sync APIs in handlers'), t('async versions', 'Async versions')],
          [t('Responses كبيرة', 'Large responses'), t('compression في الـ reverse proxy', 'Compression at the reverse proxy')],
        ),
        code('javascript', `
          // sequential: ~300ms
          const user = await getUser(id);
          const orders = await getOrders(id);
          const recs = await getRecommendations(id);

          // parallel: ~max(100,100,100) = ~100ms
          const [user2, orders2, recs2] = await Promise.all([getUser(id), getOrders(id), getRecommendations(id)]);
        `),
        tip(
          "شغّل Node بـ `NODE_ENV=production`. مكتبات كتير (Express منها) بتعمل caching وبتقلل الـ logging والـ checks في الـ mode ده.",
          'Run with `NODE_ENV=production`. Many libraries (Express included) enable caching and reduce logging and checks in that mode.',
        ),
      ]),
      sec('leaks', t('الـ Memory leaks', 'Memory leaks'), [
        p(
          "الـ leak في JS = حاجة لسه فيها reference فالـ GC مش قادر يمسحها. الأسباب الشائعة: cache في `Map` من غير حد، listeners مش بتتشال، timers مش بتتلغي، و closures ماسكة objects كبيرة.",
          'A JS leak is something still referenced so the GC cannot free it. Common causes: an unbounded `Map` cache, listeners never removed, timers never cleared, and closures holding large objects.',
        ),
        code('javascript', `
          // LEAK: grows forever
          const cache = new Map();
          app.get('/user/:id', async (req, res) => {
            if (!cache.has(req.params.id)) cache.set(req.params.id, await loadUser(req.params.id));
            res.json(cache.get(req.params.id));
          });

          // FIX: bounded LRU with TTL
          import { LRUCache } from 'lru-cache';
          const users = new LRUCache({ max: 5000, ttl: 60_000 });
        `),
        ol(
          ["شغّل بـ `--inspect` وافتح Memory tab في Chrome DevTools.", 'Run with `--inspect` and open the Memory tab in Chrome DevTools.'],
          ["خد heap snapshot، اعمل load (مثلا 1000 request)، خد snapshot تاني.", 'Take a heap snapshot, apply load (e.g. 1000 requests), take another.'],
          ["قارن (Comparison view): الـ constructor اللي عدده بيزيد ومش بيقل هو المشتبه.", 'Compare (Comparison view): the constructor whose count keeps growing is the suspect.'],
          ["بص على الـ Retainers عشان تعرف مين ماسك الـ reference.", 'Inspect Retainers to see who holds the reference.'],
        ),
      ]),
      sec('deps', t('أمان الـ dependencies', 'Dependency security'), [
        p(
          "مشروع Express عادي فيه مئات الـ packages في `node_modules`، وكل واحدة كود بيتنفذ بكامل صلاحيات الـ process. هجمات supply chain (packages متخترقة، typosquatting زي `expres`) حقيقية ومتكررة.",
          'A typical Express project has hundreds of packages in `node_modules`, each running with the full privileges of your process. Supply-chain attacks (compromised packages, typosquats like `expres`) are real and recurring.',
        ),
        code('bash', `
          npm audit --omit=dev            # known CVEs in production deps
          npm ci                          # exact install from lockfile in CI
          npm install --ignore-scripts    # block install scripts for untrusted packages
          npx npm-check-updates           # see outdated deps
        `),
        best(
          "اعمل commit للـ lockfile، استخدم `npm ci` في الـ CI، فعّل Dependabot/Renovate، وقبل ما تضيف package بص على عدد الـ downloads والـ maintainers وآخر تحديث.",
          'Commit the lockfile, use `npm ci` in CI, enable Dependabot/Renovate, and before adding a package check downloads, maintainers and last update.',
        ),
      ]),
      sec('vulns', t('ثغرات خاصة بـ Node/JS', 'Node/JS-specific vulnerabilities'), [
        h('ReDoS', 'ReDoS'),
        p(
          "regex فيه nested quantifiers زي `^(a+)+$` بيعمل catastrophic backtracking: input طوله 30 حرف ممكن ياخد ثواني، وبما إن الـ loop واحد، السيرفر كله يقف.",
          'A regex with nested quantifiers like `^(a+)+$` causes catastrophic backtracking: a 30-character input can take seconds, and since there is one loop, the whole server freezes.',
        ),
        code('javascript', `
          const bad = /^(\\w+\\s?)*$/;
          console.time('redos');
          bad.test('aaaaaaaaaaaaaaaaaaaaaaaaaaaa!');
          console.timeEnd('redos');
        `, { output: 'redos: 4.8s' }),
        h('Prototype pollution', 'Prototype pollution'),
        p(
          "لو عملت deep merge لـ JSON جاي من user في object، الـ key `__proto__` ممكن يعدّل `Object.prototype` لكل الـ objects في التطبيق — مثلا يضيف `isAdmin: true`.",
          'If you deep-merge user JSON into an object, a `__proto__` key can modify `Object.prototype` for every object in the app — e.g. adding `isAdmin: true`.',
        ),
        code('javascript', `
          function naiveMerge(target, src) {
            for (const k in src) {
              if (typeof src[k] === 'object') naiveMerge(target[k] ??= {}, src[k]);
              else target[k] = src[k];
            }
          }
          naiveMerge({}, JSON.parse('{"__proto__": {"isAdmin": true}}'));
          console.log({}.isAdmin);
        `, {
          notes: [[7, '`JSON.parse` بيعمل `__proto__` كـ own key عادي، والـ merge بيمشي فيه.', '`JSON.parse` creates `__proto__` as a normal own key, and the merge walks into it.']],
          output: 'true',
        }),
        ul(
          ["اعمل validation بـ schema (zod) يرفض الـ keys الغير معروفة.", 'Validate with a schema (zod) that strips unknown keys.'],
          ["استخدم `Object.create(null)` أو `Map` للـ dictionaries.", 'Use `Object.create(null)` or `Map` for dictionaries.'],
          ["ممكن تشغّل بـ `--disable-proto=delete`.", 'You can run with `--disable-proto=delete`.'],
        ),
        h('Permission model', 'Permission model'),
        version(
          "الـ Permission Model بقى stable في Node 23.5/22.13: `node --permission --allow-fs-read=./data app.js`. أي محاولة تقرا برا `./data` أو تعمل `child_process` من غير `--allow-child-process` هترمي `ERR_ACCESS_DENIED`.",
          'The Permission Model is stable since Node 23.5/22.13: `node --permission --allow-fs-read=./data app.js`. Any attempt to read outside `./data` or spawn without `--allow-child-process` throws `ERR_ACCESS_DENIED`.',
        ),
        table(
          [t('الخطر', 'Risk'), t('الدفاع', 'Defense')],
          [t('Injection (SQL/NoSQL/command)', 'Injection (SQL/NoSQL/command)'), t('parameterized queries، schemas، `execFile`', 'Parameterized queries, schemas, `execFile`')],
          [t('Secrets في الكود', 'Secrets in code'), t('env vars + secret manager', 'Env vars + secret manager')],
          [t('DoS بـ body كبير', 'DoS via large bodies'), t('body limits + rate limiting', 'Body limits + rate limiting')],
          [t('Error details للـ client', 'Error details to clients'), t('رسائل عامة في production', 'Generic messages in production')],
          [t('تشغيل كـ root', 'Running as root'), t('`USER node` في Docker', '`USER node` in Docker')],
        ),
        info(
          "الـ HTTP-level security (helmet، CORS، rate limiting، JWT) هنطبقها عمليا في [[express-security]]، والصورة الكاملة في [[security]].",
          'HTTP-level security (helmet, CORS, rate limiting, JWT) is applied hands-on in [[express-security]], with the full picture in [[security]].',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('مقياس ELU قريب من 1 معناه إيه؟', 'What does an ELU near 1 mean?'),
        options: [t('الـ loop فاضي', 'The loop is idle'), t('الـ main thread مشغول طول الوقت', 'The main thread is busy all the time'), t('memory leak', 'A memory leak'), t('الـ I/O بطيء', 'I/O is slow')],
        answer: 1,
        explanation: t('Event Loop Utilization = نسبة الوقت اللي الـ loop كان بيشتغل فيه.', 'Event Loop Utilization = fraction of time the loop was busy.'),
        difficulty: 'advanced',
      },
      {
        q: t('أنهي ده أشيع سبب لـ memory leak في Express؟', 'Which is the most common cause of a memory leak in Express?'),
        options: [t('استخدام const', 'Using const'), t('Map كـ cache من غير حد', 'An unbounded Map used as a cache'), t('async/await', 'async/await'), t('`res.json` كتير', 'Calling `res.json` often')],
        answer: 1,
        explanation: t('بيكبر مع كل key جديد ومش بيتمسح أبدا.', 'It grows with every new key and is never cleared.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ReDoS خطير في Node بالذات ليه؟', 'Why is ReDoS especially dangerous in Node?'),
        options: [t('عشان regex بطيء في V8', 'Regex is slow in V8'), t('عشان الـ regex بيتنفذ على الـ main thread الوحيد فبيوقف كل الـ requests', 'Regex runs on the single main thread, freezing all requests'), t('عشان Node مابيدعمش regex', 'Node lacks regex support'), t('مش خطير', 'It is not dangerous')],
        answer: 1,
        explanation: t('request واحد خبيث يقدر يوقف السيرفر.', 'One malicious request can freeze the server.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Safe merge', 'Safe merge'),
        difficulty: 'advanced',
        requirements: [
          t('اكتب `safeMerge(target, src)` يعمل deep merge', 'Write `safeMerge(target, src)` that deep-merges'),
          t('يتجاهل `__proto__` و `constructor` و `prototype`', 'Ignore `__proto__`, `constructor` and `prototype`'),
          t('يدمج plain objects بس، والـ arrays تستبدل', 'Merge only plain objects; arrays replace'),
        ],
        solution: {
          lang: 'javascript',
          code: `const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
const isPlain = (v) => v !== null && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;

export function safeMerge(target, src) {
  for (const key of Object.keys(src)) {
    if (BLOCKED.has(key)) continue;
    const value = src[key];
    if (isPlain(value)) {
      if (!isPlain(target[key])) target[key] = {};
      safeMerge(target[key], value);
    } else {
      target[key] = value;
    }
  }
  return target;
}

safeMerge({}, JSON.parse('{"__proto__": {"isAdmin": true}}'));
console.log({}.isAdmin); // undefined`,
        },
        explanation: t('`Object.keys` بيرجع own keys بس، والـ blocklist بتمنع الوصول للـ prototype chain. `isPlain` بيمنع الدخول في class instances أو Dates.', '`Object.keys` returns only own keys and the blocklist prevents reaching the prototype chain. `isPlain` avoids recursing into class instances or Dates.'),
      },
    ],
    interview: [
      {
        q: t('الـ memory في production بتزيد لحد ما الـ container يتعمله OOMKill كل يومين. خطواتك؟', 'Production memory grows until the container is OOM-killed every two days. Your steps?'),
        a: t(
          '(1) أأكد إنه leak مش مجرد heap صغير: أراقب `heapUsed` بعد GC على مدار وقت. (2) أعمل repro محلي بـ load test. (3) heap snapshots قبل وبعد وأقارن، وأتتبع الـ retainers. (4) المشتبهين المعتادين: caches من غير حد، listeners، timers، closures في global arrays. (5) أصلّح وأضيف alert على الـ memory trend. في الأثناء ممكن `--max-old-space-size` مناسب لحجم الـ container.',
          '(1) Confirm it is a leak, not just a small heap: watch post-GC `heapUsed` over time. (2) Reproduce locally with a load test. (3) Take heap snapshots before and after, compare, follow retainers. (4) Usual suspects: unbounded caches, listeners, timers, closures in global arrays. (5) Fix and add an alert on the memory trend. Meanwhile set `--max-old-space-size` appropriate to the container.',
        ),
        level: 'advanced',
        kind: 'debugging',
      },
      {
        q: t('إزاي تقلل مخاطر الـ supply chain في مشروع Node؟', 'How do you reduce supply-chain risk in a Node project?'),
        a: t(
          'lockfile متعمله commit و `npm ci`، `npm audit` في الـ CI، Dependabot/Renovate، تقليل عدد الـ dependencies، مراجعة أي package جديد، `--ignore-scripts` لما ينفع، وفي الـ runtime: least privilege (user مش root، permission model، network egress محدود).',
          'Committed lockfile and `npm ci`, `npm audit` in CI, Dependabot/Renovate, fewer dependencies, reviewing new packages, `--ignore-scripts` where possible, and least privilege at runtime (non-root user, permission model, restricted network egress).',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['node-concurrency', 'express-security', 'security', 'scalability'],
    realWorld: [
      t('حادثة event-stream (2018): package شهير اتضاف له dependency بتسرق bitcoin wallets.', 'The event-stream incident (2018): a popular package gained a dependency that stole bitcoin wallets.'),
      t('Cloudflare وقع عالميا في 2019 بسبب regex عمل catastrophic backtracking.', 'Cloudflare had a global outage in 2019 caused by a catastrophically backtracking regex.'),
    ],
  },
];

export default lessons;
