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
];

export default lessons;
