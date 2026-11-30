import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Real-Time', 'Real-Time');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. Gateways
  {
    id: 'nestjs-realtime-gateways',
    title: t('WebSockets و Socket.IO Gateways', 'WebSockets & Socket.IO Gateways'),
    summary: t(
      'إزاي Nest بيحوّل الـ WebSocket events لـ handlers بنفس أسلوب الـ controllers: gateways، events، acknowledgements، rooms، namespaces، guards، pipes، interceptors و filters.',
      'How Nest maps WebSocket events to handlers in the same style as controllers: gateways, events, acknowledgements, rooms, namespaces, guards, pipes, interceptors and filters.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: G,
    objectives: [
      t('تفهم الفرق بين polling و SSE و WebSockets', 'Understand polling vs SSE vs WebSockets'),
      t('تبني gateway فيها lifecycle hooks و `@SubscribeMessage`', 'Build a gateway with lifecycle hooks and `@SubscribeMessage`'),
      t('تستخدم rooms و namespaces و acknowledgements', 'Use rooms, namespaces and acknowledgements'),
      t('تطبّق guards و pipes و interceptors و filters على الـ WS', 'Apply guards, pipes, interceptors and filters to WS'),
    ],
    sections: [
      sec('what', t('ليه WebSockets؟', 'Why WebSockets?'), [
        p(
          "الـ HTTP عبارة عن سؤال وجواب: العميل يسأل والسيرفر يرد. طب لو السيرفر عايز يقول للعميل «جالك message جديدة»؟ يا إما العميل يسأل كل ثانيتين (polling — هدر)، يا إما نفتح **connection دايمة في الاتجاهين** — ده الـ WebSocket. بيبدأ كـ HTTP request عادي فيه `Upgrade: websocket`، وبعدين الـ TCP connection بتفضل مفتوحة.",
          "HTTP is request/response: the client asks, the server answers. What if the server wants to tell the client \"you have a new message\"? Either the client asks every two seconds (polling — wasteful) or we open a **persistent bidirectional connection** — a WebSocket. It starts as a normal HTTP request with `Upgrade: websocket`, then the TCP connection stays open.",
        ),
        table(
          [t('الأسلوب', 'Technique'), t('الاتجاه', 'Direction'), t('التكلفة', 'Cost'), t('مناسب لـ', 'Good for')],
          ['Short polling', t('عميل ← سيرفر', 'Client → server'), t('requests كتير فاضية', 'Many empty requests'), t('حاجات نادرة جداً', 'Very infrequent updates')],
          ['SSE', t('سيرفر → عميل بس', 'Server → client only'), t('connection HTTP واحدة', 'One HTTP connection'), t('live feeds، progress، AI streaming', 'Live feeds, progress, AI streaming')],
          ['WebSocket', t('الاتجاهين', 'Bidirectional'), t('connection دايمة + state', 'Persistent connection + state'), t('chat، ألعاب، collaborative editing', 'Chat, games, collaborative editing')],
        ),
        p(
          "**Socket.IO** طبقة فوق الـ WebSocket بتضيف: reconnection تلقائي، fallback لـ long-polling، rooms، namespaces، acknowledgements، و adapter للـ scaling. Nest بيدعم الاتنين: `@nestjs/platform-socket.io` و `@nestjs/platform-ws` (raw `ws`، أخف).",
          "**Socket.IO** is a layer on top of WebSocket adding automatic reconnection, long-polling fallback, rooms, namespaces, acknowledgements and an adapter for scaling. Nest supports both `@nestjs/platform-socket.io` and `@nestjs/platform-ws` (raw `ws`, lighter).",
        ),
      ]),
      sec('gateway', t('أول Gateway', 'Your first gateway'), [
        code('bash', `npm i @nestjs/websockets @nestjs/platform-socket.io`),
        code('typescript', `
          import {
            WebSocketGateway, WebSocketServer, SubscribeMessage, MessageBody, ConnectedSocket,
            OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, WsResponse,
          } from '@nestjs/websockets';
          import { Server, Socket } from 'socket.io';

          @WebSocketGateway({ namespace: '/chat', cors: { origin: ['https://app.shop.com'], credentials: true } })
          export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
            @WebSocketServer() server: Server;
            private readonly logger = new Logger(ChatGateway.name);

            afterInit() {
              this.logger.log('Chat gateway ready');
            }

            handleConnection(client: Socket) {
              this.logger.log(\`connected \${client.id}\`);
            }

            handleDisconnect(client: Socket) {
              this.logger.log(\`disconnected \${client.id}\`);
            }

            @SubscribeMessage('ping')
            ping(@MessageBody() data: { at: number }): WsResponse<{ at: number; serverAt: number }> {
              return { event: 'pong', data: { at: data.at, serverAt: Date.now() } };
            }

            @SubscribeMessage('room:join')
            async join(@MessageBody('roomId') roomId: string, @ConnectedSocket() client: Socket) {
              await client.join(roomId);
              client.to(roomId).emit('room:user-joined', { socketId: client.id });
              return { ok: true }; // becomes the acknowledgement
            }
          }
        `, {
          notes: [
            [8, 'الـ gateway بيشتغل على نفس الـ HTTP port by default. الـ namespace بيفصل الـ channels منطقياً.', 'The gateway shares the HTTP port by default. The namespace separates channels logically.'],
            [10, '`@WebSocketServer()` بيدّيك الـ Socket.IO server (أو الـ namespace) عشان تعمل broadcast.', '`@WebSocketServer()` gives you the Socket.IO server (or namespace) for broadcasting.'],
            [27, 'لو رجعت `{ event, data }` Nest بيعمل emit لـ event للعميل ده.', 'Returning `{ event, data }` makes Nest emit that event to this client.'],
            [34, '`client.to(room)` = كل اللي في الـ room ماعدا الـ sender.', '`client.to(room)` = everyone in the room except the sender.'],
            [35, 'لو رجعت قيمة عادية والعميل باعت callback، بتبقى الـ ack.', 'Returning a plain value acts as the ack when the client passed a callback.'],
          ],
        }),
        code('typescript', `
          // client (browser / React Native)
          import { io } from 'socket.io-client';
          const socket = io('https://api.shop.com/chat', { auth: { token: accessToken } });

          socket.emit('room:join', { roomId: 'order-42' }, (ack) => console.log('joined?', ack));
          socket.on('room:user-joined', (e) => console.log('someone joined', e.socketId));
        `, { output: 'joined? { ok: true }' }),
        diagram(`
          flowchart LR
            subgraph NS["Namespace /chat"]
              R1["room: order-42"]
              R2["room: user:7"]
            end
            S1["socket A"] --> R1
            S2["socket B"] --> R1
            S2 --> R2
            S3["socket C - user 7 phone"] --> R2
        `, t('الـ socket الواحد ممكن يبقى في أكتر من room', 'One socket can be in many rooms')),
        table(
          [t('الأمر', 'Call'), t('بيوصل لمين', 'Reaches')],
          ['client.emit(e)', t('العميل ده بس', 'This client only')],
          ['client.to(room).emit(e)', t('الـ room ماعدا الـ sender', 'Room except sender')],
          ['server.to(room).emit(e)', t('كل الـ room', 'Entire room')],
          ['server.emit(e)', t('كل الـ namespace', 'Whole namespace')],
          ['client.broadcast.emit(e)', t('الكل ماعدا الـ sender', 'Everyone except sender')],
        ),
      ]),
      sec('pipeline', t('Guards و Pipes و Interceptors و Filters في الـ WS', 'Guards, pipes, interceptors and filters for WS'), [
        p(
          "نفس الـ enhancers بتاعة HTTP بتشتغل هنا، بس الـ `ExecutionContext` نوعه `ws`. بتستخدم `context.switchToWs()` عشان توصل للـ client والـ data. والأخطاء بترميها كـ `WsException` مش `HttpException`.",
          "The same enhancers from HTTP work here, but the `ExecutionContext` type is `ws`. Use `context.switchToWs()` to reach the client and data. Throw `WsException`, not `HttpException`.",
        ),
        code('typescript', `
          @Injectable()
          export class WsJwtGuard implements CanActivate {
            canActivate(ctx: ExecutionContext): boolean {
              const client = ctx.switchToWs().getClient<Socket>();
              if (!client.data.user) throw new WsException('Unauthorized');
              return true;
            }
          }

          @Catch()
          export class WsAllExceptionsFilter extends BaseWsExceptionFilter {
            catch(exception: unknown, host: ArgumentsHost) {
              const client = host.switchToWs().getClient<Socket>();
              const message = exception instanceof WsException ? exception.getError() : 'Internal error';
              client.emit('error', { message });
            }
          }

          @UseGuards(WsJwtGuard)
          @UseFilters(WsAllExceptionsFilter)
          @UsePipes(new ValidationPipe({ whitelist: true, exceptionFactory: (e) => new WsException(e) }))
          @WebSocketGateway({ namespace: '/chat' })
          export class ChatGateway {
            @SubscribeMessage('message:send')
            send(@MessageBody() dto: SendMessageDto, @ConnectedSocket() client: Socket) { /* ... */ }
          }
        `, {
          notes: [
            [5, 'الـ user اتحط في `client.data` وقت الـ handshake (الدرس الجاي).', 'The user was put on `client.data` during the handshake (next lesson).'],
            [22, 'الـ `ValidationPipe` بيرمي `BadRequestException` by default — لازم تحوله لـ `WsException`.', '`ValidationPipe` throws `BadRequestException` by default — convert it to `WsException`.'],
          ],
        }),
        warn(
          "الـ guards في الـ WS بتشتغل على كل **message** مش على الـ connection. يعني لو مفيش auth وقت الـ handshake، أي حد يقدر يفتح connection ويستهلك resources. اعمل auth في الـ handshake كمان.",
          "WS guards run on every **message**, not on the connection. Without handshake auth anyone can open a connection and consume resources. Authenticate at the handshake too.",
        ),
        mistake(
          "إنك ترمي `UnauthorizedException` (HTTP) جوه gateway — الـ default WS filter مش هيفهمها وهيبعت `Internal server error`.",
          "Throwing `UnauthorizedException` (HTTP) inside a gateway — the default WS filter does not understand it and emits `Internal server error`.",
        ),
      ]),
      sec('interceptor', t('Interceptor للـ WS: قياس الوقت', 'A WS interceptor: timing'), [
        code('typescript', `
          @Injectable()
          export class WsTimingInterceptor implements NestInterceptor {
            intercept(ctx: ExecutionContext, next: CallHandler) {
              const event = ctx.switchToWs().getPattern();
              const start = performance.now();
              return next.handle().pipe(
                tap(() => this.metrics.wsLatency.observe({ event }, performance.now() - start)),
              );
            }
          }
        `, { notes: [[4, '`getPattern()` بيرجع اسم الـ event زي `message:send`.', '`getPattern()` returns the event name such as `message:send`.']] }),
        best("سمّي الـ events بـ `resource:action` (`message:send`, `typing:start`) وخلي الـ payloads DTOs متعمل لها validation زي الـ HTTP بالظبط.", "Name events `resource:action` (`message:send`, `typing:start`) and validate payload DTOs exactly as you would for HTTP."),
      ]),
    ],
    quiz: [
      {
        q: t('إزاي توصل للـ socket جوه guard؟', 'How do you access the socket inside a guard?'),
        options: [t('`ctx.switchToHttp().getRequest()`', '`ctx.switchToHttp().getRequest()`'), t('`ctx.switchToWs().getClient()`', '`ctx.switchToWs().getClient()`'), t('`ctx.getSocket()`', '`ctx.getSocket()`'), t('`@Req()`', '`@Req()`')],
        answer: 1,
        explanation: t('الـ context نوعه ws.', 'The context type is ws.'),
        difficulty: 'beginner',
      },
      {
        q: t('`client.to(room).emit()` بيوصل لمين؟', 'Who receives `client.to(room).emit()`?'),
        options: [t('الـ sender بس', 'Sender only'), t('كل الـ room ماعدا الـ sender', 'Room except the sender'), t('كل الـ room', 'Entire room'), t('كل السيرفر', 'Whole server')],
        answer: 1,
        explanation: t('عشان كده بتستخدم `server.to()` لو عايز الـ sender كمان.', 'Use `server.to()` to include the sender.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنسب تقنية لـ progress bar بتاع export من السيرفر للعميل بس؟', 'Best fit for a server→client-only export progress bar?'),
        options: [t('WebSocket', 'WebSocket'), t('SSE', 'SSE'), t('Short polling كل 100ms', 'Short polling every 100ms'), t('gRPC', 'gRPC')],
        answer: 1,
        explanation: t('اتجاه واحد → SSE أبسط.', 'One direction → SSE is simpler.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Typing indicator', 'Typing indicator'),
        difficulty: 'intermediate',
        requirements: [
          t('event `typing:start` و`typing:stop` بـ `roomId`', '`typing:start` and `typing:stop` events with `roomId`'),
          t('ابعت للـ room ماعدا الـ sender', 'Broadcast to the room except the sender'),
          t('اتأكد إن الـ socket في الـ room أصلاً', 'Verify the socket is actually in the room'),
        ],
        solution: {
          lang: 'typescript',
          code: `@SubscribeMessage('typing:start')
start(@MessageBody('roomId') roomId: string, @ConnectedSocket() c: Socket) {
  if (!c.rooms.has(roomId)) throw new WsException('Not in room');
  c.to(roomId).emit('typing', { userId: c.data.user.id, typing: true });
}

@SubscribeMessage('typing:stop')
stop(@MessageBody('roomId') roomId: string, @ConnectedSocket() c: Socket) {
  if (!c.rooms.has(roomId)) throw new WsException('Not in room');
  c.to(roomId).emit('typing', { userId: c.data.user.id, typing: false });
}`,
        },
        explanation: t('`client.rooms` Set فيه الـ rooms الحالية للـ socket.', '`client.rooms` is a Set of the socket’s current rooms.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين Socket.IO و raw WebSocket؟', 'Socket.IO vs raw WebSocket?'),
        a: t('Socket.IO بروتوكول فوق WS بيضيف reconnection، fallback، rooms، namespaces، acks و adapters. العميل لازم يكون Socket.IO client. الـ raw `ws` أخف وstandard بس كل ده بتبنيه بنفسك.', 'Socket.IO is a protocol over WS adding reconnection, fallback, rooms, namespaces, acks and adapters; clients must use the Socket.IO client. Raw `ws` is lighter and standard but you build all that yourself.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إزاي تعمل validation للـ WS payloads؟', 'How do you validate WS payloads?'),
        a: t('`ValidationPipe` بـ `exceptionFactory` بترجع `WsException`، مع DTOs بـ class-validator، وfilter بيبعت الـ error للعميل.', '`ValidationPipe` with an `exceptionFactory` returning `WsException`, class-validator DTOs, and a filter that emits the error to the client.'),
        level: 'mid',
        kind: 'coding',
      },
    ],
    related: ['nestjs-realtime-chat-scaling', 'nestjs-project-chat', 'http'],
    realWorld: [
      t('Trello و Figma بيستخدموا WebSockets عشان التعديلات تظهر لحظياً.', 'Trello and Figma use WebSockets so edits appear instantly.'),
      t('تطبيقات التوصيل بتبعت موقع المندوب لايف على room الأوردر.', 'Delivery apps stream the courier location live to the order room.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 2. Chat & scaling
  {
    id: 'nestjs-realtime-chat-scaling',
    title: t('WS Auth و Notifications و Scaling بـ Redis Adapter', 'WS Auth, Notifications & Scaling with the Redis Adapter'),
    summary: t(
      'اعمل authentication وقت الـ handshake، ابعت notifications لحظية من أي service، وكبّر الـ chat على كذا instance بـ Redis adapter.',
      'Authenticate at the handshake, push real-time notifications from any service, and scale chat across instances with the Redis adapter.',
    ),
    difficulty: 'advanced',
    minutes: 24,
    group: G,
    prerequisites: ['nestjs-realtime-gateways'],
    objectives: [
      t('تعمل JWT auth في الـ handshake بـ middleware', 'Authenticate JWT at the handshake using middleware'),
      t('تبعت notifications لـ user على كل أجهزته بـ personal rooms', 'Notify a user on all devices via personal rooms'),
      t('تفهم ليه الـ WebSockets مش بتعمل scale لوحدها وإزاي Redis adapter بيحلها', 'Understand why WebSockets do not scale by default and how the Redis adapter fixes it'),
      t('تصمم chat architecture كاملة', 'Design a complete chat architecture'),
    ],
    sections: [
      sec('auth', t('Authentication وقت الـ Handshake', 'Authentication at the handshake'), [
        p(
          "الـ browser مش بيسمح تحط `Authorization` header على WebSocket. Socket.IO بيحل ده بـ `auth` payload في الـ handshake. هنعمل Socket.IO middleware في `afterInit` يتحقق من الـ JWT **قبل** ما الـ connection تتقبل، ويحط الـ user في `socket.data`.",
          "Browsers cannot set an `Authorization` header on a WebSocket. Socket.IO solves this with an `auth` payload in the handshake. We add a Socket.IO middleware in `afterInit` that verifies the JWT **before** the connection is accepted and stores the user in `socket.data`.",
        ),
        code('typescript', `
          @WebSocketGateway({ namespace: '/chat' })
          export class ChatGateway implements OnGatewayInit, OnGatewayConnection {
            @WebSocketServer() server: Namespace;

            constructor(private readonly jwt: JwtService, private readonly presence: PresenceService) {}

            afterInit(ns: Namespace) {
              ns.use(async (socket, next) => {
                try {
                  const token = socket.handshake.auth?.token as string | undefined;
                  if (!token) return next(new Error('UNAUTHORIZED'));
                  const payload = await this.jwt.verifyAsync<JwtPayload>(token);
                  socket.data.user = { id: payload.sub, roles: payload.roles };
                  next();
                } catch {
                  next(new Error('UNAUTHORIZED'));
                }
              });
            }

            async handleConnection(socket: Socket) {
              const userId = socket.data.user.id;
              await socket.join(\`user:\${userId}\`);
              await this.presence.online(userId, socket.id);
            }
          }
        `, {
          notes: [
            [8, 'middleware على الـ namespace — بيشتغل مرة واحدة لكل connection.', 'Middleware on the namespace — runs once per connection.'],
            [11, '`next(new Error())` بيرفض الـ connection والعميل بياخد `connect_error`.', '`next(new Error())` rejects the connection; the client receives `connect_error`.'],
            [22, 'personal room = كل أجهزة الـ user. ده مفتاح الـ notifications.', 'A personal room = all of the user’s devices. Key for notifications.'],
          ],
        }),
        code('typescript', `
          socket.on('connect_error', async (err) => {
            if (err.message === 'UNAUTHORIZED') {
              const fresh = await refreshAccessToken();
              socket.auth = { token: fresh };
              socket.connect();
            }
          });
        `, { title: t('العميل: refresh token وإعادة الاتصال', 'Client: refresh token and reconnect') }),
        warn(
          "الـ JWT اتعمله verify وقت الـ connection بس. لو الـ connection فضلت مفتوحة 8 ساعات والـ token انتهى أو الـ user اتعمله ban، هيفضل متصل. حلول: disconnect بـ timer عند `exp`، أو تسمع على event `user.banned` وتعمل `server.in(\"user:id\").disconnectSockets()`.",
          "The JWT is verified only at connection time. If a connection stays open 8 hours and the token expires or the user is banned, it stays connected. Fixes: disconnect on a timer at `exp`, or listen to a `user.banned` event and call `server.in(\"user:id\").disconnectSockets()`.",
        ),
      ]),
      sec('notifications', t('Real-time Notifications من أي مكان', 'Real-time notifications from anywhere'), [
        p(
          "الـ `OrdersService` مش المفروض يعرف حاجة عن الـ WebSockets. هيعمل emit لـ domain event، و`NotificationsGateway` يسمع ويبعت للـ personal room. وكمان نحفظ الـ notification في الـ DB عشان لو الـ user offline يشوفها بعدين.",
          "`OrdersService` should know nothing about WebSockets. It emits a domain event; `NotificationsGateway` listens and pushes to the personal room. We also persist the notification so offline users see it later.",
        ),
        code('typescript', `
          @WebSocketGateway({ namespace: '/notifications' })
          export class NotificationsGateway {
            @WebSocketServer() server: Namespace;

            constructor(private readonly repo: NotificationsRepository) {}

            @OnEvent('order.status-changed', { async: true })
            async onOrderStatus(e: OrderStatusChangedEvent) {
              const n = await this.repo.create({
                userId: e.userId,
                type: 'order-status',
                payload: { orderId: e.orderId, status: e.status },
              });
              this.server.to(\`user:\${e.userId}\`).emit('notification', n);
            }

            @SubscribeMessage('notification:read')
            markRead(@MessageBody('id') id: string, @ConnectedSocket() s: Socket) {
              return this.repo.markRead(id, s.data.user.id);
            }
          }
        `, {
          notes: [
            [9, 'persist الأول: الـ DB هي الـ source of truth، والـ socket مجرد delivery.', 'Persist first: the DB is the source of truth; the socket is just delivery.'],
            [14, 'لو الـ user فاتح 3 tabs + موبايل، الأربعة هيستلموا.', 'If the user has 3 tabs + a phone, all four receive it.'],
          ],
        }),
      ]),
      sec('scaling', t('مشكلة الـ Scaling والـ Redis Adapter', 'The scaling problem and the Redis adapter'), [
        p(
          "عندك 3 instances ورا load balancer. أحمد متصل بـ instance A، ومنى بـ instance B، وفي نفس الـ room. أحمد بعت message → `server.to(room).emit()` على A بيوصل بس للـ sockets المتصلة بـ A. منى مش هتشوف حاجة! كل instance عنده الـ rooms بتاعته في الـ memory.",
          "You have 3 instances behind a load balancer. Ahmed is connected to instance A, Mona to instance B, both in the same room. Ahmed sends a message → `server.to(room).emit()` on A reaches only sockets on A. Mona sees nothing! Each instance keeps its rooms in memory.",
        ),
        diagram(`
          flowchart TB
            LB["Load balancer - sticky sessions"]
            A["Nest instance A"]
            B["Nest instance B"]
            C["Nest instance C"]
            R[("Redis pub/sub")]
            U1["Ahmed"] --> LB
            U2["Mona"] --> LB
            LB --> A
            LB --> B
            LB --> C
            A <-- "publish / subscribe" --> R
            B <-- "publish / subscribe" --> R
            C <-- "publish / subscribe" --> R
        `, t('كل broadcast بيعدي على Redis فيوصل لكل الـ instances', 'Every broadcast goes through Redis and reaches every instance')),
        code('typescript', `
          // redis-io.adapter.ts
          import { IoAdapter } from '@nestjs/platform-socket.io';
          import { ServerOptions } from 'socket.io';
          import { createAdapter } from '@socket.io/redis-adapter';
          import { createClient } from 'redis';

          export class RedisIoAdapter extends IoAdapter {
            private adapterConstructor: ReturnType<typeof createAdapter>;

            async connectToRedis(url: string): Promise<void> {
              const pubClient = createClient({ url });
              const subClient = pubClient.duplicate();
              await Promise.all([pubClient.connect(), subClient.connect()]);
              this.adapterConstructor = createAdapter(pubClient, subClient);
            }

            createIOServer(port: number, options?: ServerOptions) {
              const server = super.createIOServer(port, options);
              server.adapter(this.adapterConstructor);
              return server;
            }
          }

          // main.ts
          const app = await NestFactory.create(AppModule);
          const redisIoAdapter = new RedisIoAdapter(app);
          await redisIoAdapter.connectToRedis(process.env.REDIS_URL!);
          app.useWebSocketAdapter(redisIoAdapter);
          await app.listen(3000);
        `, {
          notes: [
            [11, 'pub/sub محتاج اتنين connections: Redis connection في وضع subscribe مينفعش يعمل commands تانية.', 'Pub/sub needs two connections: a subscribed Redis connection cannot run other commands.'],
            [18, 'بنبدّل الـ in-memory adapter بالـ Redis adapter.', 'We swap the in-memory adapter for the Redis adapter.'],
            [26, 'لازم قبل `listen`.', 'Must be set before `listen`.'],
          ],
        }),
        info(
          "لازم **sticky sessions** في الـ load balancer لو Socket.IO بيستخدم long-polling (الـ handshake بيتعمل على كذا HTTP request ولازم يروحوا لنفس الـ instance). لو بتجبر `transports: ['websocket']` في العميل مش محتاجها، بس هتخسر الـ fallback.",
          "You need **sticky sessions** at the load balancer when Socket.IO uses long-polling (the handshake spans several HTTP requests that must hit the same instance). Forcing `transports: ['websocket']` on the client removes this need but loses the fallback.",
        ),
        tip(
          "للـ traffic العالي جداً، `@socket.io/redis-streams-adapter` بيستخدم Redis Streams وبيستحمل انقطاع Redis المؤقت من غير ما messages تضيع.",
          "For very high traffic, `@socket.io/redis-streams-adapter` uses Redis Streams and survives brief Redis outages without losing messages.",
        ),
      ]),
      sec('architecture', t('Chat Architecture كاملة', 'A complete chat architecture'), [
        ol(
          ['العميل يتصل بـ JWT؛ الـ middleware يتحقق ويحط الـ user', 'Client connects with a JWT; middleware verifies and attaches the user'],
          ['`handleConnection`: join `user:id` + rooms المحادثات + presence في Redis', '`handleConnection`: join `user:id` + conversation rooms + presence in Redis'],
          ['`message:send`: validate → تأكد إن الـ user عضو → احفظ في Postgres → broadcast للـ room → ack بالـ message ID', '`message:send`: validate → check membership → save to Postgres → broadcast to room → ack with the message ID'],
          ['الـ offline members: job في BullMQ يبعت push notification', 'Offline members: a BullMQ job sends a push notification'],
          ['الـ history بـ REST endpoint بـ cursor pagination (مش WS)', 'History via a REST endpoint with cursor pagination (not WS)'],
        ),
        code('typescript', `
          @SubscribeMessage('message:send')
          async send(@MessageBody() dto: SendMessageDto, @ConnectedSocket() s: Socket) {
            const userId = s.data.user.id;
            await this.conversations.assertMember(dto.conversationId, userId);
            const msg = await this.messages.create({ ...dto, senderId: userId });
            this.server.to(\`conv:\${dto.conversationId}\`).emit('message:new', msg);
            await this.pushQueue.add('offline-push', { messageId: msg.id });
            return { id: msg.id, createdAt: msg.createdAt }; // ack
          }
        `, {
          notes: [
            [4, 'authorization لكل message — مش كفاية إنه authenticated.', 'Authorization per message — being authenticated is not enough.'],
            [5, 'الـ `clientMessageId` في الـ DTO بيمنع التكرار لو العميل عمل resend.', 'A `clientMessageId` in the DTO prevents duplicates on client resend.'],
            [8, 'الـ ack بيخلي العميل يحوّل الـ message من «بيتبعت» لـ «اتبعت».', 'The ack lets the client flip the message from "sending" to "sent".'],
          ],
        }),
        mistake("إنك تحمّل history المحادثة كلها على الـ WebSocket وقت الـ connect — بطيء ومفيش caching. استخدم REST + pagination.", "Loading full conversation history over the WebSocket on connect — slow and uncacheable. Use REST with pagination."),
        best("خلي الـ gateway رفيع: validation + auth + delegation لـ service. الـ business logic في الـ services عشان تقدر تختبرها من غير sockets.", "Keep gateways thin: validation + auth + delegation to services. Business logic lives in services so it can be tested without sockets."),
      ]),
    ],
    quiz: [
      {
        q: t('ليه Redis adapter ضروري مع أكتر من instance؟', 'Why is the Redis adapter needed with multiple instances?'),
        options: [t('عشان يخزن الـ messages', 'To store messages'), t('عشان الـ broadcasts توصل للـ sockets على instances تانية', 'So broadcasts reach sockets on other instances'), t('عشان الـ auth', 'For auth'), t('عشان الـ CORS', 'For CORS')],
        answer: 1,
        explanation: t('الـ rooms في الـ memory لكل instance.', 'Rooms live in each instance’s memory.'),
        difficulty: 'intermediate',
      },
      {
        q: t('فين أحسن مكان تعمل JWT verify للـ socket؟', 'Where is the best place to verify a socket JWT?'),
        options: [t('في كل handler يدوي', 'In every handler manually'), t('في Socket.IO middleware وقت الـ handshake', 'In a Socket.IO middleware at handshake'), t('في الـ client', 'On the client'), t('مش محتاج', 'Not needed')],
        answer: 1,
        explanation: t('بيرفض الـ connection قبل ما تتقبل.', 'It rejects the connection before acceptance.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي تبعت notification لكل أجهزة user واحد؟', 'How do you notify all devices of one user?'),
        options: [t('loop على الـ sockets', 'Loop over sockets'), t('personal room `user:id`', 'A personal room `user:id`'), t('server.emit', 'server.emit'), t('namespace لكل user', 'A namespace per user')],
        answer: 1,
        explanation: t('كل socket للـ user بيعمل join للـ room دي.', 'Each socket of the user joins that room.'),
        difficulty: 'beginner',
      },
      {
        q: t('إمتى محتاج sticky sessions مع Socket.IO؟', 'When are sticky sessions needed with Socket.IO?'),
        options: [t('دايماً', 'Always'), t('لما long-polling مفعّل', 'When long-polling is enabled'), t('أبداً', 'Never'), t('مع SSE بس', 'Only with SSE')],
        answer: 1,
        explanation: t('الـ polling requests لازم توصل لنفس الـ instance.', 'Polling requests must hit the same instance.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Presence (online/offline)', 'Presence (online/offline)'),
        difficulty: 'advanced',
        requirements: [
          t('خزّن الـ sockets لكل user في Redis set', 'Store each user’s sockets in a Redis set'),
          t('الـ user offline بس لما آخر socket يقفل', 'User goes offline only when the last socket disconnects'),
          t('ابعت `presence` event لأصحابه', 'Emit a `presence` event to their contacts'),
        ],
        solution: {
          lang: 'typescript',
          code: `async handleConnection(s: Socket) {
  const id = s.data.user.id;
  const count = await this.redis.sAdd(\`presence:\${id}\`, s.id).then(() => this.redis.sCard(\`presence:\${id}\`));
  if (count === 1) this.broadcastPresence(id, true);
}

async handleDisconnect(s: Socket) {
  const id = s.data.user?.id;
  if (!id) return;
  await this.redis.sRem(\`presence:\${id}\`, s.id);
  if ((await this.redis.sCard(\`presence:\${id}\`)) === 0) this.broadcastPresence(id, false);
}

private async broadcastPresence(userId: string, online: boolean) {
  const contacts = await this.contacts.idsOf(userId);
  this.server.to(contacts.map((c) => \`user:\${c}\`)).emit('presence', { userId, online });
}`,
        },
        explanation: t('Redis مشترك بين الـ instances فالـ count صحيح عالمياً. `to([...])` بياخد array من الـ rooms.', 'Redis is shared across instances so the count is global. `to([...])` accepts an array of rooms.'),
      },
    ],
    interview: [
      {
        q: t('صمم chat لمليون user متصل.', 'Design chat for one million concurrent users.'),
        a: t(
          'Nest instances كتير (كل واحد ~20-50k connection) ورا LB بـ sticky أو WS-only؛ Redis adapter أو sharded pub/sub للـ fan-out؛ messages في DB قابلة للـ partitioning (Cassandra/Postgres partitioned by conversation)؛ presence في Redis بـ TTL؛ offline push عن طريق queue؛ history بـ REST + cursor؛ ack و client message IDs للـ idempotency.',
          'Many Nest instances (~20–50k connections each) behind an LB with sticky sessions or WS-only; Redis adapter or sharded pub/sub for fan-out; messages in a partitionable store (Cassandra / Postgres partitioned by conversation); presence in Redis with TTLs; offline push via a queue; history over REST with cursors; acks and client message IDs for idempotency.',
        ),
        level: 'advanced',
        kind: 'system-design',
      },
      {
        q: t('الـ broadcast شغال locally ومش شغال في production. ليه؟', 'Broadcasts work locally but not in production. Why?'),
        a: t('غالباً عندك أكتر من replica ومفيش Redis adapter، أو الـ adapter اتسجل بعد `listen`، أو الـ LB مش بيعمل upgrade للـ WS (Nginx محتاج `Upgrade` و `Connection` headers).', 'Likely multiple replicas without a Redis adapter, the adapter set after `listen`, or the LB not upgrading WS (Nginx needs `Upgrade` and `Connection` headers).'),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['nestjs-realtime-gateways', 'nestjs-project-chat', 'nestjs-deploy-docker', 'scalability'],
    realWorld: [
      t('Discord و Slack بيستخدموا gateways + pub/sub لتوزيع الـ messages.', 'Discord and Slack use gateways plus pub/sub to fan out messages.'),
      t('لوحات الـ admin بتعرض الأوردرات الجديدة لحظياً بـ personal/role rooms.', 'Admin dashboards show new orders live via personal/role rooms.'),
    ],
  },
];

export default lessons;
