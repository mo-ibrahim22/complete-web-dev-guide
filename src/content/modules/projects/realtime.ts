import { t, p, ul, ol, code, diagram, table, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'projects-realtime',
    title: t('مشروع 6: تطبيق Real-time (Chat + Notifications)', 'Project 6: Real-time App (Chat + Notifications)'),
    summary: t(
      'تطبيق chat فيه rooms و typing indicators و notifications بـ WebSockets، مع auth و persistence و scaling لأكتر من server. الـ backend بـ Express + Socket.IO أو NestJS Gateways أو Laravel Reverb.',
      'A chat app with rooms, typing indicators and notifications over WebSockets, with auth, persistence and multi-server scaling. Backend in Express + Socket.IO, NestJS Gateways or Laravel Reverb.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: t('Chat وإشعارات Real-time', 'Real-time Chat and Notifications'),
    prerequisites: ['projects-task-manager', 'node', 'caching-messaging'],
    objectives: [
      t('تفهم إمتى تستخدم WebSockets مقابل SSE مقابل polling', 'Know when to use WebSockets vs SSE vs polling'),
      t('تعمل authentication للـ socket connection و authorization لكل room', 'Authenticate socket connections and authorize every room'),
      t('تضمن ترتيب الرسايل وعدم ضياعها مع reconnect', 'Guarantee message ordering and no loss across reconnects'),
      t('تعمل scale لأكتر من instance بـ Redis adapter/pub-sub', 'Scale to multiple instances with a Redis adapter / pub-sub'),
    ],
    sections: [
      sec('requirements', t('المتطلبات واختيار البروتوكول', 'Requirements and protocol choice'), [
        ul(
          ['Rooms (1:1 و group)، وتاريخ الرسايل بـ pagination', 'Rooms (1:1 and group) with paginated history'],
          ['رسايل فورية، typing indicator، و online presence', 'Instant messages, typing indicators and online presence'],
          ['Read receipts و unread count', 'Read receipts and unread counts'],
          ['Notifications: in-app لو متصل، و push/email لو مش متصل', 'Notifications: in-app if connected, push/email if offline'],
        ),
        table(
          [t('التقنية', 'Technique'), t('الاتجاه', 'Direction'), t('مناسبة لـ', 'Good for')],
          ['Short polling', 'client → server', t('بيانات بتتغير نادرًا', 'Rarely-changing data')],
          ['Server-Sent Events', 'server → client', t('notifications، live feeds، AI streaming', 'Notifications, live feeds, AI streaming')],
          ['WebSockets', t('الاتجاهين', 'Bidirectional'), t('chat، ألعاب، collaboration', 'Chat, games, collaboration')],
        ),
        p(
          'الـ chat فيه client بيبعت كتير (رسايل، typing) وسيرفر بيبعت كتير، فـ WebSockets هو الاختيار الطبيعي. لو كان المطلوب notifications بس، SSE أبسط وبيعدي من الـ proxies أسهل.',
          'Chat has lots of client-to-server traffic (messages, typing) and server-to-client traffic, so WebSockets is the natural fit. If we only needed notifications, SSE would be simpler and friendlier to proxies.',
        ),
      ]),
      sec('architecture', t('الـ Architecture', 'Architecture'), [
        diagram(`
          flowchart LR
            C1["Client A"] -->|"wss"| LB["Load balancer - sticky or WS-aware"]
            C2["Client B"] -->|"wss"| LB
            LB --> N1["Socket server 1"]
            LB --> N2["Socket server 2"]
            N1 <-->|"pub/sub"| R[("Redis")]
            N2 <-->|"pub/sub"| R
            N1 --> DB[("PostgreSQL / MongoDB - messages")]
            N2 --> DB
            N1 --> Q["Queue - push and email notifications"]
        `),
        table(
          [t('الـ Backend', 'Backend'), t('الأداة', 'Tool'), t('ملاحظة', 'Note')],
          ['Express', 'Socket.IO + @socket.io/redis-adapter', t('rooms و acks و reconnect جاهزين', 'Rooms, acks and reconnect built in')],
          ['[[nestjs|NestJS]]', '`@WebSocketGateway` + Guards', t('نفس Socket.IO بس بـ DI و Guards و Pipes على الـ messages', 'Same Socket.IO with DI, Guards and Pipes on messages')],
          ['[[laravel|Laravel]]', 'Reverb + Echo', t('broadcast events من الـ backend و private channels بـ authorization', 'Broadcast events from the backend, private channels with authorization')],
        ),
        info(
          'مهم تفهم: الـ WebSocket connection stateful. كل server ماسك connections بتاعته بس. لو A على server 1 و B على server 2، لازم وسيط (Redis pub/sub) ينقل الرسالة بينهم.',
          'Key insight: a WebSocket connection is stateful. Each server holds only its own connections. If A is on server 1 and B on server 2, a broker (Redis pub/sub) must relay the message.',
        ),
      ]),
      sec('db-design', t('تصميم الـ Database', 'Database design'), [
        code('sql', `
          CREATE TABLE rooms (
            id BIGSERIAL PRIMARY KEY,
            kind TEXT NOT NULL CHECK (kind IN ('direct','group')),
            name TEXT,
            last_message_at TIMESTAMPTZ
          );
          CREATE TABLE room_members (
            room_id BIGINT REFERENCES rooms(id) ON DELETE CASCADE,
            user_id BIGINT REFERENCES users(id),
            last_read_message_id BIGINT,
            PRIMARY KEY (room_id, user_id)
          );
          CREATE TABLE messages (
            id BIGSERIAL PRIMARY KEY,
            room_id BIGINT NOT NULL REFERENCES rooms(id),
            sender_id BIGINT NOT NULL REFERENCES users(id),
            client_id UUID NOT NULL,
            body TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (sender_id, client_id)
          );
          CREATE INDEX ON messages (room_id, id DESC);
        `, {
          notes: [
            [10, 'الـ read receipt مجرد pointer لآخر رسالة اتقرت، مش row لكل رسالة.', 'A read receipt is just a pointer to the last read message, not a row per message.'],
            [18, 'الـ `client_id` بيولّده الـ client؛ لو الرسالة اتبعتت مرتين بسبب reconnect، الـ UNIQUE بيمنع التكرار.', '`client_id` is generated by the client; if a message is resent after reconnect, the UNIQUE prevents duplicates.'],
            [23, 'الـ index ده بيخدم الـ pagination بـ cursor: `WHERE room_id = ? AND id < ? ORDER BY id DESC LIMIT 50`.', 'This index serves cursor pagination: `WHERE room_id = ? AND id < ? ORDER BY id DESC LIMIT 50`.'],
          ],
        }),
        p(
          'الـ unread count = عدد الرسايل في الـ room اللي `id > last_read_message_id`. بنستخدم الـ `id` التسلسلي كـ cursor لأنه مرتب ومش بيتكرر، أحسن من `created_at` اللي ممكن يتساوى.',
          'Unread count = messages in the room with `id > last_read_message_id`. We use the sequential `id` as the cursor because it is ordered and unique, unlike `created_at` which can tie.',
        ),
      ]),
      sec('server', t('الـ Server: auth و rooms و الرسايل', 'Server: auth, rooms and messages'), [
        code('typescript', `
          // Express + Socket.IO
          const io = new Server(httpServer, { cors: { origin: env.APP_URL, credentials: true } });
          io.adapter(createAdapter(pubClient, subClient)); // Redis adapter → multi-node

          io.use(async (socket, next) => {
            try {
              const token = socket.handshake.auth.token as string;
              const { sub } = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as { sub: string };
              socket.data.userId = Number(sub);
              next();
            } catch {
              next(new Error('unauthorized'));
            }
          });

          io.on('connection', async (socket) => {
            const userId = socket.data.userId as number;
            socket.join(\`user:\${userId}\`);                     // personal channel for notifications
            const rooms = await repo.roomIdsForUser(userId);
            rooms.forEach((id) => socket.join(\`room:\${id}\`));

            socket.on('message:send', async (payload, ack) => {
              const parsed = SendMessage.safeParse(payload);
              if (!parsed.success) return ack({ ok: false, error: 'invalid' });
              const { roomId, clientId, body } = parsed.data;
              if (!(await repo.isMember(roomId, userId))) return ack({ ok: false, error: 'forbidden' });

              const msg = await repo.insertMessageIdempotent({ roomId, senderId: userId, clientId, body });
              io.to(\`room:\${roomId}\`).emit('message:new', msg);
              ack({ ok: true, id: msg.id });
              await notifications.fanOut(roomId, msg); // offline members → queue
            });

            socket.on('typing', ({ roomId }) => {
              if (socket.rooms.has(\`room:\${roomId}\`)) socket.to(\`room:\${roomId}\`).volatile.emit('typing', { roomId, userId });
            });
          });
        `, {
          notes: [
            [5, 'الـ auth بيحصل مرة واحدة وقت الـ handshake، قبل ما الـ connection يتقبل.', 'Auth happens once during the handshake, before the connection is accepted.'],
            [18, 'كل user ليه room شخصية، فأي server يقدر يبعتله notification بـ `io.to(user:id)`.', 'Each user has a personal room, so any server can notify them via `io.to(user:id)`.'],
            [26, 'فحص العضوية على كل رسالة، مش بس وقت الـ join.', 'Membership is checked on every message, not only at join time.'],
            [28, 'نحفظ الأول، وبعدين نعمل broadcast. لو عملنا العكس ممكن رسالة تظهر وبعدين تضيع.', 'Persist first, then broadcast. The reverse could show a message that is later lost.'],
            [30, 'الـ ack بيأكد للـ client إن الرسالة اتحفظت، فيشيل علامة "sending".', 'The ack confirms persistence so the client can clear the "sending" state.'],
            [35, 'الـ typing `volatile`: لو ضاع مش مشكلة، ومش بيتخزن.', 'Typing events are `volatile`: losing one is fine and they are never stored.'],
          ],
        }),
        code('typescript', `
          // Same handler as a NestJS gateway
          @WebSocketGateway({ cors: { origin: process.env.APP_URL } })
          @UseGuards(WsJwtGuard)
          export class ChatGateway {
            @WebSocketServer() server: Server;
            constructor(private readonly chat: ChatService) {}

            @SubscribeMessage('message:send')
            async send(@ConnectedSocket() socket: Socket, @MessageBody(new ValidationPipe()) dto: SendMessageDto) {
              const msg = await this.chat.send(socket.data.userId, dto);
              this.server.to(\`room:\${dto.roomId}\`).emit('message:new', msg);
              return { ok: true, id: msg.id }; // returned value becomes the ack
            }
          }
        `, {
          notes: [[9, 'الـ ValidationPipe بيشتغل على الـ socket payload زي الـ HTTP body.', 'ValidationPipe works on socket payloads just like HTTP bodies.']],
        }),
      ]),
      sec('client', t('الـ Client: reconnect و ordering', 'Client: reconnect and ordering'), [
        code('typescript', `
          const socket = io(API_URL, { auth: (cb) => cb({ token: getAccessToken() }) });

          export function sendMessage(roomId: number, body: string) {
            const clientId = crypto.randomUUID();
            store.addPending({ clientId, roomId, body });               // optimistic
            socket.timeout(5000).emit('message:send', { roomId, clientId, body }, (err, res) => {
              if (err || !res.ok) store.markFailed(clientId);           // show "retry"
              else store.confirm(clientId, res.id);
            });
          }

          socket.on('message:new', (msg) => store.upsertById(msg));    // dedupe by id

          socket.io.on('reconnect', async () => {
            for (const room of store.openRooms()) {
              const missed = await api.get(\`/rooms/\${room.id}/messages?after=\${room.lastId}\`);
              missed.forEach(store.upsertById);
            }
          });
        `, {
          notes: [
            [1, 'الـ `auth` كـ function بيجيب token جديد في كل reconnect (بعد refresh).', '`auth` as a function fetches a fresh token on every reconnect (after refresh).'],
            [12, 'الـ upsert بالـ id بيمنع ظهور الرسالة مرتين لو وصلت من الـ socket ومن الـ API.', 'Upserting by id prevents duplicates when a message arrives via both socket and API.'],
            ['14-19', 'بعد الـ reconnect بنجيب أي رسايل فاتتنا من الـ HTTP API. الـ socket مش مصدر موثوق للتاريخ.', 'After reconnect we fetch any missed messages over HTTP. The socket is not a reliable history source.'],
          ],
        }),
        warn(
          'الـ WebSocket مش بيضمن delivery. الموبايل بيدخل نفق ويطلع، والـ connection بيقع. التصميم الصح: الـ DB هو مصدر الحقيقة، والـ socket مجرد "إشعار سريع"، وبعد أي reconnect بنعمل sync.',
          'WebSockets do not guarantee delivery. Phones enter tunnels and connections drop. The right design: the database is the source of truth, the socket is a fast notification, and every reconnect triggers a sync.',
        ),
      ]),
      sec('notifications-scale', t('الـ Notifications والـ Scaling', 'Notifications and scaling'), [
        ol(
          ['لما رسالة تتحفظ، نعرف الأعضاء.', 'When a message is persisted, look up the members.'],
          ['المتصل (presence في Redis set) → in-app event على `user:id`.', 'Connected members (presence in a Redis set) → in-app event on `user:id`.'],
          ['المش متصل → job في queue يبعت push (FCM/APNs) أو email digest.', 'Offline members → a queue job sends push (FCM/APNs) or an email digest.'],
          ['الـ job يجمع الرسايل (batching) عشان ما نبعتش 30 push لـ 30 رسالة.', 'The job batches messages so we do not send 30 pushes for 30 messages.'],
        ),
        table(
          [t('مشكلة الـ scaling', 'Scaling concern'), t('الحل', 'Solution')],
          [t('رسالة لازم توصل لمستخدمين على servers مختلفة', 'Message must reach users on different servers'), 'Redis adapter / pub-sub'],
          [t('Socket.IO long-polling fallback', 'Socket.IO long-polling fallback'), t('sticky sessions أو `transports: [\'websocket\']`', 'Sticky sessions or `transports: [\'websocket\']`')],
          [t('Deploy بيقطع كل الـ connections', 'A deploy drops all connections'), t('rolling deploy + reconnect بـ backoff عشوائي (jitter)', 'Rolling deploy + reconnect with randomized backoff (jitter)')],
          [t('Presence مش دقيق لو server وقع', 'Presence wrong if a server crashes'), t('TTL على الـ presence keys + heartbeat', 'TTL on presence keys + heartbeat')],
          [t('Group كبير جدًا (10k عضو)', 'Very large group (10k members)'), t('fan-out في الـ queue مش في الـ request', 'Fan-out in the queue, not in the request')],
        ),
        mistake(
          'غلطة: كل الـ clients يعملوا reconnect في نفس الثانية بعد deploy، فالسيرفر يقع تاني (thundering herd). الحل exponential backoff مع jitter، و Socket.IO بيعمل ده افتراضيًا بـ `randomizationFactor`.',
          'Mistake: every client reconnects in the same second after a deploy and the server falls over again (thundering herd). The fix is exponential backoff with jitter; Socket.IO does this by default via `randomizationFactor`.',
        ),
      ]),
      sec('testing-deploy', t('الاختبار والـ Deployment', 'Testing and deployment'), [
        code('typescript', `
          it('delivers a message to another member across nodes', async () => {
            const [a, b] = await Promise.all([connect(tokenFor(alice), node1), connect(tokenFor(bob), node2)]);
            const received = new Promise((r) => b.once('message:new', r));
            const ack = await a.emitWithAck('message:send', { roomId, clientId: uuid(), body: 'hi' });
            expect(ack.ok).toBe(true);
            await expect(received).resolves.toMatchObject({ body: 'hi', senderId: alice.id });
          });

          it('rejects sending to a room you are not in', async () => {
            const c = await connect(tokenFor(mallory), node1);
            const ack = await c.emitWithAck('message:send', { roomId, clientId: uuid(), body: 'x' });
            expect(ack).toEqual({ ok: false, error: 'forbidden' });
          });
        `, {
          notes: [[2, 'بنشغل instanceين في الـ test مع Redis حقيقي (testcontainers) عشان نختبر الـ adapter.', 'We run two instances against real Redis (testcontainers) to test the adapter.']],
        }),
        ul(
          ['الـ load balancer لازم يدعم WebSocket upgrade (nginx: `proxy_set_header Upgrade $http_upgrade`)', 'The load balancer must support WebSocket upgrades (nginx: `proxy_set_header Upgrade $http_upgrade`)'],
          ['ارفع الـ idle timeout على الـ LB، أو اعتمد على ping/pong كل 25 ثانية', 'Raise the LB idle timeout or rely on ping/pong every 25 seconds'],
          ['راقب: عدد الـ connections لكل node، latency الرسايل، و queue lag', 'Monitor connections per node, message latency and queue lag'],
          ['Load test بـ k6 أو Artillery للـ WebSockets', 'Load test with k6 or Artillery for WebSockets'],
        ),
        best(
          'ابدأ بـ instance واحد وصمم من أول يوم كأنك عندك أكتر من واحد: ما تخزنش state في memory الـ process غير الـ sockets نفسها، وكل حاجة تانية في Redis أو الـ DB.',
          'Start with one instance but design as if you had many: keep no state in process memory except the sockets themselves; everything else lives in Redis or the database.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه محتاجين Redis adapter؟', 'Why do we need the Redis adapter?'),
        options: [t('لتخزين الرسايل للأبد', 'To store messages forever'), t('عشان الـ events توصل لـ sockets متصلة بـ servers تانية', 'So events reach sockets connected to other servers'), t('عشان الـ auth', 'For auth'), t('عشان الـ CSS', 'For CSS')],
        answer: 1,
        explanation: t('كل server عارف الـ sockets بتاعته بس، والـ pub/sub بيوصل بينهم.', 'Each server only knows its own sockets; pub/sub bridges them.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه الـ client بيولّد `clientId` لكل رسالة؟', 'Why does the client generate a `clientId` per message?'),
        options: [t('للتشفير', 'Encryption'), t('عشان إعادة الإرسال بعد reconnect ما تعملش رسالة مكررة', 'So resending after reconnect does not create duplicates'), t('عشان الترتيب الأبجدي', 'Alphabetical ordering'), t('مالوش لازمة', 'It is pointless')],
        answer: 1,
        explanation: t('ده idempotency key؛ الـ UNIQUE constraint بيخلي التكرار no-op.', 'It is an idempotency key; the UNIQUE constraint turns duplicates into no-ops.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إمتى SSE أحسن من WebSockets؟', 'When is SSE better than WebSockets?'),
        options: [t('لما الاتصال اتجاه واحد server → client زي notifications', 'For one-way server → client streams like notifications'), t('للألعاب', 'For games'), t('للـ chat', 'For chat'), t('أبدًا', 'Never')],
        answer: 0,
        explanation: t('SSE شغال فوق HTTP عادي، بيعمل reconnect لوحده، وأبسط.', 'SSE runs over plain HTTP, reconnects automatically, and is simpler.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Rate limit للرسايل', 'Rate-limit messages'),
        difficulty: 'advanced',
        requirements: [
          t('كل user بحد أقصى 10 رسايل في 10 ثواني عبر كل الـ servers', 'Each user may send at most 10 messages per 10 seconds across all servers'),
          t('الزيادة ترجع ack بـ `rate_limited`', 'Excess messages get an ack with `rate_limited`'),
        ],
        hints: [t('Redis `INCR` + `EXPIRE` (fixed window) كفاية هنا', 'Redis `INCR` + `EXPIRE` (fixed window) is enough here')],
        solution: {
          lang: 'typescript',
          code: `async function allow(userId: number): Promise<boolean> {
  const key = \`rl:msg:\${userId}:\${Math.floor(Date.now() / 10_000)}\`;
  const [[, count]] = (await redis.multi().incr(key).expire(key, 10).exec()) as [[null, number]];
  return count <= 10;
}

socket.on('message:send', async (payload, ack) => {
  if (!(await allow(socket.data.userId))) return ack({ ok: false, error: 'rate_limited' });
  // ...existing handler
});`,
        },
        explanation: t('الـ counter في Redis مشترك بين كل الـ nodes، والـ MULTI بيخلي INCR و EXPIRE atomic. للدقة الأعلى استخدم sliding window بـ sorted set.', 'The Redis counter is shared across nodes, and MULTI makes INCR and EXPIRE atomic. For more precision use a sliding window with a sorted set.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تضمن إن مفيش رسالة تضيع لو الـ connection وقع؟', 'How do you ensure no message is lost when the connection drops?'),
        a: t('الرسالة تتحفظ في الـ DB قبل الـ broadcast، والـ client بياخد ack. لو ما جاش ack في وقت معين يعيد الإرسال بنفس `clientId` (idempotent). بعد أي reconnect الـ client يطلب الرسايل اللي بعد آخر id عنده من الـ HTTP API.', 'Messages are persisted before broadcast and the client receives an ack. Without an ack in time it resends with the same `clientId` (idempotent). After any reconnect the client fetches messages after its last known id over HTTP.'),
        level: 'advanced',
        kind: 'system-design',
        followUps: [t('إزاي تضمن الترتيب داخل الـ room؟', 'How do you guarantee ordering within a room?')],
      },
      {
        q: t('عندك 3 servers والـ chat شغال على واحد بس. إيه المشكلة؟', 'You run 3 servers and chat only works on one. What is wrong?'),
        a: t('غالبًا مفيش adapter، فالـ emit بيوصل للـ sockets على نفس الـ server بس. أو Socket.IO بيبدأ بـ long-polling والـ LB بيوزع الـ requests على servers مختلفة من غير sticky sessions، فالـ handshake يفشل.', 'Most likely there is no adapter, so emits only reach sockets on the same server. Or Socket.IO starts with long-polling and the load balancer spreads requests across servers without sticky sessions, breaking the handshake.'),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['projects-task-manager', 'projects-laravel-api', 'nestjs', 'node', 'caching-messaging', 'distributed', 'sd-interview'],
    realWorld: [
      t('WhatsApp و Slack و Discord بيستخدموا نفس الأفكار: ack، idempotency، sync بعد reconnect، و fan-out.', 'WhatsApp, Slack and Discord use the same ideas: acks, idempotency, sync after reconnect and fan-out.'),
      t('تتبع الطلبات live في تطبيقات التوصيل ولوحات الأسعار في البورصة بيعتمدوا على WebSockets أو SSE.', 'Live order tracking in delivery apps and stock tickers rely on WebSockets or SSE.'),
    ],
  },
];
export default lessons;
