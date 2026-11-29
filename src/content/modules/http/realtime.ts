import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ───────────────────────────── 10. Real-time
  {
    id: 'http-realtime',
    title: t('الـ Real-time: Polling و SSE و WebSockets', 'Real-time: Polling, SSE and WebSockets'),
    summary: t(
      'إزاي السيرفر يبعت updates للـ browser من غير ما يستنى request: short polling و long polling و Server-Sent Events و WebSockets — وإمتى تختار كل واحد.',
      'How a server pushes updates to the browser without waiting for a request: short polling, long polling, Server-Sent Events and WebSockets — and when to choose each.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: t('اتصالات متقدمة', 'Advanced Connections'),
    prerequisites: ['http-versions', 'http-message-anatomy'],
    objectives: [
      t('تفهم ليه الـ request/response model مش كفاية للـ real-time', 'Understand why the request/response model falls short for real-time'),
      t('تطبق SSE بـ `EventSource` وسيرفر Node', 'Implement SSE with `EventSource` and a Node server'),
      t('تشرح الـ WebSocket upgrade handshake والـ frames', 'Explain the WebSocket upgrade handshake and frames'),
      t('تختار بين الأربع طرق وتعرف تحديات الـ scaling', 'Choose between the four approaches and know their scaling challenges'),
    ],
    sections: [
      sec('problem', t('المشكلة: الـ HTTP العميل هو اللي بيبدأ', 'The problem: in HTTP the client always starts'), [
        p(
          "في HTTP العادي السيرفر مايقدرش يبعت حاجة غير رد على request. طيب لو عايز تعرض حالة الأوردر بتاعك (\"المندوب في الطريق\") أو رسالة شات جديدة أو سعر سهم بيتغير؟ لازم بشكل ما السيرفر \"يزق\" البيانات. فيه 4 حلول، من الأبسط للأقوى.",
          "In plain HTTP the server can only send something in response to a request. What if you need to show order status (\"the courier is on the way\"), a new chat message or a changing stock price? Somehow the server has to \"push\" data. There are four solutions, from simplest to most powerful.",
        ),
        diagram(`
          sequenceDiagram
            participant C as Client
            participant S as Server
            Note over C,S: Short polling
            C->>S: GET /status
            S-->>C: no change
            C->>S: GET /status (every 5s)
            S-->>C: changed
            Note over C,S: Long polling
            C->>S: GET /status?since=41
            Note right of S: hold until event or 30s timeout
            S-->>C: event 42
            C->>S: GET /status?since=42
            Note over C,S: SSE
            C->>S: GET /events (Accept: text/event-stream)
            S-->>C: event 1
            S-->>C: event 2 (same response, kept open)
            Note over C,S: WebSocket
            C->>S: GET /ws Upgrade: websocket
            S-->>C: 101 Switching Protocols
            C->>S: frame
            S-->>C: frame
        `, t('الأربع طرق جنب بعض', 'The four approaches side by side')),
      ]),
      sec('polling', t('Short و Long Polling', 'Short and long polling')
      , [
        p(
          "الـ **short polling**: كل N ثانية `setInterval` يعمل fetch. سهل جداً وشغال مع أي infrastructure، بس أغلب الـ requests بترجع \"مفيش جديد\" (هدر)، والـ latency لحد N ثانية. مناسب لحاجة زي dashboard بيتحدث كل دقيقة.",
          "**Short polling**: `setInterval` fetches every N seconds. Trivial and works with any infrastructure, but most requests return \"nothing new\" (waste), and latency is up to N seconds. Fine for a dashboard that refreshes every minute.",
        ),
        p(
          "الـ **long polling**: العميل يبعت request، والسيرفر **يمسكه** مفتوح لحد ما يحصل event أو timeout (مثلاً 30 ثانية)، ويرد، والعميل يبعت request جديد على طول. الـ latency قريبة من الـ real-time، بس كل event = request كامل بالـ headers، والسيرفر لازم يمسك connections كتير مفتوحة.",
          "**Long polling**: the client sends a request and the server **holds** it open until an event occurs or a timeout (e.g. 30 s) passes, then responds, and the client immediately re-requests. Latency is near real-time, but each event costs a full request with headers, and the server must hold many open connections.",
        ),
        code('javascript', `
          async function poll(since = 0) {
            while (true) {
              try {
                const res = await fetch(\`/api/orders/9812/events?since=\${since}\`);
                if (res.status === 200) {
                  const events = await res.json();
                  events.forEach(render);
                  since = events.at(-1)?.id ?? since;
                }
                // 204 = timeout with no news -> loop immediately
              } catch {
                await new Promise(r => setTimeout(r, 3000)); // back off on network errors
              }
            }
          }
        `, {
          title: t('Long polling client', 'Long polling client'),
          notes: [
            [4, 'الـ `since` بيضمن إننا مانفقدش events حصلت بين request والتاني.', '`since` ensures no events are lost between requests.'],
            [12, 'لو الشبكة وقعت متعملش loop سريع يضرب السيرفر.', 'If the network fails, avoid a tight loop hammering the server.'],
          ],
        }),
      ]),
      sec('sse', t('الـ Server-Sent Events (SSE)', 'Server-Sent Events (SSE)'), [
        p(
          "الـ **SSE** هو HTTP response عادي بـ `Content-Type: text/event-stream` مبيخلصش: السيرفر يفضل يكتب فيه events. ده **اتجاه واحد** (server → client)، نص بس، وفوق HTTP عادي — فبيعدي من الـ proxies والـ CDNs ومعاه الـ cookies والـ auth العادية. والـ browser عنده `EventSource` بيعمل **reconnect أوتوماتيك** ويبعت `Last-Event-ID` عشان تكمل من مكان ما وقفت.",
          "**SSE** is an ordinary HTTP response with `Content-Type: text/event-stream` that never ends: the server keeps writing events into it. It is **one-way** (server → client), text-only, and runs over plain HTTP — so it passes proxies and CDNs and uses normal cookies and auth. Browsers provide `EventSource`, which **reconnects automatically** and sends `Last-Event-ID` so you can resume where you left off.",
        ),
        code('javascript', `
          // server.js (Express)
          app.get('/api/orders/:id/stream', (req, res) => {
            res.set({
              'Content-Type': 'text/event-stream',
              'Cache-Control': 'no-cache',
              'X-Accel-Buffering': 'no',
            });
            res.flushHeaders();

            const send = (evt) => res.write(\`id: \${evt.id}\\nevent: status\\ndata: \${JSON.stringify(evt)}\\n\\n\`);
            const unsubscribe = orderEvents.subscribe(req.params.id, send);
            const ping = setInterval(() => res.write(': ping\\n\\n'), 15000);

            req.on('close', () => { clearInterval(ping); unsubscribe(); });
          });
        `, {
          title: t('سيرفر SSE', 'SSE server'),
          notes: [
            [6, 'بيقول لـ Nginx ميعملش buffering — من غيره الـ events هتتأخر.', 'Tells Nginx not to buffer — otherwise events get delayed.'],
            [10, 'كل event: سطور `field: value` وبعدها سطر فاضي.', 'Each event is `field: value` lines followed by a blank line.'],
            [12, 'الـ comment (`:`) كل 15 ثانية بيمنع الـ proxies تقفل الاتصال الـ idle.', 'A comment (`:`) every 15 s keeps proxies from closing the idle connection.'],
            [14, 'لازم تنضف لما العميل يقفل، وإلا memory leak.', 'Clean up when the client disconnects, or you leak memory.'],
          ],
        }),
        code('javascript', `
          const es = new EventSource('/api/orders/9812/stream', { withCredentials: true });
          es.addEventListener('status', (e) => {
            const evt = JSON.parse(e.data);
            showStatus(evt.status); // "preparing" -> "on_the_way" -> "delivered"
          });
          es.onerror = () => console.log('disconnected, browser will retry');
        `, {
          title: t('العميل', 'Client'),
          output: `
            id: 17
            event: status
            data: {"id":17,"status":"on_the_way"}
          `,
        }),
        info(
          "على HTTP/1.1 الـ browser عنده حد 6 connections لكل origin، فلو فتحت SSE في 6 tabs الـ site هيقف. على HTTP/2 الـ SSE stream واحد من streams كتير على نفس الـ connection، فالمشكلة دي بتختفي. ده كمان السبب إن ChatGPT-style streaming للـ LLMs بيستخدم SSE.",
          "On HTTP/1.1 browsers allow 6 connections per origin, so SSE open in 6 tabs freezes the site. On HTTP/2 an SSE stream is one of many streams on the same connection, so the problem disappears. SSE is also what LLM chat UIs typically use to stream tokens.",
        ),
      ]),
      sec('websockets', t('الـ WebSockets', 'WebSockets'), [
        p(
          "الـ **WebSocket** بروتوكول مستقل (RFC 6455) بيبدأ كـ HTTP request وبعدين \"يتحول\". العميل بيبعت `Upgrade: websocket`، والسيرفر يرد `101 Switching Protocols`، ومن اللحظة دي الـ TCP connection مبقاش HTTP: الطرفين يبعتوا **frames** (text أو binary) في **الاتجاهين** في أي وقت، بـ overhead من 2 لـ 14 byte بس لكل frame.",
          "**WebSocket** is a separate protocol (RFC 6455) that starts as an HTTP request and then \"switches\". The client sends `Upgrade: websocket`, the server answers `101 Switching Protocols`, and from then on the TCP connection is no longer HTTP: both sides send **frames** (text or binary) in **both directions** at any time, with only 2–14 bytes of overhead per frame.",
        ),
        code('http', `
          GET /ws/chat HTTP/1.1
          Host: chat.example.com
          Upgrade: websocket
          Connection: Upgrade
          Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
          Sec-WebSocket-Version: 13
          Origin: https://app.example.com

          HTTP/1.1 101 Switching Protocols
          Upgrade: websocket
          Connection: Upgrade
          Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
        `, {
          notes: [
            [5, 'رقم عشوائي؛ السيرفر يرجعه متعمله hash مع GUID ثابت عشان يثبت إنه فاهم WebSocket (مش أمان).', 'A random nonce; the server returns it hashed with a fixed GUID to prove it understands WebSocket (not security).'],
            [7, 'الـ WebSocket **مش بيخضع للـ CORS**! لازم السيرفر يفحص الـ `Origin` بنفسه وإلا أي موقع يفتح socket بالـ cookies بتاعتك (CSWSH).', 'WebSockets are **not covered by CORS**! The server must check `Origin` itself, or any site can open a socket with your cookies (CSWSH).'],
          ],
        }),
        code('javascript', `
          import { WebSocketServer } from 'ws';

          const wss = new WebSocketServer({ port: 8080 });
          wss.on('connection', (socket, req) => {
            if (req.headers.origin !== 'https://app.example.com') return socket.close(1008, 'bad origin');

            socket.on('message', (raw) => {
              const msg = JSON.parse(raw.toString());
              for (const client of wss.clients) {
                if (client.readyState === client.OPEN) client.send(JSON.stringify({ from: msg.user, text: msg.text }));
              }
            });
          });

          // Browser
          const ws = new WebSocket('wss://chat.example.com/ws/chat');
          ws.onmessage = (e) => appendMessage(JSON.parse(e.data));
          ws.onopen = () => ws.send(JSON.stringify({ user: 'Mona', text: 'السلام عليكم' }));
        `, {
          notes: [
            [5, 'فحص الـ Origin يدوي — الحماية من CSWSH.', 'Manual Origin check — protection against CSWSH.'],
            [16, 'استخدم `wss://` (WebSocket فوق TLS) دايماً في production.', 'Always use `wss://` (WebSocket over TLS) in production.'],
          ],
        }),
        warn(
          "الـ `WebSocket` في الـ browser **مفيهوش reconnect أوتوماتيك**. لازم تكتب reconnect بـ exponential backoff + jitter، وheartbeat (ping/pong) عشان تكتشف الاتصالات الميتة، وطريقة تكمل الرسايل اللي فاتت. مكتبات زي Socket.IO بتعمل ده (بس بروتوكولها الخاص فوق WebSocket — مش WebSocket خام).",
          "The browser `WebSocket` has **no automatic reconnect**. You must write reconnect logic with exponential backoff + jitter, a heartbeat (ping/pong) to detect dead connections, and a way to catch up on missed messages. Libraries such as Socket.IO do this (but with their own protocol on top of WebSocket — not raw WebSocket).",
        ),
      ]),
      sec('choosing', t('تختار إيه؟ والـ scaling', 'Which to choose, and scaling'), [
        table(
          [t('الخاصية', 'Aspect'), 'Short polling', 'Long polling', 'SSE', 'WebSocket'],
          [t('الاتجاه', 'Direction'), 'C→S', t('S→C (تقريباً)', 'S→C (effectively)'), 'S→C', t('الاتنين', 'Both')],
          [t('الـ latency', 'Latency'), t('لحد N ثانية', 'Up to N s'), t('قليلة', 'Low'), t('قليلة', 'Low'), t('الأقل', 'Lowest')],
          [t('البروتوكول', 'Protocol'), 'HTTP', 'HTTP', 'HTTP', t('WebSocket بعد upgrade', 'WebSocket after upgrade')],
          [t('reconnect أوتوماتيك', 'Auto reconnect'), '—', t('إنت', 'You'), t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('Binary', 'Binary'), t('أيوه', 'Yes'), t('أيوه', 'Yes'), t('نص بس', 'Text only'), t('أيوه', 'Yes')],
          [t('أمثلة', 'Examples'), t('dashboard كل دقيقة', 'Minute-level dashboard'), t('fallback قديم', 'Legacy fallback'), t('تتبع أوردر، notifications، LLM streaming', 'Order tracking, notifications, LLM streaming'), t('شات، ألعاب، تعديل جماعي', 'Chat, games, collaborative editing')],
        ),
        p(
          "الـ **scaling**: الـ SSE والـ WebSocket بيمسكوا connection مفتوح لكل مستخدم، فالسيرفر لازم يكون non-blocking (Node و Go كويسين؛ PHP-FPM التقليدي مش مناسب — Laravel بيستخدم **Reverb** server منفصل لده). ولو عندك أكتر من instance، المستخدم A على سيرفر 1 والمستخدم B على سيرفر 2 — لازم **pub/sub** (زي Redis) عشان الرسالة توصل للكل. وفي الـ load balancer الـ timeouts لازم تبقى طويلة كفاية.",
          "**Scaling**: SSE and WebSockets hold an open connection per user, so the server must be non-blocking (Node and Go do well; classic PHP-FPM does not — Laravel uses a separate **Reverb** server for this). With several instances, user A sits on server 1 and user B on server 2 — you need **pub/sub** (e.g. Redis) to fan messages out. And load balancer timeouts must be long enough.",
        ),
        diagram(`
          flowchart LR
            U1["User A"] -- ws --> I1["Instance 1"]
            U2["User B"] -- ws --> I2["Instance 2"]
            I1 -- publish --> R["Redis pub/sub"]
            R -- deliver --> I1
            R -- deliver --> I2
        `, t('الـ fan-out بين instances بـ Redis', 'Fan-out across instances via Redis')),
        mistake(
          "تختار WebSocket لكل حاجة. لو البيانات رايحة اتجاه واحد (notifications، progress، تتبع أوردر) الـ SSE أبسط بكتير: HTTP عادي، auth عادي، reconnect جاهز، وبيعدي من كل الـ proxies.",
          "Picking WebSocket for everything. When data flows one way (notifications, progress, order tracking), SSE is far simpler: plain HTTP, normal auth, built-in reconnect, and it passes every proxy.",
        ),
        best(
          "ابدأ بأبسط حل يحقق الـ latency المطلوبة. SSE للـ server push، WebSocket للتفاعل الثنائي عالي التردد. في الحالتين: heartbeat، reconnect بـ backoff، IDs للـ events عشان الـ resume، و pub/sub لما تعمل scale.",
          "Start with the simplest option meeting your latency needs. SSE for server push, WebSocket for high-frequency two-way interaction. Either way: heartbeats, backoff reconnects, event IDs for resume, and pub/sub when you scale out.",
        ),
        version(
          "الـ **WebTransport** (فوق HTTP/3) بقى متاح في Chrome و Firefox وبيدي streams و datagrams غير مرتبة — مفيد للألعاب والـ media، بس لسه مش بديل عام للـ WebSocket.",
          "**WebTransport** (over HTTP/3) is available in Chrome and Firefox and offers streams plus unordered datagrams — useful for games and media, but not yet a general WebSocket replacement.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أبسط اختيار لتتبع حالة أوردر لايف من السيرفر للعميل؟', 'Simplest choice for live server-to-client order status?'),
        options: [t('WebSocket', 'WebSocket'), t('SSE', 'SSE'), t('Short polling كل ثانية', 'Short polling every second'), t('WebRTC', 'WebRTC')],
        answer: 1,
        explanation: t('اتجاه واحد + reconnect أوتوماتيك + HTTP عادي.', 'One-way, automatic reconnect, plain HTTP.'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ status code اللي بيرجع في WebSocket handshake ناجح؟', 'Status code of a successful WebSocket handshake?'),
        options: [t('200', '200'), t('101', '101'), t('204', '204'), t('302', '302')],
        answer: 1,
        explanation: t('101 Switching Protocols.', '101 Switching Protocols.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه لازم تفحص `Origin` في WebSocket server؟', 'Why must a WebSocket server check `Origin`?'),
        options: [t('عشان الأداء', 'Performance'), t('عشان الـ WebSocket مش بيخضع للـ CORS والـ cookies بتتبعت في الـ handshake', 'WebSockets bypass CORS and cookies are sent in the handshake'), t('عشان HTTP/2', 'Because of HTTP/2'), t('مش لازم', 'It is not needed')],
        answer: 1,
        explanation: t('من غيره بيحصل Cross-Site WebSocket Hijacking.', 'Otherwise Cross-Site WebSocket Hijacking is possible.'),
        difficulty: 'advanced',
      },
      {
        q: t('عندك 3 instances للـ chat server. إزاي رسالة من مستخدم على instance 1 توصل لمستخدم على instance 3؟', 'You run 3 chat server instances. How does a message from a user on instance 1 reach one on instance 3?'),
        options: [t('Sticky sessions بس', 'Sticky sessions alone'), t('Pub/sub مشترك زي Redis', 'Shared pub/sub such as Redis'), t('مستحيل', 'Impossible'), t('الـ browser بيوصلهم', 'The browser relays it')],
        answer: 1,
        explanation: t('الـ sticky sessions بتثبت المستخدم على instance بس مش بتوصل الرسايل بين الـ instances.', 'Sticky sessions pin a user to an instance but do not move messages between instances.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Progress bar لـ export طويل بـ SSE', 'An SSE progress bar for a long export'),
        difficulty: 'intermediate',
        requirements: [
          t('endpoint `GET /api/exports/:id/progress` يبعت event `progress` كل ثانية بنسبة من 0 لـ 100، وبعدها event `done` فيه رابط الملف', 'An endpoint `GET /api/exports/:id/progress` emitting a `progress` event each second (0–100) then a `done` event with the file URL'),
          t('العميل يعرض النسبة ويقفل الـ `EventSource` لما يوصل `done`', 'The client displays progress and closes the `EventSource` on `done`'),
          t('نضف الـ interval لو العميل قفل', 'Clear the interval if the client disconnects'),
        ],
        solution: {
          lang: 'javascript',
          code: `// server
app.get('/api/exports/:id/progress', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  res.flushHeaders();
  let pct = 0;
  const timer = setInterval(() => {
    pct += 10;
    res.write(\`event: progress\\ndata: \${pct}\\n\\n\`);
    if (pct >= 100) {
      res.write(\`event: done\\ndata: \${JSON.stringify({ url: '/files/export-' + req.params.id + '.csv' })}\\n\\n\`);
      clearInterval(timer);
      res.end();
    }
  }, 1000);
  req.on('close', () => clearInterval(timer));
});

// client
const es = new EventSource('/api/exports/7/progress');
es.addEventListener('progress', (e) => (bar.value = Number(e.data)));
es.addEventListener('done', (e) => {
  es.close(); // otherwise EventSource reconnects after res.end()
  location.href = JSON.parse(e.data).url;
});`,
        },
        explanation: t('خلي بالك: لو السيرفر قفل الـ stream والعميل مقفلش الـ `EventSource`، هيعمل reconnect ويبدأ من الأول.', 'Note: if the server ends the stream and the client does not close the `EventSource`, it reconnects and starts over.'),
      },
    ],
    interview: [
      {
        q: t('قارن بين WebSockets و SSE و long polling.', 'Compare WebSockets, SSE and long polling.'),
        a: t(
          'الـ long polling: request معلق لحد event، يشتغل في كل حتة بس كل event = request كامل. الـ SSE: response HTTP واحد مفتوح بيبعت events نصية من السيرفر بس، مع reconnect و `Last-Event-ID` جاهزين، وممتاز على HTTP/2. الـ WebSocket: upgrade لبروتوكول full-duplex بـ frames صغيرة، أقل latency وbinary، بس محتاج reconnect و heartbeat و Origin check يدوي وبنية تحتية تدعم الـ upgrade. للـ server push أختار SSE؛ للتفاعل الثنائي (شات، ألعاب، collaborative editing) WebSocket.',
          'Long polling: a request held until an event; works everywhere but each event costs a full request. SSE: one open HTTP response streaming text events server-to-client, with built-in reconnect and `Last-Event-ID`, excellent over HTTP/2. WebSocket: an upgrade to a full-duplex protocol with small frames, lowest latency and binary support, but you handle reconnect, heartbeats and Origin checks yourself and need infrastructure that supports upgrades. For server push I pick SSE; for two-way interaction (chat, games, collaborative editing) WebSocket.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تعمل scale لـ 1 مليون WebSocket connection؟', 'How would you scale to 1 million WebSocket connections?')],
      },
      {
        q: t('صمم إشعارات real-time لتطبيق توصيل أكل.', 'Design real-time notifications for a food-delivery app.'),
        a: t(
          'العميل محتاج updates لحالة الأوردر والمندوب (اتجاه واحد) → SSE لكل مستخدم مسجل، endpoint واحد بيعمل multiplex لكل الأوردرات بتاعته. الـ services (المطبخ، التوصيل) بتنشر events في broker (Redis Streams أو Kafka)، والـ gateway instances بتشترك وتوصل للمستخدمين المتصلين. كل event ليه id للـ resume بـ `Last-Event-ID`. موقع المندوب كل 5 ثواني ممكن يبقى نفس الـ stream. للمستخدمين المش متصلين: push notifications (FCM/APNs). والـ app المندوب نفسه ممكن يستخدم WebSocket لو فيه تفاعل ثنائي كتير.',
          'Customers need order and courier status updates (one-way) → SSE per logged-in user, one endpoint multiplexing all their orders. Services (kitchen, delivery) publish events to a broker (Redis Streams or Kafka), and gateway instances subscribe and push to connected users. Each event has an id for resume via `Last-Event-ID`. Courier location every 5 s can ride the same stream. For disconnected users: push notifications (FCM/APNs). The courier app itself might use WebSocket if it has heavy two-way interaction.',
        ),
        level: 'advanced',
        kind: 'system-design',
      },
    ],
    related: ['http-versions', 'http-proxies-debugging', 'node', 'laravel', 'caching-messaging', 'scalability'],
    realWorld: [
      t('Slack و Discord بيستخدموا WebSockets للرسايل.', 'Slack and Discord use WebSockets for messaging.'),
      t('واجهات الـ LLM (ومنها Claude API) بتعمل streaming للرد بـ SSE.', 'LLM interfaces (including the Claude API) stream responses with SSE.'),
      t('Laravel Reverb و Pusher بيوفروا WebSocket servers للـ broadcasting.', 'Laravel Reverb and Pusher provide WebSocket servers for broadcasting.'),
    ],
  },

  // ───────────────────────────── 11. Proxies & debugging
  {
    id: 'http-proxies-debugging',
    title: t('الـ Proxies والـ Reverse Proxies وأدوات الـ Debugging', 'Proxies, Reverse Proxies and Debugging Tools'),
    summary: t(
      'الفرق بين forward و reverse proxy، إزاي Nginx بيقف قدام الـ app، الـ X-Forwarded headers، وإزاي تشخص أي مشكلة HTTP بـ curl و DevTools.',
      'Forward vs reverse proxies, how Nginx sits in front of your app, X-Forwarded headers, and how to diagnose any HTTP problem with curl and DevTools.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: t('اتصالات متقدمة', 'Advanced Connections'),
    prerequisites: ['http-message-anatomy', 'http-caching'],
    objectives: [
      t('تفرق بين forward proxy و reverse proxy و load balancer و API gateway', 'Distinguish forward proxies, reverse proxies, load balancers and API gateways'),
      t('تكتب Nginx config بيعمل TLS termination و proxy لـ Node أو PHP-FPM', 'Write an Nginx config doing TLS termination and proxying to Node or PHP-FPM'),
      t('تتعامل صح مع `X-Forwarded-For` و `trust proxy`', 'Handle `X-Forwarded-For` and `trust proxy` correctly'),
      t('تستخدم curl و DevTools بشكل منهجي لتشخيص المشاكل', 'Use curl and DevTools systematically to diagnose problems'),
    ],
    sections: [
      sec('forward-vs-reverse', t('Forward مقابل Reverse proxy', 'Forward vs reverse proxy'), [
        p(
          "الـ **forward proxy** بيقف قدام **العملاء**: الشركة بتحطه عشان كل موظفينها يطلعوا منه للإنترنت (filtering، caching، logging). السيرفرات شايفة الـ proxy مش الموظف. أما الـ **reverse proxy** بيقف قدام **السيرفرات**: العميل فاكر إنه بيكلم السيرفر، بس هو بيكلم Nginx أو CDN، واللي بيوزع على الـ apps اللي وراه. زي ريسبشن الفندق: إنت بتكلم الريسبشن، وهو اللي يوصلك للقسم الصح.",
          "A **forward proxy** stands in front of **clients**: a company routes all employees through it to reach the internet (filtering, caching, logging). Servers see the proxy, not the employee. A **reverse proxy** stands in front of **servers**: clients think they are talking to the server but actually talk to Nginx or a CDN, which dispatches to the apps behind it. Like a hotel reception desk: you talk to reception, and it routes you to the right department.",
        ),
        diagram(t(`
          flowchart LR
            subgraph FWD["Forward proxy: بيحمي/بيتحكم في العملاء"]
              E1["موظف 1"] --> FP["Corporate proxy"]
              E2["موظف 2"] --> FP
              FP --> NET["Internet"]
            end
            subgraph REV["Reverse proxy: بيحمي/بيوزع على السيرفرات"]
              U["Users"] --> RP["Nginx / CDN: TLS, cache, gzip"]
              RP --> A1["Node app :3000"]
              RP --> A2["Node app :3001"]
              RP --> ST["Static files"]
            end
        `, `
          flowchart LR
            subgraph FWD["Forward proxy: serves and controls clients"]
              E1["Employee 1"] --> FP["Corporate proxy"]
              E2["Employee 2"] --> FP
              FP --> NET["Internet"]
            end
            subgraph REV["Reverse proxy: shields and distributes to servers"]
              U["Users"] --> RP["Nginx / CDN: TLS, cache, gzip"]
              RP --> A1["Node app :3000"]
              RP --> A2["Node app :3001"]
              RP --> ST["Static files"]
            end
        `)),
        table(
          [t('الدور', 'Role'), t('بيعمل إيه', 'What it does'), t('أمثلة', 'Examples')],
          ['Reverse proxy', t('TLS termination، ضغط، cache، static files، routing بالـ path', 'TLS termination, compression, caching, static files, path routing'), 'Nginx, Caddy, Traefik'],
          ['Load balancer', t('توزيع الـ traffic على instances + health checks', 'Distributes traffic across instances + health checks'), 'AWS ALB, HAProxy'],
          ['CDN', t('reverse proxy موزع حوالين العالم قريب من المستخدم', 'A globally distributed reverse proxy near users'), 'Cloudflare, CloudFront'],
          ['API gateway', t('auth و rate limiting و routing لـ microservices', 'Auth, rate limiting and routing for microservices'), 'Kong, AWS API Gateway'],
        ),
      ]),
      sec('nginx', t('Nginx قدام Node و Laravel', 'Nginx in front of Node and Laravel'), [
        code('nginx', `
          upstream node_app {
              server 127.0.0.1:3000;
              server 127.0.0.1:3001;
              keepalive 32;
          }

          server {
              listen 443 ssl;
              http2 on;
              server_name shop.example.com;
              ssl_certificate     /etc/letsencrypt/live/shop.example.com/fullchain.pem;
              ssl_certificate_key /etc/letsencrypt/live/shop.example.com/privkey.pem;

              location /assets/ {
                  root /var/www/shop/dist;
                  add_header Cache-Control "public, max-age=31536000, immutable";
              }

              location /api/ {
                  proxy_pass http://node_app;
                  proxy_http_version 1.1;
                  proxy_set_header Connection "";
                  proxy_set_header Host $host;
                  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
                  proxy_set_header X-Forwarded-Proto $scheme;
                  proxy_read_timeout 60s;
              }
          }
        `, {
          title: t('Nginx: TLS + static + API', 'Nginx: TLS + static + API'),
          notes: [
            ['1-5', 'الـ upstream بيوزع round-robin على instanceين، و `keepalive` بيعيد استخدام الـ connections للـ app.', 'The upstream round-robins across two instances; `keepalive` reuses connections to the app.'],
            [9, 'الـ TLS بينتهي هنا؛ الـ app بيستقبل HTTP عادي.', 'TLS terminates here; the app receives plain HTTP.'],
            [16, 'الـ static files بيخدمها Nginx مباشرة من غير ما توصل للـ Node.', 'Nginx serves static files directly without touching Node.'],
            ['21-22', 'لازم عشان الـ keepalive للـ upstream يشتغل.', 'Required for upstream keepalive to work.'],
            ['24-25', 'بيقول للـ app مين العميل الحقيقي وكان HTTPS ولا لأ.', 'Tells the app the real client IP and whether it was HTTPS.'],
          ],
        }),
        code('nginx', `
          location ~ \\.php$ {
              fastcgi_pass unix:/run/php/php8.4-fpm.sock;
              fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
              include fastcgi_params;
          }
          location / {
              try_files $uri $uri/ /index.php?$query_string;
          }
        `, {
          title: t('Laravel: Nginx + PHP-FPM', 'Laravel: Nginx + PHP-FPM'),
          notes: [
            [2, 'الـ PHP مش HTTP server؛ Nginx بيكلم PHP-FPM بـ FastCGI.', 'PHP is not an HTTP server; Nginx talks to PHP-FPM via FastCGI.'],
            [7, 'أي path مش ملف حقيقي يروح لـ `public/index.php` — الـ front controller بتاع Laravel.', 'Any path that is not a real file goes to `public/index.php` — Laravel\'s front controller.'],
          ],
        }),
      ]),
      sec('forwarded-headers', t('الـ X-Forwarded headers و trust proxy', 'X-Forwarded headers and trust proxy'), [
        p(
          "ورا reverse proxy، الـ app شايف إن كل الـ requests جاية من `127.0.0.1` وكلها HTTP. فالـ IP الحقيقي (للـ rate limiting والـ logs) والـ scheme (عشان الـ redirects والـ `Secure` cookies) بيتنقلوا في `X-Forwarded-For` و `X-Forwarded-Proto` (أو الـ standard `Forwarded`). المشكلة: أي عميل يقدر يبعت `X-Forwarded-For: 1.2.3.4` مزور. عشان كده لازم تقول للـ framework **تثق في أنهي proxies بس**.",
          "Behind a reverse proxy, the app sees every request coming from `127.0.0.1` over HTTP. The real IP (for rate limiting and logs) and scheme (for redirects and `Secure` cookies) are carried in `X-Forwarded-For` and `X-Forwarded-Proto` (or the standard `Forwarded`). The catch: any client can send a forged `X-Forwarded-For: 1.2.3.4`. So you must tell the framework **which proxies to trust**.",
        ),
        code('javascript', `
          // Express: trust exactly one proxy hop (our Nginx)
          app.set('trust proxy', 1);
          app.get('/whoami', (req, res) => res.json({ ip: req.ip, secure: req.secure, proto: req.protocol }));
        `, {
          notes: [[2, 'من غيره `req.ip` = IP الـ proxy و `req.secure` = false فالـ secure cookies مش هتتعمل. و `true` بيثق في أي حد — خطر.', 'Without it `req.ip` is the proxy IP and `req.secure` is false, so secure cookies fail. `true` trusts anyone — dangerous.']],
          output: '{"ip":"41.234.12.8","secure":true,"proto":"https"}',
        }),
        code('php', `
          // Laravel 11+: bootstrap/app.php
          ->withMiddleware(function (Middleware $middleware) {
              $middleware->trustProxies(at: ['10.0.0.0/8']);
          })
        `),
        mistake(
          "عمل rate limiting على أول IP في `X-Forwarded-For`. ده أول قيمة **العميل نفسه** بيتحكم فيها. الـ IP الموثوق هو اللي ضافه آخر proxy إنت عارفه (من اليمين).",
          "Rate limiting on the first IP in `X-Forwarded-For`. That leftmost value is controlled by **the client**. The trustworthy IP is the one added by the last proxy you control (from the right).",
        ),
      ]),
      sec('curl', t('curl للـ debugging', 'curl for debugging'), [
        code('bash', `
          curl -i https://api.shop.com/orders                    # status + headers + body
          curl -sv -o /dev/null https://api.shop.com 2>&1 | less # TLS + raw headers both ways
          curl -X POST https://api.shop.com/orders \\
            -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \\
            -d '{"items":[{"id":1,"qty":2}]}'
          curl -L -I http://shop.com                              # follow redirects, headers only
          curl --resolve shop.com:443:10.0.0.5 https://shop.com/  # hit one specific server, keep SNI/Host
          curl -w '@-' -so /dev/null https://shop.com <<'EOF'
          dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\\n
          EOF
        `, {
          notes: [
            [2, 'الـ `-v` بيوريك كل حاجة: `*` معلومات، `>` اللي اتبعت، `<` اللي رجع.', '`-v` shows everything: `*` info, `>` sent, `<` received.'],
            [7, 'تختبر سيرفر معين ورا load balancer أو قبل ما تغير الـ DNS.', 'Test a specific server behind a load balancer or before switching DNS.'],
            ['8-10', 'تفصيل الوقت: أنهي مرحلة بطيئة؟ DNS؟ TLS؟ ولا الـ backend (ttfb)؟', 'Timing breakdown: which phase is slow — DNS, TLS, or the backend (TTFB)?'],
          ],
          output: 'dns=0.012 tcp=0.045 tls=0.112 ttfb=0.684 total=0.702',
        }),
        tip(
          "في Chrome DevTools → Network: كليك يمين على أي request → **Copy as cURL**. كده تقدر تعيد نفس الـ request بالظبط بالـ cookies والـ headers في الـ terminal وتعدل فيه.",
          "In Chrome DevTools → Network: right-click any request → **Copy as cURL**. You can then replay the exact request with its cookies and headers in the terminal and tweak it.",
        ),
      ]),
      sec('devtools', t('DevTools بشكل منهجي', 'DevTools systematically'), [
        ol(
          ['**Headers tab**: الـ status، الـ request والـ response headers — وابص على `cache-control` و `set-cookie` و `access-control-*`.', '**Headers tab**: status, request and response headers — check `cache-control`, `set-cookie` and `access-control-*`.'],
          ['**Timing tab**: Queueing (حد الـ 6 connections؟) و Stalled و DNS و Initial connection و SSL و **Waiting for server response** (ده الـ backend بتاعك) و Content Download.', '**Timing tab**: Queueing (6-connection limit?), Stalled, DNS, Initial connection, SSL, **Waiting for server response** (your backend) and Content Download.'],
          ['**Preserve log**: عشان متخسرش الـ requests بعد redirect.', '**Preserve log**: keep requests across redirects.'],
          ['**Throttling**: جرب على Slow 4G — المستخدمين مش على fiber.', '**Throttling**: test on Slow 4G — users are not on fiber.'],
          ['**Application tab → Cookies**: شوف الـ attributes؛ والـ cookies اللي اترفضت بتظهر بعلامة صفرا مع السبب.', '**Application tab → Cookies**: inspect attributes; rejected cookies show a yellow warning with the reason.'],
        ),
        table(
          [t('العَرَض', 'Symptom'), t('ابدأ بـ', 'Start with')],
          [t('CORS error', 'CORS error'), t('الـ preflight `OPTIONS` في Network', 'The `OPTIONS` preflight in Network')],
          [t('الـ cookie مش بيتحفظ', 'Cookie not stored'), t('علامة التحذير في Set-Cookie (SameSite/Secure/Domain)', 'Warning icon on Set-Cookie (SameSite/Secure/Domain)')],
          [t('صفحة بطيئة', 'Slow page'), t('Timing: Waiting (TTFB) ولا Content Download ولا Queueing؟', 'Timing: Waiting (TTFB), Content Download or Queueing?')],
          ['502/504', t('logs الـ reverse proxy والـ timeouts', 'Reverse proxy logs and timeouts')],
          [t('بيانات قديمة', 'Stale data'), t('Size = disk cache؟ والـ Cache-Control و Age', 'Size = disk cache? Cache-Control and Age')],
        ),
        best(
          "شخّص من تحت لفوق: DNS → TCP → TLS → HTTP status → headers → body. وبدل التخمين، اعمل reproduce بـ curl وغيّر متغير واحد كل مرة.",
          "Diagnose bottom-up: DNS → TCP → TLS → HTTP status → headers → body. Instead of guessing, reproduce with curl and change one variable at a time.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الـ reverse proxy بيقف قدام مين؟', 'A reverse proxy stands in front of whom?'),
        options: [t('العملاء', 'Clients'), t('السيرفرات', 'Servers'), t('الـ DNS', 'DNS'), t('الـ database', 'The database')],
        answer: 1,
        explanation: t('العميل فاكره السيرفر.', 'Clients believe it is the server.'),
        difficulty: 'beginner',
      },
      {
        q: t('ورا Nginx، `req.secure` دايماً false في Express. الحل؟', 'Behind Nginx, `req.secure` is always false in Express. Fix?'),
        options: [t('تفعل HTTPS في Node', 'Enable HTTPS in Node'), t('`app.set(\'trust proxy\', 1)` مع `X-Forwarded-Proto` من Nginx', '`app.set(\'trust proxy\', 1)` with `X-Forwarded-Proto` from Nginx'), t('تشيل Nginx', 'Remove Nginx'), t('`trust proxy = true` دايماً', 'Always `trust proxy = true`')],
        answer: 1,
        explanation: t('الـ app لازم يثق في الـ proxy بتاعك بس عشان يقرا الـ scheme الأصلي.', 'The app must trust only your proxy to read the original scheme.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في DevTools Timing، "Waiting for server response" كبير. المشكلة غالباً فين؟', 'In DevTools Timing, "Waiting for server response" is large. Where is the problem likely?'),
        options: [t('الـ DNS', 'DNS'), t('الـ backend (TTFB)', 'The backend (TTFB)'), t('حجم الـ response', 'Response size'), t('الـ browser', 'The browser')],
        answer: 1,
        explanation: t('ده الوقت من بعد ما الـ request اتبعت لحد أول byte — شغل السيرفر.', 'That is the time from sending the request to the first byte — server work.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('شخّص endpoint بطيء', 'Diagnose a slow endpoint'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب script بـ curl يقيس dns و tcp و tls و ttfb و total لـ URL 5 مرات', 'Write a curl script measuring dns, tcp, tls, ttfb and total for a URL five times'),
          t('حدد المرحلة اللي واخدة أغلب الوقت وفسر', 'Identify which phase dominates and explain'),
        ],
        solution: {
          lang: 'bash',
          code: `#!/usr/bin/env bash
URL=\${1:-https://example.com}
for i in 1 2 3 4 5; do
  curl -so /dev/null -w "dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\\n" "$URL"
done`,
        },
        explanation: t('الأرقام تراكمية. الـ backend time ≈ ttfb - tls. لو tls - tcp كبير، الـ TLS (أو بعد السيرفر) هو المشكلة؛ لو ttfb كبير، الـ app أو الـ DB.', 'Values are cumulative. Backend time ≈ ttfb − tls. A large tls − tcp points at TLS (or distance); a large ttfb points at the app or DB.'),
      },
    ],
    interview: [
      {
        q: t('ليه تحط Nginx قدام Node app؟', 'Why put Nginx in front of a Node app?'),
        a: t(
          'TLS termination وتجديد الـ certificates، خدمة الـ static files بكفاءة، الضغط والـ caching، load balancing على أكتر من process، حماية من slow clients (Nginx بيعمل buffering فـ Node مايتحجزش)، limits على حجم الـ body والـ rate، و HTTP/2/3 للعملاء. كمان بيخلي الـ frontend والـ API same-origin فمفيش CORS.',
          'TLS termination and certificate renewal, efficient static file serving, compression and caching, load balancing across processes, protection from slow clients (Nginx buffers so Node is not tied up), body size and rate limits, and HTTP/2/3 for clients. It also puts the frontend and API on one origin, removing CORS.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('المستخدمين بيقولوا إن الـ logout مش شغال وبيرجعوا يلاقوا نفسهم logged in. ابدأ منين؟', 'Users say logout does not work — they find themselves still logged in. Where do you start?'),
        a: t(
          'أفتح Network وأشوف الـ `Set-Cookie` في رد الـ logout: هل بيمسح نفس الاسم بنفس الـ Path والـ Domain؟ (cookie اتعمل بـ `Domain=.shop.com` مش هيتمسح بـ clearCookie من غير domain). وأتأكد إن صفحة الحساب مش متخزنة في cache (`Cache-Control: private, no-store`) وإن الـ CDN مش بيخزن ردود فيها user data. وأتأكد إن الـ session اتمسحت على السيرفر كمان مش بس الـ cookie.',
          'Open Network and inspect the logout response\'s `Set-Cookie`: does it clear the same name with the same Path and Domain? (A cookie set with `Domain=.shop.com` will not be cleared by clearCookie without that domain.) Check that account pages are not cached (`Cache-Control: private, no-store`) and that the CDN is not storing user-specific responses. And confirm the session is destroyed server-side, not just the cookie.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['http-network-models', 'http-cors', 'http-caching', 'infra', 'backend-basics'],
    realWorld: [
      t('أغلب deployments الـ Laravel: Nginx + PHP-FPM؛ والـ Node: Nginx أو load balancer قدام PM2 أو containers.', 'Most Laravel deployments run Nginx + PHP-FPM; Node runs behind Nginx or a load balancer in front of PM2 or containers.'),
      t('Cloudflare بيبعت IP العميل في `CF-Connecting-IP` بالإضافة لـ `X-Forwarded-For`.', 'Cloudflare sends the client IP in `CF-Connecting-IP` in addition to `X-Forwarded-For`.'),
      t('الـ Kubernetes Ingress controllers (زي ingress-nginx) هي reverse proxies.', 'Kubernetes Ingress controllers (such as ingress-nginx) are reverse proxies.'),
    ],
  },
];
