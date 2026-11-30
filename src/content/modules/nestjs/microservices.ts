import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Microservices', 'Microservices');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. Fundamentals
  {
    id: 'nestjs-microservices-intro',
    title: t('Microservices في Nest: الأساسيات و @MessagePattern و @EventPattern', 'Microservices in Nest: Fundamentals, @MessagePattern and @EventPattern'),
    summary: t(
      'يعني إيه microservice، إمتى تستاهل وإمتى الـ modular monolith أحسن، وإزاي Nest بيوحّد الـ transports ورا `ClientProxy` و `@MessagePattern` و `@EventPattern`.',
      'What a microservice is, when it pays off versus a modular monolith, and how Nest unifies transports behind `ClientProxy`, `@MessagePattern` and `@EventPattern`.',
    ),
    difficulty: 'advanced',
    minutes: 24,
    group: G,
    prerequisites: ['nestjs-modules-controllers-providers', 'nestjs-dependency-injection', 'nestjs-queues-bullmq'],
    objectives: [
      t('تفرق بين monolith و modular monolith و microservices وتعرف تختار', 'Distinguish monolith, modular monolith and microservices and choose between them'),
      t('تفهم الـ architecture بتاع `@nestjs/microservices`: Server strategy و ClientProxy و packets', 'Understand the `@nestjs/microservices` architecture: server strategy, ClientProxy and packets'),
      t('تكتب request-response بـ `@MessagePattern` و event-driven بـ `@EventPattern`', 'Write request-response with `@MessagePattern` and event-driven with `@EventPattern`'),
      t('تعمل hybrid application بيسمع HTTP و TCP في نفس الوقت', 'Build a hybrid application listening on HTTP and TCP at the same time'),
    ],
    sections: [
      sec('what', t('يعني إيه Microservices؟', 'What are microservices?'), [
        p(
          "بص، الـ microservice هو service صغير **مستقل في الـ deploy**، ليه الـ database بتاعته، وبيملك business capability واحدة (Orders، Payments، Inventory). الخدمات بتكلم بعض على الشبكة — مش function call. تخيل مطعم كبير: بدل شيف واحد بيعمل كل حاجة، فيه قسم مشويات وقسم حلويات وكاشير، وكل قسم بيشتغل لوحده وبيتواصلوا بأوردرات مكتوبة.",
          "A microservice is a small service that is **independently deployable**, owns its own database and owns a single business capability (Orders, Payments, Inventory). Services talk over the network — not via function calls. Think of a large restaurant: instead of one chef doing everything there is a grill station, a dessert station and a cashier; each works independently and they communicate through written tickets.",
        ),
        table(
          [t('المعيار', 'Criterion'), 'Monolith', 'Modular monolith', 'Microservices'],
          [t('الـ Deploy', 'Deploy'), t('وحدة واحدة', 'One unit'), t('وحدة واحدة', 'One unit'), t('كل service لوحدها', 'Each service separately')],
          [t('الـ Database', 'Database'), t('واحدة مشتركة', 'One shared'), t('واحدة بـ schemas منفصلة لكل module', 'One, with a schema per module'), t('database لكل service', 'One per service')],
          [t('الاتصال', 'Communication'), t('function calls', 'Function calls'), t('public API للـ module أو events داخلية', 'Module public API or in-process events'), t('شبكة: TCP/Redis/Kafka/gRPC/HTTP', 'Network: TCP/Redis/Kafka/gRPC/HTTP')],
          [t('الـ Transactions', 'Transactions'), t('ACID عادي', 'Plain ACID'), t('ACID عادي', 'Plain ACID'), t('Saga + eventual consistency', 'Saga + eventual consistency')],
          [t('التعقيد التشغيلي', 'Operational complexity'), t('قليل', 'Low'), t('قليل', 'Low'), t('عالي: tracing، discovery، retries', 'High: tracing, discovery, retries')],
          [t('يناسب', 'Fits'), t('MVP وفريق صغير', 'MVP, small team'), t('أغلب الشركات', 'Most companies'), t('فرق كتير ومتطلبات scaling مختلفة', 'Many teams, divergent scaling needs')],
        ),
        warn(
          "الـ microservices حل لمشكلة **تنظيمية** قبل ما تكون تقنية: فرق كتير بتدوس على بعض في نفس الـ codebase. لو عندك 4 developers، ابدأ بـ modular monolith في Nest (كل feature module بـ public API واضح) وافصل لما يبقى فيه سبب حقيقي.",
          "Microservices solve an **organisational** problem before a technical one: many teams stepping on each other in one codebase. With 4 developers, start with a modular monolith in Nest (each feature module with a clear public API) and split only when there is a real reason.",
        ),
      ]),
      sec('internals', t('Nest Microservices من جوه', 'How Nest microservices work internally'), [
        p(
          "الـ package `@nestjs/microservices` بيعمل abstraction فوق الـ transport. على ناحية السيرفر فيه **Server strategy** (`ServerTCP`، `ServerRedis`، `ServerRMQ`، `ServerKafka`، `ServerGrpc`) بتستقبل الـ packets وتدوّر على الـ handler اللي الـ pattern بتاعه مطابق. على ناحية العميل فيه **`ClientProxy`** بيحوّل الـ call لـ packet ويستنى الرد. الـ packet شكله تقريباً `{ pattern, data, id }`، والـ `id` بيربط الـ response بالـ request.",
          "`@nestjs/microservices` abstracts the transport. On the server side a **server strategy** (`ServerTCP`, `ServerRedis`, `ServerRMQ`, `ServerKafka`, `ServerGrpc`) receives packets and looks up the handler whose pattern matches. On the client side a **`ClientProxy`** turns a call into a packet and awaits the reply. A packet looks roughly like `{ pattern, data, id }`; the `id` correlates the response with the request.",
        ),
        diagram(`
          sequenceDiagram
            participant GW as API Gateway (HTTP)
            participant CP as ClientProxy
            participant T as Transport (TCP/Redis/RMQ)
            participant S as Server strategy
            participant H as "@MessagePattern handler"
            GW->>CP: send({cmd:'get_order'}, {id: 7})
            CP->>T: packet {pattern, data, id: uuid}
            T->>S: deliver packet
            S->>H: match pattern, run guards/pipes/interceptors
            H-->>S: return value or Observable
            S-->>T: {id, response, isDisposed}
            T-->>CP: response packet
            CP-->>GW: Observable emits result
        `),
        p(
          "الجميل إن الـ handler نفسه بيعدي على نفس الـ pipeline بتاع HTTP: guards و pipes و interceptors و exception filters — بس الـ `ExecutionContext` نوعه `'rpc'`، وبتستخدم `context.switchToRpc().getData()` بدل الـ request.",
          "The nice part is that handlers go through the same pipeline as HTTP: guards, pipes, interceptors and exception filters — but the `ExecutionContext` type is `'rpc'`, and you use `context.switchToRpc().getData()` instead of the request.",
        ),
      ]),
      sec('first-service', t('أول Microservice بـ TCP', 'A first microservice over TCP'), [
        code('typescript', `
          // orders-service/src/main.ts
          import { NestFactory } from '@nestjs/core';
          import { MicroserviceOptions, Transport } from '@nestjs/microservices';
          import { AppModule } from './app.module';

          async function bootstrap() {
            const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
              transport: Transport.TCP,
              options: { host: '0.0.0.0', port: 4001 },
            });
            app.enableShutdownHooks();
            await app.listen();
          }
          bootstrap();
        `, {
          title: t('orders-service: main.ts', 'orders-service: main.ts'),
          notes: [
            [7, '`createMicroservice` مش بيعمل HTTP server خالص — بيسمع على الـ transport بس.', '`createMicroservice` creates no HTTP server at all — it only listens on the transport.'],
            [9, 'لازم `0.0.0.0` جوه Docker عشان الـ containers التانية توصل.', 'Use `0.0.0.0` inside Docker so other containers can reach it.'],
          ],
        }),
        code('typescript', `
          // orders-service/src/orders/orders.controller.ts
          import { Controller } from '@nestjs/common';
          import { EventPattern, MessagePattern, Payload, Ctx, TcpContext } from '@nestjs/microservices';
          import { OrdersService } from './orders.service';

          @Controller()
          export class OrdersController {
            constructor(private readonly orders: OrdersService) {}

            @MessagePattern({ cmd: 'get_order' })
            findOne(@Payload() data: { id: number }, @Ctx() ctx: TcpContext) {
              return this.orders.findOne(data.id); // Promise -> serialized reply
            }

            @EventPattern('payment.succeeded')
            async onPaid(@Payload() evt: { orderId: number; paidAt: string }) {
              await this.orders.markPaid(evt.orderId, new Date(evt.paidAt)); // no reply sent
            }
          }
        `, {
          title: t('Handlers', 'Handlers'),
          notes: [
            [10, '`@MessagePattern` = request-response: العميل مستني رد.', '`@MessagePattern` = request-response: the caller awaits a reply.'],
            [15, '`@EventPattern` = fire-and-forget: مفيش رد، وممكن أكتر من service يسمع نفس الـ event.', '`@EventPattern` = fire-and-forget: no reply, and several services may listen to the same event.'],
          ],
        }),
        code('typescript', `
          // api-gateway/src/app.module.ts
          import { Module } from '@nestjs/common';
          import { ClientsModule, Transport } from '@nestjs/microservices';
          import { ConfigModule, ConfigService } from '@nestjs/config';

          @Module({
            imports: [
              ConfigModule.forRoot({ isGlobal: true }),
              ClientsModule.registerAsync([{
                name: 'ORDERS',
                inject: [ConfigService],
                useFactory: (cfg: ConfigService) => ({
                  transport: Transport.TCP,
                  options: { host: cfg.getOrThrow('ORDERS_HOST'), port: 4001 },
                }),
              }]),
            ],
            controllers: [OrdersGatewayController],
          })
          export class AppModule {}

          // api-gateway/src/orders.gateway.controller.ts
          @Controller('orders')
          export class OrdersGatewayController {
            constructor(@Inject('ORDERS') private readonly orders: ClientProxy) {}

            @Get(':id')
            get(@Param('id', ParseIntPipe) id: number) {
              return this.orders.send({ cmd: 'get_order' }, { id }).pipe(timeout(3000));
            }

            @Post(':id/paid')
            paid(@Param('id', ParseIntPipe) id: number) {
              this.orders.emit('payment.succeeded', { orderId: id, paidAt: new Date().toISOString() });
              return { accepted: true };
            }
          }
        `, {
          title: t('الـ API Gateway بيستخدم ClientProxy', 'The API gateway uses ClientProxy'),
          notes: [
            [10, 'الـ token `ORDERS` هو اللي بتعمله `@Inject` بعدين.', 'The `ORDERS` token is what you `@Inject` later.'],
            [29, '`send()` بيرجع **cold Observable** — مفيش حاجة بتتبعت لحد ما حد يعمل subscribe. Nest بيعمل subscribe لوحده لما ترجعه من controller.', '`send()` returns a **cold Observable** — nothing is sent until someone subscribes. Nest subscribes for you when you return it from a controller.'],
            [34, '`emit()` بيبعت event؛ هو كمان Observable بس hot في أغلب الـ transports. لو عايز تتأكد إنه اتبعت استخدم `await lastValueFrom(...)`.', '`emit()` sends an event; it is also an Observable but hot on most transports. To be sure it was sent use `await lastValueFrom(...)`.'],
          ],
          output: `GET /orders/7  -> 200 {"id":7,"status":"PENDING","total":420}`,
        }),
        mistake(
          "إنك تستدعي `this.client.send(...)` جوه service ومتعملش subscribe ولا `lastValueFrom` — الـ request مش هيتبعت أصلاً لأن الـ Observable cold.",
          "Calling `this.client.send(...)` inside a service without subscribing or using `lastValueFrom` — the request is never sent because the Observable is cold.",
        ),
      ]),
      sec('patterns', t('Request-Response مقابل Event-Driven', 'Request-response vs event-driven'), [
        table(
          [t('الجانب', 'Aspect'), '@MessagePattern + send()', '@EventPattern + emit()'],
          [t('بيرجع رد؟', 'Returns a reply?'), t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('الـ Coupling', 'Coupling'), t('زمني: الـ caller مستني', 'Temporal: caller waits'), t('ضعيف: الـ producer مش عارف مين بيسمع', 'Loose: producer does not know listeners')],
          [t('عدد المستقبلين', 'Receivers'), t('handler واحد', 'One handler'), t('صفر أو أكتر', 'Zero or more')],
          [t('الاستخدام', 'Use'), t('queries: هات الـ user، احسب السعر', 'Queries: get user, compute price'), t('حقائق حصلت: OrderPlaced، PaymentFailed', 'Facts: OrderPlaced, PaymentFailed')],
          [t('الخطر', 'Risk'), t('cascade failures و latency متراكمة', 'Cascading failures, stacked latency'), t('eventual consistency وصعوبة الـ debugging', 'Eventual consistency, harder debugging')],
        ),
        p(
          "قاعدة عملية: الـ **commands/queries** اللي محتاج نتيجتها فوراً → `send`. الـ **events** (حاجة حصلت خلاص بصيغة الماضي) → `emit`. ولو سلسلة `send` طويلة (A يستنى B يستنى C)، ده distributed monolith — فكّر تخلي البيانات تيجي بالـ events وتتخزن locally.",
          "Rule of thumb: **commands/queries** whose result you need now → `send`. **Events** (things that already happened, named in past tense) → `emit`. A long `send` chain (A waits on B waits on C) is a distributed monolith — consider replicating data via events and storing it locally.",
        ),
      ]),
      sec('hybrid', t('Hybrid Application', 'Hybrid applications'), [
        p(
          "كتير بتحتاج نفس الـ app يقدّم HTTP (health checks، webhooks) ويسمع على transport كمان. ده اسمه hybrid app.",
          "Often the same app must serve HTTP (health checks, webhooks) and also listen on a transport. That is a hybrid app.",
        ),
        code('typescript', `
          const app = await NestFactory.create(AppModule);
          app.connectMicroservice<MicroserviceOptions>(
            { transport: Transport.TCP, options: { port: 4001 } },
            { inheritAppConfig: true },
          );
          await app.startAllMicroservices();
          await app.listen(3000);
        `, {
          notes: [[4, '`inheritAppConfig: true` عشان الـ global pipes/filters تتطبق على الـ microservice handlers كمان — من غيرها مش بتتطبق.', '`inheritAppConfig: true` makes global pipes/filters apply to microservice handlers too — without it they do not.']],
        }),
        version("Nest 11: الـ `ClientProxy` فيه `status` Observable و `unwrap()` للوصول للـ client الأصلي (مثلاً ioredis أو kafkajs).", "Nest 11: `ClientProxy` exposes a `status` Observable and `unwrap()` to reach the underlying client (e.g. ioredis or kafkajs)."),
      ]),
      sec('when', t('إمتى Microservices وإمتى Modular Monolith؟', 'When microservices vs modular monolith?'), [
        ul(
          ["افصل لما: فرق مختلفة بتعمل deploy بسرعات مختلفة، أو جزء محتاج scaling مختلف جداً (مثلاً video encoding)، أو متطلبات عزل (PCI للـ payments).", "Split when: different teams deploy at different cadences, a part needs very different scaling (e.g. video encoding), or isolation requirements apply (PCI for payments)."],
          ["متفصلش لما: الـ domain لسه بيتغير، الفريق صغير، مفيش observability ولا CI/CD ناضج.", "Do not split when: the domain is still shifting, the team is small, there is no observability or mature CI/CD."],
          ["في Nest: ابدأ بـ feature modules بـ exports محدودة + `@nestjs/event-emitter` للـ events الداخلية. لما تفصل، الـ event handler بيبقى `@EventPattern` بتغيير بسيط.", "In Nest: start with feature modules with narrow exports plus `@nestjs/event-emitter` for internal events. When you split, an event handler becomes an `@EventPattern` with minimal change."],
        ),
        best(
          "خلي الـ message contracts (أسماء الـ patterns وأشكال الـ payloads) في package مشترك (`libs/contracts` في Nest monorepo) عشان الـ producer والـ consumer يتفقوا على الـ types.",
          "Keep message contracts (pattern names and payload shapes) in a shared package (`libs/contracts` in a Nest monorepo) so producer and consumer agree on types.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`client.send()` بيرجع إيه؟', 'What does `client.send()` return?'),
        options: [t('Promise', 'A Promise'), t('cold Observable', 'A cold Observable'), t('void', 'void'), t('Socket', 'A socket')],
        answer: 1,
        explanation: t('مفيش حاجة بتتبعت غير بعد الـ subscribe.', 'Nothing is sent until subscription.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`@EventPattern` handler بيرجع رد للـ producer؟', 'Does an `@EventPattern` handler reply to the producer?'),
        options: [t('أيوه دايماً', 'Always'), t('لأ', 'No'), t('بس في TCP', 'Only over TCP'), t('بس لو رجّع Observable', 'Only if it returns an Observable')],
        answer: 1,
        explanation: t('الـ events fire-and-forget.', 'Events are fire-and-forget.'),
        difficulty: 'beginner',
      },
      {
        q: t('في hybrid app الـ global pipes مش شغالة على الـ microservice handlers. الحل؟', 'In a hybrid app global pipes do not run for microservice handlers. Fix?'),
        options: ['`inheritAppConfig: true`', '`app.useGlobalPipes` again', '`Transport.REDIS`', '`@Global()`'],
        answer: 0,
        explanation: t('لازم تمرر `connectMicroservice(opts, { inheritAppConfig: true })`.', '`connectMicroservice(opts, { inheritAppConfig: true })`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Users service و Gateway', 'Users service and gateway'),
        difficulty: 'intermediate',
        requirements: [
          t('microservice بـ TCP فيه `@MessagePattern(\"users.get\")`', 'A TCP microservice with `@MessagePattern(\"users.get\")`'),
          t('gateway فيه `GET /users/:id` بـ timeout ثانيتين و 504 لو اتأخر', 'A gateway exposing `GET /users/:id` with a 2s timeout returning 504 when late'),
        ],
        hints: [t('استخدم `timeout` و `catchError` من rxjs و `GatewayTimeoutException`.', 'Use rxjs `timeout` and `catchError` and `GatewayTimeoutException`.')],
        solution: {
          lang: 'typescript',
          code: `@Get(':id')
get(@Param('id', ParseIntPipe) id: number) {
  return this.users.send('users.get', { id }).pipe(
    timeout(2000),
    catchError((err) =>
      throwError(() => err instanceof TimeoutError ? new GatewayTimeoutException('users-service timed out') : err),
    ),
  );
}`,
        },
        explanation: t('الـ timeout ضروري: من غيره الـ request ممكن يفضل معلّق لو الـ service واقعة.', 'The timeout is essential: without it a request may hang forever when the service is down.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `@MessagePattern` و `@EventPattern`؟ وإمتى تستخدم كل واحد؟', 'Difference between `@MessagePattern` and `@EventPattern`, and when to use each?'),
        a: t(
          '`@MessagePattern` request-response: الـ caller بيستخدم `send()` ومستني رد بـ correlation id، handler واحد. `@EventPattern` fire-and-forget: `emit()`، مفيش رد، وأي عدد من الـ subscribers. استخدم الأول للـ queries اللي محتاج نتيجتها، والتاني لنشر حقائق حصلت (OrderPlaced) عشان تقلل الـ coupling.',
          '`@MessagePattern` is request-response: the caller uses `send()` and awaits a reply correlated by id, single handler. `@EventPattern` is fire-and-forget: `emit()`, no reply, any number of subscribers. Use the former for queries whose result you need; the latter to publish facts (OrderPlaced) and reduce coupling.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه اللي بيحصل لو مفيش handler للـ pattern؟', 'What happens if no handler matches the pattern?')],
      },
      {
        q: t('فريق من 5 عايز يبدأ مشروع جديد بـ 8 microservices. رأيك؟', 'A 5-person team wants to start a new project with 8 microservices. Your take?'),
        a: t(
          'غالباً premature. التكلفة: deployments متعددة، distributed transactions، tracing، network failures. أنصح بـ modular monolith في Nest: feature modules بحدود واضحة، كل module بيملك جداوله، والتواصل بـ events داخلية. لما module يحتاج scaling أو فريق منفصل، تفصله — والحدود جاهزة.',
          'Probably premature. Costs: many deployments, distributed transactions, tracing, network failures. I would recommend a modular monolith in Nest: feature modules with clear boundaries, each owning its tables, communicating via in-process events. When a module needs separate scaling or a team, extract it — the boundaries are already there.',
        ),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-queues-bullmq', 'backend-arch', 'distributed'],
    realWorld: [
      t('متاجر كبيرة بتفصل الـ payments كـ service لوحده عشان الـ PCI compliance.', 'Large shops split payments into its own service for PCI compliance.'),
      t('Nest monorepo (`nest g app`) بيخلي الـ gateway والـ services في repo واحد بـ libs مشتركة.', 'A Nest monorepo (`nest g app`) keeps the gateway and services in one repo with shared libs.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 2. Transports & reliability
  {
    id: 'nestjs-microservices-transports',
    title: t('الـ Transports: Redis و RabbitMQ و Kafka و gRPC + الأخطاء والـ Acks', 'Transports: Redis, RabbitMQ, Kafka, gRPC + Errors and Acks'),
    summary: t(
      'مقارنة عملية للـ transports في Nest، الـ manual acknowledgements في RabbitMQ، الـ `RpcException` و exception filters للـ RPC، والـ retries والـ timeouts.',
      'A practical comparison of Nest transports, manual acknowledgements in RabbitMQ, `RpcException` and RPC exception filters, plus retries and timeouts.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: G,
    prerequisites: ['nestjs-microservices-intro'],
    objectives: [
      t('تختار الـ transport المناسب (TCP/Redis/RMQ/Kafka/gRPC) حسب الضمانات المطلوبة', 'Pick the right transport (TCP/Redis/RMQ/Kafka/gRPC) by required guarantees'),
      t('تعمل manual ack و nack في RabbitMQ', 'Implement manual ack and nack in RabbitMQ'),
      t('تتعامل مع الأخطاء بـ `RpcException` وتحوّلها لـ HTTP في الـ gateway', 'Handle errors with `RpcException` and map them to HTTP in the gateway'),
      t('تطبّق retries و timeouts و idempotency', 'Apply retries, timeouts and idempotency'),
    ],
    sections: [
      sec('compare', t('مقارنة الـ Transports', 'Comparing transports'), [
        table(
          ['Transport', t('الـ Delivery', 'Delivery'), t('الـ Persistence', 'Persistence'), t('مناسب لـ', 'Good for'), t('ملاحظات', 'Notes')],
          ['TCP', t('مباشر، مفيش broker', 'Direct, no broker'), t('لأ', 'No'), t('request-response داخلي بسيط', 'Simple internal request-response'), t('لو الـ service واقعة الـ message ضاعت', 'If the service is down the message is lost')],
          ['Redis (pub/sub)', 'at-most-once', t('لأ', 'No'), t('events خفيفة، notifications', 'Lightweight events, notifications'), t('مفيش subscriber = مفيش استلام', 'No subscriber = no delivery')],
          ['RabbitMQ', t('at-least-once مع manual ack', 'At-least-once with manual ack'), t('أيوه (durable queues)', 'Yes (durable queues)'), t('commands و work queues', 'Commands and work queues'), t('routing مرن، DLX', 'Flexible routing, DLX')],
          ['Kafka', t('at-least-once، ترتيب جوه الـ partition', 'At-least-once, ordered per partition'), t('أيوه (log بيتعاد)', 'Yes (replayable log)'), t('event streaming، analytics، event sourcing', 'Event streaming, analytics, event sourcing'), t('consumer groups، replay', 'Consumer groups, replay')],
          ['gRPC', t('request-response و streaming', 'Request-response and streaming'), t('لأ', 'No'), t('APIs داخلية typed وسريعة', 'Fast typed internal APIs'), t('عقد بـ `.proto`، HTTP/2', '`.proto` contract, HTTP/2')],
          ['NATS', t('at-most-once (JetStream: at-least-once)', 'At-most-once (JetStream: at-least-once)'), t('اختياري', 'Optional'), t('latency قليلة جداً', 'Very low latency'), t('queue groups', 'Queue groups')],
        ),
        tip(
          "لو مش متأكد: RabbitMQ للـ commands اللي لازم تتنفذ، Kafka لو محتاج replay وتاريخ للأحداث، gRPC للـ sync calls الداخلية الـ typed.",
          "If unsure: RabbitMQ for commands that must execute, Kafka when you need replay and event history, gRPC for typed internal synchronous calls.",
        ),
      ]),
      sec('rmq', t('RabbitMQ مع Manual Acknowledgement', 'RabbitMQ with manual acknowledgement'), [
        p(
          "بالـ default الـ RMQ transport بيعمل **auto-ack**: أول ما الـ message توصل، RabbitMQ بيمسحها. لو الـ handler وقع في النص، الـ message ضاعت. الحل `noAck: false` وتعمل ack بإيدك بعد ما الشغل يخلص فعلاً.",
          "By default the RMQ transport **auto-acks**: as soon as a message arrives RabbitMQ deletes it. If the handler crashes halfway, the message is lost. The fix is `noAck: false` and acking manually once the work has truly completed.",
        ),
        code('typescript', `
          // billing-service/main.ts
          const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
            transport: Transport.RMQ,
            options: {
              urls: [process.env.RABBITMQ_URL!],
              queue: 'billing',
              queueOptions: { durable: true, arguments: { 'x-dead-letter-exchange': 'billing.dlx' } },
              noAck: false,
              prefetchCount: 10,
            },
          });

          // billing.controller.ts
          @EventPattern('order.placed')
          async charge(@Payload() evt: OrderPlaced, @Ctx() ctx: RmqContext) {
            const channel = ctx.getChannelRef();
            const msg = ctx.getMessage();
            try {
              await this.billing.chargeOnce(evt.orderId, evt.total); // idempotent
              channel.ack(msg);
            } catch (e) {
              const retriable = e instanceof PaymentGatewayTimeout;
              channel.nack(msg, false, false); // -> DLX (retry queue with TTL or parking lot)
              this.logger.error({ orderId: evt.orderId, retriable, err: e }, 'charge failed');
            }
          }
        `, {
          notes: [
            [7, 'الـ DLX بيستقبل الـ messages اللي اتعملها nack من غير requeue.', 'The DLX receives messages nacked without requeue.'],
            [9, '`prefetchCount` بيحدد كام message غير مـ ack ممكن الـ consumer يمسكهم — backpressure.', '`prefetchCount` caps unacked messages a consumer holds — backpressure.'],
            [20, 'الـ ack بعد ما الشغل يخلص: لو الـ process مات قبله، RabbitMQ بيعيد الـ message لـ consumer تاني.', 'Ack after the work: if the process dies first, RabbitMQ redelivers to another consumer.'],
            [23, '`nack(msg, false, true)` كان هيعمل requeue فوراً = loop لا نهائي لو الخطأ دايم. خليه يروح DLX.', '`nack(msg, false, true)` would requeue immediately = infinite loop on permanent errors. Route to the DLX instead.'],
          ],
        }),
        warn(
          "at-least-once معناها إن نفس الـ message ممكن توصل مرتين. لازم الـ handler يبقى **idempotent**: مثلاً جدول `processed_messages(message_id PRIMARY KEY)` أو unique constraint على `(order_id)` في جدول الـ charges.",
          "At-least-once means the same message may arrive twice. The handler must be **idempotent**: e.g. a `processed_messages(message_id PRIMARY KEY)` table or a unique constraint on `(order_id)` in the charges table.",
        ),
      ]),
      sec('kafka-grpc', t('Kafka و gRPC باختصار', 'Kafka and gRPC in brief'), [
        code('typescript', `
          // Kafka consumer
          app.connectMicroservice<MicroserviceOptions>({
            transport: Transport.KAFKA,
            options: {
              client: { clientId: 'analytics', brokers: ['kafka:9092'] },
              consumer: { groupId: 'analytics-consumer' },
            },
          });

          @EventPattern('orders.events')
          handle(@Payload() evt: OrderEvent, @Ctx() ctx: KafkaContext) {
            const { offset } = ctx.getMessage();
            const partition = ctx.getPartition();
            return this.projector.apply(evt, { partition, offset });
          }
        `, {
          title: t('Kafka', 'Kafka'),
          notes: [[6, 'كل الـ instances اللي ليها نفس الـ `groupId` بيتقسموا الـ partitions بينهم.', 'All instances sharing a `groupId` split the partitions between them.']],
        }),
        code('typescript', `
          // proto/inventory.proto
          // service InventoryService { rpc Reserve (ReserveRequest) returns (ReserveReply); }

          app.connectMicroservice<MicroserviceOptions>({
            transport: Transport.GRPC,
            options: { package: 'inventory', protoPath: join(__dirname, '../proto/inventory.proto'), url: '0.0.0.0:5000' },
          });

          @Controller()
          export class InventoryGrpcController {
            @GrpcMethod('InventoryService', 'Reserve')
            reserve(req: { sku: string; qty: number }): Promise<{ ok: boolean; left: number }> {
              return this.inventory.reserve(req.sku, req.qty);
            }
          }
        `, {
          title: t('gRPC', 'gRPC'),
          notes: [[11, '`@GrpcMethod` بيربط الـ method بـ rpc في الـ `.proto`؛ الـ types لازم تطابق العقد.', '`@GrpcMethod` binds to an rpc in the `.proto`; types must match the contract.']],
        }),
      ]),
      sec('errors', t('الأخطاء: RpcException والـ Filters', 'Errors: RpcException and filters'), [
        p(
          "جوه الـ microservice، `HttpException` ملهاش معنى (مفيش HTTP). ارمي `RpcException` بـ payload منظم، وفي الـ gateway حوّله لـ HTTP status مناسب.",
          "Inside a microservice `HttpException` is meaningless (there is no HTTP). Throw `RpcException` with a structured payload, and map it to an HTTP status in the gateway.",
        ),
        code('typescript', `
          // orders-service
          throw new RpcException({ code: 'ORDER_NOT_FOUND', status: 404, message: \`Order \${id} not found\` });

          // api-gateway: map RPC errors to HTTP
          @Get(':id')
          get(@Param('id', ParseIntPipe) id: number) {
            return this.orders.send({ cmd: 'get_order' }, { id }).pipe(
              timeout(3000),
              catchError((err) => {
                if (err instanceof TimeoutError) return throwError(() => new GatewayTimeoutException());
                const status = typeof err?.status === 'number' ? err.status : 502;
                return throwError(() => new HttpException({ code: err?.code ?? 'UPSTREAM_ERROR', message: err?.message }, status));
              }),
            );
          }
        `, {
          notes: [
            [2, 'الـ object ده هو اللي بيوصل للـ client كـ error (من غير stack trace).', 'This object is what reaches the client as the error (no stack trace).'],
            [11, 'الـ gateway هو اللي بيقرر الـ HTTP status — الـ service مش لازم تعرف HTTP.', 'The gateway decides the HTTP status — the service need not know HTTP.'],
          ],
          output: `GET /orders/999 -> 404 {"code":"ORDER_NOT_FOUND","message":"Order 999 not found"}`,
        }),
        code('typescript', `
          @Catch()
          export class AllRpcExceptionsFilter extends BaseRpcExceptionFilter {
            private readonly logger = new Logger('RPC');
            catch(exception: unknown, host: ArgumentsHost) {
              this.logger.error(exception);
              if (exception instanceof RpcException) return super.catch(exception, host);
              return super.catch(new RpcException({ code: 'INTERNAL', status: 500 }), host);
            }
          }
        `, {
          title: t('Filter عام للـ RPC', 'A catch-all RPC filter'),
          notes: [[7, 'بيمنع تسريب تفاصيل الأخطاء الداخلية (SQL errors مثلاً) للـ services التانية.', 'Prevents leaking internal error details (e.g. SQL errors) to other services.']],
        }),
      ]),
      sec('retries', t('Retries و Timeouts و Circuit Breaker', 'Retries, timeouts and circuit breakers'), [
        ol(
          ["**Timeout دايماً** على أي `send()` — من غيره الـ requests بتتراكم والـ memory بتزيد.", "**Always set a timeout** on every `send()` — otherwise requests pile up and memory grows."],
          ["**Retry بس للأخطاء المؤقتة** (timeout، connection refused) وبـ exponential backoff + jitter، ومش أكتر من 2–3 مرات.", "**Retry only transient errors** (timeout, connection refused) with exponential backoff + jitter, at most 2–3 times."],
          ["**Retry بس للعمليات الـ idempotent** أو اللي معاها idempotency key.", "**Retry only idempotent operations** or those carrying an idempotency key."],
          ["**Circuit breaker** (مثلاً `opossum`) يقفل الـ calls لـ service بايظة لفترة بدل ما تغرقها.", "**Circuit breaker** (e.g. `opossum`) stops calls to a failing service for a while instead of hammering it."],
        ),
        code('typescript', `
          import { retry, timer, timeout } from 'rxjs';

          getPrice(sku: string) {
            return this.pricing.send('price.get', { sku }).pipe(
              timeout(1500),
              retry({
                count: 2,
                delay: (err, attempt) => {
                  if (!(err instanceof TimeoutError)) throw err;          // do not retry business errors
                  return timer(2 ** attempt * 100 + Math.random() * 100); // backoff + jitter
                },
              }),
            );
          }
        `, {
          notes: [[9, 'رمي الخطأ جوه `delay` بيوقف الـ retry ويوصّله للـ subscriber.', 'Throwing inside `delay` stops retrying and propagates the error.']],
        }),
        mistake(
          "الـ retries في كل طبقة (gateway 3 × service 3 × DB 3 = 27 محاولة) — ده **retry storm** بيوقع النظام كله وقت الأزمة. حط الـ retry في طبقة واحدة.",
          "Retries at every layer (gateway 3 × service 3 × DB 3 = 27 attempts) — a **retry storm** that takes the whole system down during an incident. Retry in one layer only.",
        ),
        best(
          "ابعت `correlationId` في كل message (مثلاً في الـ payload أو الـ headers) واطبعه في الـ logs، أو استخدم OpenTelemetry عشان تتبع الـ request عبر كل الـ services.",
          "Pass a `correlationId` in every message (payload or headers) and log it, or use OpenTelemetry to trace a request across all services.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('في RabbitMQ بـ `noAck: false`، إيه اللي بيحصل لو الـ consumer مات قبل `ack`؟', 'With RabbitMQ `noAck: false`, what happens if the consumer dies before `ack`?'),
        options: [t('الـ message بتضيع', 'The message is lost'), t('بتتبعت لـ consumer تاني', 'It is redelivered to another consumer'), t('بتروح DLX فوراً', 'It goes to the DLX immediately'), t('Nest بيعمل ack لوحده', 'Nest acks automatically')],
        answer: 1,
        explanation: t('الـ unacked messages بترجع للـ queue لما الـ channel يتقفل.', 'Unacked messages return to the queue when the channel closes.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي transport مناسب لـ replay للأحداث القديمة؟', 'Which transport supports replaying old events?'),
        options: ['TCP', 'Redis pub/sub', 'Kafka', 'gRPC'],
        answer: 2,
        explanation: t('Kafka log بيتخزن وتقدر ترجع لـ offset قديم.', 'Kafka stores a log and you can rewind to an old offset.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ترمي إيه جوه microservice handler عشان ترجع error منظم؟', 'What do you throw inside a microservice handler to return a structured error?'),
        options: ['HttpException', 'RpcException', 'WsException', 'Error'],
        answer: 1,
        explanation: t('`RpcException` بيتعمله serialize ويوصل للـ caller.', '`RpcException` is serialised and delivered to the caller.'),
        difficulty: 'beginner',
      },
      {
        q: t('إمتى الـ retry خطر؟', 'When is retrying dangerous?'),
        options: [t('على timeout لـ GET', 'On a GET timeout'), t('على عملية مش idempotent زي charge من غير key', 'On a non-idempotent operation like a charge without a key'), t('على connection refused', 'On connection refused'), t('أبداً', 'Never')],
        answer: 1,
        explanation: t('ممكن تخصم من العميل مرتين.', 'You could charge the customer twice.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Consumer idempotent لـ RabbitMQ', 'Idempotent RabbitMQ consumer'),
        difficulty: 'advanced',
        requirements: [
          t('`@EventPattern(\"order.placed\")` بـ manual ack', '`@EventPattern(\"order.placed\")` with manual ack'),
          t('لو نفس الـ `messageId` وصل مرتين يتعمل ack من غير تنفيذ', 'If the same `messageId` arrives twice, ack without re-executing'),
          t('الأخطاء تروح DLX', 'Failures go to the DLX'),
        ],
        solution: {
          lang: 'typescript',
          code: `@EventPattern('order.placed')
async onPlaced(@Payload() evt: { messageId: string; orderId: number }, @Ctx() ctx: RmqContext) {
  const ch = ctx.getChannelRef(); const msg = ctx.getMessage();
  try {
    await this.dataSource.transaction(async (em) => {
      const inserted = await em.createQueryBuilder().insert().into('processed_messages')
        .values({ id: evt.messageId }).orIgnore().execute();
      if (!inserted.identifiers.length) return;       // duplicate -> skip
      await em.getRepository(Invoice).insert({ orderId: evt.orderId });
    });
    ch.ack(msg);
  } catch (e) {
    ch.nack(msg, false, false);                       // dead-letter
  }
}`,
        },
        explanation: t('الـ insert في `processed_messages` والشغل نفسه في نفس الـ transaction، فمفيش حالة نص-نص.', 'The `processed_messages` insert and the work share one transaction, so there is no half-done state.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تضمن إن event اتنشر لو الـ DB transaction نجحت بس؟', 'How do you guarantee an event is published only if the DB transaction succeeded?'),
        a: t(
          'بـ **Transactional Outbox**: جوه نفس الـ transaction بتكتب الـ order وصف في جدول `outbox`. process منفصل (cron أو CDC زي Debezium) بيقرا الـ outbox وينشر على الـ broker ويعلّم الصف إنه اتنشر. النتيجة at-least-once، والـ consumers idempotent.',
          'With a **transactional outbox**: in the same transaction you write the order and a row in an `outbox` table. A separate process (a poller or CDC like Debezium) reads the outbox, publishes to the broker and marks the row published. That yields at-least-once; consumers are idempotent.',
        ),
        level: 'advanced',
        kind: 'system-design',
      },
      {
        q: t('Redis transport ولا RabbitMQ لإرسال أوامر الدفع؟', 'Redis transport or RabbitMQ for payment commands?'),
        a: t('RabbitMQ: durable queues و manual ack و DLX. الـ Redis pub/sub at-most-once — لو مفيش subscriber شغال وقتها الأمر بيضيع.', 'RabbitMQ: durable queues, manual ack and DLX. Redis pub/sub is at-most-once — if no subscriber is running at that moment the command is lost.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('الـ gateway بيرجع 500 بـ "There is no matching message handler defined". إيه السبب؟', 'The gateway returns 500 with "There is no matching message handler defined". Cause?'),
        a: t('الـ pattern مش متطابق حرفياً (object `{cmd}` مقابل string، أو اسم غلط)، أو الـ controller مش متسجل في module، أو الـ gateway بيكلم service/queue غلط.', 'The pattern does not match exactly (object `{cmd}` vs string, or a typo), the controller is not registered in a module, or the gateway is talking to the wrong service/queue.'),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['nestjs-microservices-intro', 'nestjs-queues-reliability', 'caching-messaging'],
    realWorld: [
      t('أنظمة الدفع بتستخدم RabbitMQ بـ DLX لمراجعة العمليات الفاشلة يدوياً.', 'Payment systems use RabbitMQ with a DLX for manual review of failed operations.'),
      t('Kafka بيغذّي الـ analytics والـ search indexes من events الأوردرات.', 'Kafka feeds analytics and search indexes from order events.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 3. Gateway & distributed architecture
  {
    id: 'nestjs-microservices-gateway',
    title: t('API Gateway والتواصل بين الـ Services والـ Distributed Architecture', 'API Gateway, Service Communication and Distributed Architecture'),
    summary: t(
      'إزاي تبني API gateway في Nest (auth، aggregation، rate limiting)، وتتعامل مع الـ distributed transactions بالـ Saga، والـ tracing، والـ monorepo للـ contracts.',
      'How to build an API gateway in Nest (auth, aggregation, rate limiting), handle distributed transactions with sagas, trace requests, and share contracts via a monorepo.',
    ),
    difficulty: 'advanced',
    minutes: 23,
    group: G,
    prerequisites: ['nestjs-microservices-transports'],
    objectives: [
      t('تصمم API gateway بيعمل auth مرة واحدة ويوزّع الـ requests', 'Design an API gateway that authenticates once and routes requests'),
      t('تعمل aggregation من أكتر من service بالتوازي', 'Aggregate data from several services in parallel'),
      t('تطبّق Saga (choreography و orchestration) بدل الـ distributed transactions', 'Apply sagas (choreography and orchestration) instead of distributed transactions'),
      t('تنظّم الـ contracts في Nest monorepo', 'Organise contracts in a Nest monorepo'),
    ],
    sections: [
      sec('arch', t('الصورة الكاملة', 'The big picture'), [
        diagram(`
          flowchart LR
            C["Clients: Web / Mobile"] --> LB["Load Balancer / Nginx"]
            LB --> GW["API Gateway - NestJS HTTP"]
            GW -- "TCP/gRPC send" --> U["Users Service"]
            GW -- "TCP/gRPC send" --> O["Orders Service"]
            GW -- "TCP/gRPC send" --> P["Catalog Service"]
            O -- "emit order.placed" --> MQ[("RabbitMQ / Kafka")]
            MQ --> B["Billing Service"]
            MQ --> N["Notifications Service"]
            U --- UDB[("users DB")]
            O --- ODB[("orders DB")]
            B --- BDB[("billing DB")]
        `, t('الـ gateway هو الباب الوحيد للعملاء؛ الـ services بتتكلم sync للـ queries و async للأحداث.', 'The gateway is the only door for clients; services talk synchronously for queries and asynchronously for events.')),
        ul(
          ["**الـ Gateway**: authentication، rate limiting، CORS، request aggregation، تحويل الأخطاء لـ HTTP. مفيش business logic.", "**Gateway**: authentication, rate limiting, CORS, request aggregation, mapping errors to HTTP. No business logic."],
          ["**كل service** بتملك الـ data بتاعتها — مفيش service بتقرا من DB service تانية.", "**Each service** owns its data — no service reads another service's database."],
          ["**الـ Broker** بيفصل الـ producers عن الـ consumers زمنياً.", "**The broker** decouples producers from consumers in time."],
        ),
      ]),
      sec('gateway', t('Gateway في Nest: Auth مرة واحدة + Aggregation', 'A Nest gateway: authenticate once + aggregation'), [
        code('typescript', `
          @Controller('dashboard')
          @UseGuards(JwtAuthGuard)
          export class DashboardController {
            constructor(
              @Inject('USERS') private readonly users: ClientProxy,
              @Inject('ORDERS') private readonly orders: ClientProxy,
            ) {}

            @Get()
            async get(@CurrentUser() user: AuthUser) {
              const ctx = { userId: user.id, roles: user.roles, correlationId: randomUUID() };
              const [profile, recent] = await Promise.all([
                lastValueFrom(this.users.send('users.profile', { ...ctx }).pipe(timeout(1000))),
                lastValueFrom(
                  this.orders.send('orders.recent', { ...ctx, limit: 5 }).pipe(
                    timeout(1000),
                    catchError(() => of([])), // degrade gracefully
                  ),
                ),
              ]);
              return { profile, recentOrders: recent };
            }
          }
        `, {
          notes: [
            [2, 'الـ JWT بيتتحقق منه **هنا بس**؛ الـ services الداخلية بتستلم `userId` و `roles` موثوقين.', 'The JWT is verified **only here**; internal services receive trusted `userId` and `roles`.'],
            [12, '`Promise.all` = الـ calls بالتوازي، فالـ latency = أبطأ call مش مجموعهم.', '`Promise.all` = calls run in parallel, so latency = slowest call, not the sum.'],
            [17, 'لو الـ orders واقعة، الـ dashboard يفضل شغال بـ list فاضية بدل 500.', 'If orders is down, the dashboard still works with an empty list instead of a 500.'],
          ],
        }),
        warn(
          "الـ internal network مش trust zone تلقائياً. في بيئات حساسة استخدم mTLS بين الـ services أو service mesh، وماتعرضش ports الـ microservices للإنترنت.",
          "The internal network is not automatically a trust zone. In sensitive environments use mTLS between services or a service mesh, and never expose microservice ports to the internet.",
        ),
      ]),
      sec('saga', t('الـ Saga بدل الـ Distributed Transaction', 'Sagas instead of distributed transactions'), [
        p(
          "مفيش `BEGIN ... COMMIT` بيغطي 3 databases. الـ Saga = سلسلة local transactions، ولكل خطوة **compensating action** بتلغي أثرها لو خطوة بعدها فشلت. مثال الأوردر: احجز المخزون → اخصم الفلوس → أكد الأوردر. لو الخصم فشل → فك حجز المخزون → ألغي الأوردر.",
          "There is no `BEGIN ... COMMIT` across 3 databases. A saga is a sequence of local transactions, each with a **compensating action** that undoes it if a later step fails. Order example: reserve stock → charge payment → confirm order. If the charge fails → release stock → cancel order.",
        ),
        diagram(`
          sequenceDiagram
            participant O as Orders
            participant I as Inventory
            participant B as Billing
            O->>O: create order PENDING
            O-)I: order.placed
            I->>I: reserve stock
            I-)B: stock.reserved
            B->>B: charge card - FAILS
            B-)I: payment.failed
            I->>I: release stock (compensation)
            B-)O: payment.failed
            O->>O: mark CANCELLED (compensation)
        `),
        table(
          [t('النوع', 'Style'), t('الفكرة', 'Idea'), t('مميزات', 'Pros'), t('عيوب', 'Cons')],
          ['Choreography', t('كل service بتسمع events وتتصرف', 'Each service reacts to events'), t('مفيش مركز، coupling قليل', 'No central point, low coupling'), t('صعب تشوف الـ flow كله', 'Hard to see the whole flow')],
          ['Orchestration', t('service (orchestrator) بتدي أوامر بالترتيب وبتحفظ state', 'An orchestrator issues commands in order and keeps state'), t('الـ flow واضح في مكان واحد', 'Flow visible in one place'), t('الـ orchestrator ممكن يبقى god service', 'Orchestrator may become a god service')],
        ),
        code('typescript', `
          // Orchestrator state machine (orders-service), persisted per order
          type SagaStep = 'RESERVING' | 'CHARGING' | 'CONFIRMED' | 'COMPENSATING' | 'CANCELLED';

          @EventPattern('stock.reserved')
          async onReserved(@Payload() e: { orderId: string }) {
            await this.saga.transition(e.orderId, 'RESERVING', 'CHARGING');
            this.billing.emit('billing.charge', { orderId: e.orderId, idempotencyKey: \`charge-\${e.orderId}\` });
          }

          @EventPattern('payment.failed')
          async onPaymentFailed(@Payload() e: { orderId: string }) {
            await this.saga.transition(e.orderId, 'CHARGING', 'COMPENSATING');
            this.inventory.emit('inventory.release', { orderId: e.orderId });
          }
        `, {
          notes: [
            [6, '`transition(from, to)` بيعمل `UPDATE ... WHERE step = from` — لو الـ event اتكرر مش هيعمل حاجة.', '`transition(from, to)` runs `UPDATE ... WHERE step = from` — a duplicate event does nothing.'],
            [7, 'الـ idempotency key بيمنع خصم مزدوج لو الأمر اتبعت مرتين.', 'The idempotency key prevents a double charge if the command is sent twice.'],
          ],
        }),
      ]),
      sec('monorepo', t('Nest Monorepo والـ Contracts', 'Nest monorepo and contracts'), [
        code('bash', `
          nest new shop && cd shop
          nest g app api-gateway
          nest g app orders-service
          nest g library contracts
          # apps/api-gateway, apps/orders-service, libs/contracts
        `),
        code('typescript', `
          // libs/contracts/src/orders.ts
          export const ORDERS_PATTERNS = {
            GET: 'orders.get',
            RECENT: 'orders.recent',
          } as const;

          export const ORDER_EVENTS = { PLACED: 'order.placed.v1' } as const;

          export interface OrderPlacedV1 {
            orderId: string;
            userId: string;
            total: number;      // minor units (piasters/cents)
            occurredAt: string; // ISO
          }
        `, {
          notes: [
            [7, 'حط version في اسم الـ event؛ لما الشكل يتغير بشكل breaking تنشر `v2` جنب `v1` لفترة.', 'Version the event name; on a breaking change publish `v2` alongside `v1` for a while.'],
            [11, 'الفلوس بالـ minor units (integer) عشان تتجنب أخطاء الـ floating point.', 'Money in minor units (integer) to avoid floating-point errors.'],
          ],
        }),
        best(
          "الـ consumers لازم يكونوا **tolerant readers**: يتجاهلوا الـ fields الجديدة ومايقعوش عليها، عشان الـ producer يقدر يضيف fields من غير ما يكسر حد.",
          "Consumers must be **tolerant readers**: ignore unknown fields instead of failing, so producers can add fields without breaking anyone.",
        ),
      ]),
      sec('ops', t('الـ Observability في نظام موزع', 'Observability in a distributed system'), [
        ul(
          ["**Correlation ID**: الـ gateway بيولّده (أو ياخده من `x-request-id`) وبيمرره في كل message؛ كل log فيه الـ ID.", "**Correlation ID**: the gateway generates it (or takes `x-request-id`) and passes it in every message; every log line includes it."],
          ["**Distributed tracing**: OpenTelemetry SDK + auto-instrumentation لـ HTTP و amqplib و kafkajs و pg → Jaeger/Tempo.", "**Distributed tracing**: OpenTelemetry SDK + auto-instrumentation for HTTP, amqplib, kafkajs and pg → Jaeger/Tempo."],
          ["**Health**: كل service فيها Terminus `MicroserviceHealthIndicator` للـ broker و DB.", "**Health**: each service exposes Terminus `MicroserviceHealthIndicator` for the broker and DB."],
          ["**Metrics**: queue depth، consumer lag (Kafka)، error rate، p95 latency لكل pattern.", "**Metrics**: queue depth, consumer lag (Kafka), error rate, p95 latency per pattern."],
        ),
        mistake(
          "Shared database بين الـ services «عشان أسهل» — كده أي تغيير في الـ schema بيكسر services تانية، وانت رجعت monolith بس أبطأ.",
          "A shared database between services \"because it's easier\" — any schema change then breaks other services, and you are back to a monolith, only slower.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('مين المفروض يتحقق من الـ JWT في architecture فيها gateway؟', 'Who should verify the JWT in a gateway architecture?'),
        options: [t('كل service', 'Every service'), t('الـ gateway، والـ services تستلم identity موثوقة', 'The gateway; services receive a trusted identity'), t('الـ DB', 'The DB'), t('محدش', 'No one')],
        answer: 1,
        explanation: t('ومع mTLS أو network policies عشان محدش يتجاوز الـ gateway.', 'Together with mTLS or network policies so nobody bypasses the gateway.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ compensating action في الـ Saga هي إيه؟', 'What is a compensating action in a saga?'),
        options: [t('rollback للـ DB', 'A DB rollback'), t('عملية business بتلغي أثر خطوة سابقة', 'A business operation that undoes a previous step'), t('retry', 'A retry'), t('lock', 'A lock')],
        answer: 1,
        explanation: t('الخطوة السابقة اتعملها commit خلاص، فلازم عملية عكسية.', 'The previous step already committed, so an inverse operation is needed.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه عيب الـ choreography الأساسي؟', 'Main drawback of choreography?'),
        options: [t('single point of failure', 'Single point of failure'), t('صعب تتابع الـ flow الكامل', 'Hard to follow the whole flow'), t('مش بيدعم events', 'No events'), t('بطيء جداً', 'Very slow')],
        answer: 1,
        explanation: t('الـ logic متوزع على services كتير.', 'Logic is spread across many services.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Aggregation endpoint بـ degradation', 'Aggregation endpoint with degradation'),
        difficulty: 'advanced',
        requirements: [
          t('`GET /products/:id` يجمع catalog (إجباري) و reviews (اختياري) و stock (اختياري)', '`GET /products/:id` combines catalog (required), reviews (optional) and stock (optional)'),
          t('لو catalog وقع → 503؛ لو التانيين وقعوا → `null` في الـ field', 'If catalog fails → 503; if the others fail → `null` in that field'),
        ],
        solution: {
          lang: 'typescript',
          code: `@Get(':id')
async get(@Param('id') id: string) {
  const call = <T>(c: ClientProxy, p: string) => lastValueFrom(c.send<T>(p, { id }).pipe(timeout(800)));
  const [product, reviews, stock] = await Promise.allSettled([
    call(this.catalog, 'catalog.get'), call(this.reviews, 'reviews.summary'), call(this.stock, 'stock.get'),
  ]);
  if (product.status === 'rejected') throw new ServiceUnavailableException('catalog unavailable');
  return {
    ...product.value,
    reviews: reviews.status === 'fulfilled' ? reviews.value : null,
    stock: stock.status === 'fulfilled' ? stock.value : null,
  };
}`,
        },
        explanation: t('`allSettled` مش بيقف عند أول فشل، فتقدر تقرر لكل dependency لوحدها.', '`allSettled` does not stop at the first failure, so you decide per dependency.'),
      },
    ],
    interview: [
      {
        q: t('صمم flow لعمل order في microservices من غير distributed transaction.', 'Design an order-placement flow across microservices without a distributed transaction.'),
        a: t(
          'Orders تكتب order PENDING + outbox event في transaction واحدة. Inventory تسمع وتحجز (أو ترفض). Billing تخصم بـ idempotency key. النجاح → Orders تعمل CONFIRMED. أي فشل → compensations (release stock، refund) والأوردر CANCELLED. كل consumer idempotent، والـ saga state محفوظ عشان تقدر تكمل بعد crash، وفيه timeout يلغي الأوردرات العالقة.',
          'Orders writes a PENDING order plus an outbox event in one transaction. Inventory listens and reserves (or rejects). Billing charges with an idempotency key. Success → Orders marks CONFIRMED. Any failure → compensations (release stock, refund) and the order becomes CANCELLED. Every consumer is idempotent, saga state is persisted so it resumes after a crash, and a timeout cancels stuck orders.',
        ),
        level: 'advanced',
        kind: 'system-design',
      },
      {
        q: t('إيه المسؤوليات اللي ماينفعش تحطها في الـ API gateway؟', 'What responsibilities should never live in the API gateway?'),
        a: t('الـ business rules (حساب الخصومات، صلاحيات على مستوى الـ resource)، والوصول المباشر لـ DBs الـ services. الـ gateway cross-cutting بس: auth، rate limit، routing، aggregation بسيط.', 'Business rules (discount calculation, resource-level authorisation) and direct access to service databases. The gateway is cross-cutting only: auth, rate limiting, routing, simple aggregation.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-microservices-transports', 'nestjs-project-microservices-shop', 'distributed', 'backend-arch'],
    realWorld: [
      t('Netflix و Amazon بيستخدموا gateway لكل نوع client (BFF) فوق مئات الـ services.', 'Netflix and Amazon run a gateway per client type (BFF) in front of hundreds of services.'),
      t('شركات التوصيل بتستخدم sagas لربط الأوردر بالمطعم والمندوب والدفع.', 'Delivery companies use sagas to coordinate order, restaurant, courier and payment.'),
    ],
  },
];

export default lessons;
