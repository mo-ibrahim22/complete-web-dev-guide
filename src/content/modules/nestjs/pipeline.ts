import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Request Pipeline', 'Request Pipeline');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────── 1
  {
    id: 'nestjs-request-pipeline',
    title: t('الـ Request Pipeline كامل: مين بيتنفذ إمتى ومتى تستخدم إيه', 'The Full Request Pipeline: What Runs When and When to Use Each'),
    summary: t(
      'خريطة كاملة لرحلة الـ request في Nest: Middleware ← Guards ← Interceptors (قبل) ← Pipes ← Handler ← Interceptors (بعد) ← Exception Filters، مع ترتيب الـ global/controller/route وجدول مقارنة بيقولك تستخدم أنهي واحد لإيه.',
      'A complete map of a request\'s journey in Nest: Middleware → Guards → Interceptors (before) → Pipes → Handler → Interceptors (after) → Exception Filters, with global/controller/route ordering and a comparison table telling you which to use for what.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: G,
    prerequisites: ['nestjs-internals-lifecycle', 'nestjs-controllers-routing'],
    objectives: [
      t('ترسم ترتيب تنفيذ كل مكونات الـ pipeline من الذاكرة', 'Draw the execution order of every pipeline component from memory'),
      t('تعرف كل مكون يقدر يشوف إيه (ExecutionContext، الـ handler، الـ response)', 'Know what each component can see (ExecutionContext, the handler, the response)'),
      t('تختار المكون الصح لكل cross-cutting concern', 'Pick the right component for each cross-cutting concern'),
      t('تفهم ترتيب الـ binding: global ثم controller ثم route', 'Understand binding order: global, then controller, then route'),
    ],
    sections: [
      sec('why', t('ليه فيه 5 أنواع مختلفة؟', 'Why are there five different kinds?'), [
        p(
          'في Express كل حاجة middleware: الـ auth والـ logging والـ validation وحتى الـ error handling. ده بسيط بس بيخلي كل middleware يعرف تفاصيل مش بتاعته ومفيش ترتيب واضح. Nest قسم الـ cross-cutting concerns لـ 5 أدوار، كل دور ليه مكان ثابت في الطابور وصلاحيات محددة. زي المطار: الأمن على الباب (middleware)، التفتيش على البوردينج (guard)، الموظف اللي بيوزن الشنطة ويحطلها tag (pipe)، والمضيفة اللي بتستقبلك وتودعك (interceptor)، والـ customer service لو حصلت مشكلة (filter).',
          'In Express everything is middleware: auth, logging, validation, even error handling. Simple, but each middleware ends up knowing details it should not, and ordering is implicit. Nest splits cross-cutting concerns into five roles, each with a fixed place in the queue and specific powers. Think of an airport: security at the entrance (middleware), the boarding check (guard), the agent who weighs and tags your bag (pipe), the crew member who greets you and sees you off (interceptor), and customer service when something goes wrong (filter).',
        ),
      ]),
      sec('order', t('ترتيب التنفيذ', 'Execution order'), [
        diagram(t(`
          flowchart TD
            R["Request"] --> M["1. Middleware: global ثم module"]
            M --> GU["2. Guards: global ثم controller ثم route"]
            GU -- "false أو exception" --> F
            GU --> IB["3. Interceptors قبل next.handle"]
            IB --> P["4. Pipes: global ثم controller ثم route ثم param"]
            P --> H["5. Route handler"]
            H --> IA["6. Interceptors بعد: بترتيب عكسي"]
            IA --> RES["Response"]
            M -. "exception" .-> F["Exception Filters: route ثم controller ثم global"]
            P -. "exception" .-> F
            H -. "exception" .-> F
            IA -. "exception" .-> F
            F --> RES
        `, `
          flowchart TD
            R["Request"] --> M["1. Middleware: global then module"]
            M --> GU["2. Guards: global then controller then route"]
            GU -- "false or exception" --> F
            GU --> IB["3. Interceptors before next.handle"]
            IB --> P["4. Pipes: global then controller then route then param"]
            P --> H["5. Route handler"]
            H --> IA["6. Interceptors after: reverse order"]
            IA --> RES["Response"]
            M -. "exception" .-> F["Exception Filters: route then controller then global"]
            P -. "exception" .-> F
            H -. "exception" .-> F
            IA -. "exception" .-> F
            F --> RES
        `), t('الترتيب الثابت للـ pipeline في Nest', 'Nest\'s fixed pipeline order')),
        p(
          'خلي بالك من حاجتين: (1) الـ **interceptors** بتلف حوالين الـ pipes والـ handler — الجزء "قبل" بيتنفذ بالترتيب global → controller → route، والجزء "بعد" بالعكس (زي البصلة). (2) الـ **filters** هي الوحيدة اللي ترتيبها من الأقرب للأبعد: route الأول، ولو ما مسكتش الـ exception بيروح للـ controller ثم global.',
          'Note two things: (1) **interceptors** wrap the pipes and the handler — the "before" part runs global → controller → route, and the "after" part in reverse (like an onion). (2) **filters** are the only ones resolved nearest-first: route first, and if it does not catch the exception it bubbles to controller and then global.',
        ),
        code('typescript', `
          @Controller('orders')
          @UseGuards(JwtAuthGuard)                   // controller-scoped guard
          @UseInterceptors(LoggingInterceptor)       // controller-scoped interceptor
          export class OrdersController {
            @Post()
            @UseGuards(RolesGuard)                   // route-scoped guard (runs after JwtAuthGuard)
            @UseInterceptors(TimeoutInterceptor)
            @UsePipes(new ValidationPipe({ whitelist: true }))
            @UseFilters(PaymentExceptionFilter)
            create(@Body() dto: CreateOrderDto, @Param('shop', ParseIntPipe) shop: number) {
              return this.orders.create(dto);
            }
          }
        `, {
          notes: [
            [2, 'الـ guards: global أولًا، بعدين `JwtAuthGuard`، بعدين `RolesGuard`.', 'Guards: global first, then `JwtAuthGuard`, then `RolesGuard`.'],
            [8, 'الـ pipes على مستوى الـ method بتتنفذ على كل param، وبعدها الـ param-level pipes زي `ParseIntPipe`.', 'Method-level pipes run on each param, then param-level pipes such as `ParseIntPipe`.'],
            [9, 'الـ filter ده بيمسك الأول؛ لو مش مسؤول عن نوع الـ exception بيروح للـ global.', 'This filter catches first; if it does not handle the exception type it bubbles to global.'],
          ],
          output: `
            → LoggerMiddleware
            → GlobalGuard → JwtAuthGuard → RolesGuard
            → GlobalInterceptor(before) → LoggingInterceptor(before) → TimeoutInterceptor(before)
            → ValidationPipe(global) → ValidationPipe(route) → ParseIntPipe
            → handler
            ← TimeoutInterceptor(after) ← LoggingInterceptor(after) ← GlobalInterceptor(after)
          `,
        }),
      ]),
      sec('compare', t('جدول المقارنة: إمتى بيتنفذ وإمتى تستخدمه', 'Comparison table: when it executes and when to use it'), [
        table(
          [t('المكون', 'Component'), t('بيتنفذ إمتى', 'Executes when'), t('بيشوف إيه', 'Has access to'), t('بيرجع / بيعمل', 'Returns / does'), t('استخدمه لـ', 'Use it for'), t('ما تستخدمهوش لـ', 'Do not use for')],
          [
            'Middleware',
            t('أول حاجة، قبل ما Nest يحدد الـ handler', 'First, before Nest resolves the handler'),
            t('`req`، `res`، `next` بس', '`req`, `res`, `next` only'),
            t('ينادي `next()` أو ينهي الـ response', 'Calls `next()` or ends the response'),
            t('request id، CORS، helmet، body parsing، raw logging', 'Request id, CORS, helmet, body parsing, raw logging'),
            t('الـ authorization (مايعرفش الـ handler أو الـ metadata)', 'Authorization (it does not know the handler or metadata)'),
          ],
          [
            'Guard',
            t('بعد كل الـ middleware، قبل الـ interceptors', 'After all middleware, before interceptors'),
            t('`ExecutionContext` + الـ metadata عن طريق `Reflector`', '`ExecutionContext` + metadata via `Reflector`'),
            t('`boolean` (أو Promise/Observable) — `false` = 403', '`boolean` (or Promise/Observable) — `false` = 403'),
            t('authentication، roles، permissions، feature flags، ownership', 'Authentication, roles, permissions, feature flags, ownership'),
            t('تعديل الـ request body أو الـ response', 'Modifying the body or the response'),
          ],
          [
            'Interceptor',
            t('قبل وبعد الـ handler (بيلفه)', 'Before and after the handler (wraps it)'),
            t('`ExecutionContext` + `CallHandler` (RxJS stream)', '`ExecutionContext` + `CallHandler` (RxJS stream)'),
            t('Observable — يقدر يغير أو يستبدل الـ result', 'An Observable — may map or replace the result'),
            t('logging بالـ timing، response envelope، caching، timeouts، serialization', 'Timed logging, response envelopes, caching, timeouts, serialization'),
            t('الـ authorization (بيتنفذ بعد الـ guards)', 'Authorization (it runs after guards)'),
          ],
          [
            'Pipe',
            t('بعد الـ interceptors، على كل argument', 'After interceptors, per argument'),
            t('القيمة + `ArgumentMetadata` (type، metatype، data)', 'The value + `ArgumentMetadata` (type, metatype, data)'),
            t('القيمة بعد التحويل أو exception', 'The transformed value or an exception'),
            t('validation، تحويل الأنواع، default values، تحميل entity بالـ id', 'Validation, type conversion, defaults, loading an entity by id'),
            t('أي حاجة محتاجة الـ request كله أو الـ response', 'Anything needing the whole request or the response'),
          ],
          [
            'Exception Filter',
            t('لما exception تترمي في أي مرحلة', 'Whenever an exception is thrown at any stage'),
            t('الـ exception + `ArgumentsHost`', 'The exception + `ArgumentsHost`'),
            t('بيكتب الـ response بنفسه', 'Writes the response itself'),
            t('توحيد شكل الأخطاء، تحويل Prisma/TypeORM errors، reporting لـ Sentry', 'Unified error shape, mapping Prisma/TypeORM errors, reporting to Sentry'),
            t('الـ business logic أو الـ happy path', 'Business logic or the happy path'),
          ],
        ),
        tip(
          'سؤال سريع يحدد الأداة: "محتاج أعرف أنهي handler/metadata؟" → مش middleware. "بقرر يدخل ولا لأ؟" → guard. "محتاج الـ response أو الوقت؟" → interceptor. "بشتغل على argument واحد؟" → pipe. "بتعامل مع error؟" → filter.',
          'A quick question picks the tool: "Do I need the handler/metadata?" → not middleware. "Am I deciding allow/deny?" → guard. "Do I need the response or timing?" → interceptor. "Am I working on a single argument?" → pipe. "Am I handling an error?" → filter.',
        ),
      ]),
      sec('binding', t('طرق الـ binding: global و controller و route', 'Binding scopes: global, controller, route'), [
        p(
          'كل مكون (غير الـ middleware) ليه 3 مستويات. للـ global فيه طريقتين؛ الأحسن هي الـ `APP_*` tokens لأنها بتخلي الـ enhancer جوه الـ DI container ويقدر يحقن services (زي `Reflector` أو `ConfigService`).',
          'Every component (except middleware) has three levels. For global there are two ways; the better one is the `APP_*` tokens, which put the enhancer inside the DI container so it can inject services (like `Reflector` or `ConfigService`).',
        ),
        code('typescript', `
          import { APP_GUARD, APP_INTERCEPTOR, APP_PIPE, APP_FILTER } from '@nestjs/core';

          @Module({
            providers: [
              { provide: APP_GUARD, useClass: JwtAuthGuard },        // 1st global guard
              { provide: APP_GUARD, useClass: RolesGuard },          // 2nd global guard
              { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
              { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, transform: true }) },
              { provide: APP_FILTER, useClass: AllExceptionsFilter },
            ],
          })
          export class AppModule implements NestModule {
            configure(consumer: MiddlewareConsumer) {
              consumer.apply(RequestIdMiddleware).forRoutes('*path');
            }
          }
        `, {
          notes: [
            [5, 'تقدر تسجل أكتر من `APP_GUARD`؛ بيتنفذوا بترتيب التسجيل.', 'You can register several `APP_GUARD`s; they run in registration order.'],
            [14, 'الـ middleware مالوش `APP_*` token — بيتسجل في `configure()` أو بـ `app.use()`.', 'Middleware has no `APP_*` token — it is registered in `configure()` or via `app.use()`.'],
          ],
        }),
        table(
          [t('الطريقة', 'Method'), t('في الـ DI؟', 'In DI?'), t('في الـ e2e tests؟', 'In e2e tests?'), t('ملاحظة', 'Note')],
          ['{ provide: APP_GUARD, useClass }', t('أيوه', 'Yes'), t('أيوه', 'Yes'), t('المفضل', 'Preferred')],
          ['app.useGlobalGuards(new X())', t('لأ', 'No'), t('لأ إلا لو كررته', 'Only if you repeat it'), t('مفيد للـ hybrid apps', 'Useful for hybrid apps')],
          ['@UseGuards(X) (class)', t('أيوه', 'Yes'), t('أيوه', 'Yes'), t('مرر الـ class مش instance عشان الـ DI', 'Pass the class, not an instance, to get DI')],
        ),
        mistake(
          '`@UseGuards(new RolesGuard())` — إنت عملت instance بنفسك فالـ `Reflector` مش هيتحقن وهتلاقي `Cannot read properties of undefined (reading \'get\')`. مرر الـ class: `@UseGuards(RolesGuard)`.',
          '`@UseGuards(new RolesGuard())` — you created the instance yourself, so `Reflector` is not injected and you get `Cannot read properties of undefined (reading \'get\')`. Pass the class: `@UseGuards(RolesGuard)`.',
        ),
      ]),
      sec('context', t('الـ ExecutionContext: القاسم المشترك', 'ExecutionContext: the common denominator'), [
        p(
          'الـ guards والـ interceptors بياخدوا `ExecutionContext`، اللي بيورث من `ArgumentsHost` (اللي الـ filters بتاخده). `ArgumentsHost` بيديك الـ arguments الخام بتاعة الـ transport الحالي، و `ExecutionContext` بيزود `getClass()` و `getHandler()` — ودول اللي بيخلوك تقرا الـ metadata (زي `@Roles`). نفس الـ guard يقدر يشتغل على HTTP و WebSockets و microservices لأن الـ context مجرد.',
          'Guards and interceptors receive an `ExecutionContext`, which extends `ArgumentsHost` (what filters receive). `ArgumentsHost` gives the raw arguments of the current transport, and `ExecutionContext` adds `getClass()` and `getHandler()` — which let you read metadata (like `@Roles`). The same guard can work over HTTP, WebSockets, and microservices because the context is abstract.',
        ),
        code('typescript', `
          canActivate(ctx: ExecutionContext) {
            switch (ctx.getType<'http' | 'ws' | 'rpc'>()) {
              case 'http': {
                const req = ctx.switchToHttp().getRequest<Request>();
                return Boolean(req.user);
              }
              case 'ws': {
                const client = ctx.switchToWs().getClient<Socket>();
                return Boolean(client.data.user);
              }
              case 'rpc': {
                const data = ctx.switchToRpc().getData();
                return Boolean(data.serviceToken);
              }
            }
          }
        `),
        info(
          'الـ `Reflector.getAllAndOverride(key, [ctx.getHandler(), ctx.getClass()])` بيقرا الـ metadata من الـ method الأول، ولو مش موجودة من الـ class. ده اللي بيخلي `@Public()` على method تغلب `@Roles` على الـ controller.',
          '`Reflector.getAllAndOverride(key, [ctx.getHandler(), ctx.getClass()])` reads metadata from the method first, falling back to the class. That is what lets `@Public()` on a method override `@Roles` on the controller.',
        ),
      ]),
      sec('scenario', t('سيناريو حقيقي: endpoint واحد بكل المراحل', 'Real scenario: one endpoint through every stage'), [
        ol(
          ['`RequestIdMiddleware` بيحط `x-request-id` على الـ request والـ response.', '`RequestIdMiddleware` sets `x-request-id` on request and response.'],
          ['`JwtAuthGuard` بيتأكد من الـ token ويحط `req.user`؛ لو مافيش token → 401.', '`JwtAuthGuard` verifies the token and sets `req.user`; no token → 401.'],
          ['`RolesGuard` بيقرا `@Roles(\'admin\')` ويقارن بـ `req.user.roles`؛ لو مش مسموح → 403.', '`RolesGuard` reads `@Roles(\'admin\')` and compares with `req.user.roles`; not allowed → 403.'],
          ['`LoggingInterceptor` بيبدأ timer.', '`LoggingInterceptor` starts a timer.'],
          ['`ValidationPipe` بيحول الـ body لـ DTO؛ لو غلط → 400.', '`ValidationPipe` converts the body to a DTO; invalid → 400.'],
          ['الـ handler بيرجع الـ order.', 'The handler returns the order.'],
          ['`TransformInterceptor` بيلفه في `{ data }` و `LoggingInterceptor` بيسجل الوقت.', '`TransformInterceptor` wraps it in `{ data }` and `LoggingInterceptor` logs the duration.'],
          ['لو أي خطوة رمت exception، `AllExceptionsFilter` بيرجع `{ statusCode, code, message, requestId }`.', 'If any step throws, `AllExceptionsFilter` returns `{ statusCode, code, message, requestId }`.'],
        ),
        warn(
          'الـ exceptions اللي بتترمي في الـ middleware بتتمسك بالـ global filters بس لو الـ middleware مسجل عن طريق Nest (`consumer.apply`). الـ middleware اللي بـ `app.use()` لـ library خارجية ممكن يرد بنفسه قبل Nest.',
          'Exceptions thrown in middleware are caught by global filters only when the middleware is registered through Nest (`consumer.apply`). Third-party middleware added via `app.use()` may respond on its own before Nest.',
        ),
        best(
          'حط كل الـ cross-cutting concerns في الـ global level عن طريق `APP_*`، وخلي الـ route-level للاستثناءات بس (`@Public()`، `@Roles()`). كده الـ controllers بتفضل نضيفة وأي endpoint جديد بيبقى محمي by default.',
          'Put all cross-cutting concerns at the global level via `APP_*`, and keep route level for exceptions only (`@Public()`, `@Roles()`). Controllers stay clean and every new endpoint is protected by default.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي ترتيب صح؟', 'Which order is correct?'),
        options: [
          'Guards → Middleware → Pipes → Interceptors',
          'Middleware → Guards → Interceptors → Pipes → Handler',
          'Middleware → Pipes → Guards → Handler',
          'Interceptors → Guards → Pipes → Handler',
        ],
        answer: 1,
        explanation: t('الـ interceptors بتبدأ قبل الـ pipes لأنها بتلف الـ pipes والـ handler.', 'Interceptors start before pipes because they wrap pipes and the handler.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه الـ authorization مش مكانها الـ middleware؟', 'Why does authorization not belong in middleware?'),
        options: [t('الـ middleware أبطأ', 'Middleware is slower'), t('الـ middleware مايعرفش الـ handler فمايقدرش يقرا `@Roles`', 'Middleware does not know the handler, so it cannot read `@Roles`'), t('الـ middleware مش async', 'Middleware is not async'), t('مسموح عادي', 'It is fine')],
        answer: 1,
        explanation: t('الـ guards بس اللي عندها `ExecutionContext.getHandler()`.', 'Only guards have `ExecutionContext.getHandler()`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('فيه filter على الـ route وواحد global. مين بيمسك الأول؟', 'There is a route filter and a global filter. Which catches first?'),
        options: [t('الـ global', 'Global'), t('الـ route', 'Route'), t('الاتنين مع بعض', 'Both together'), t('حسب ترتيب التسجيل', 'Registration order')],
        answer: 1,
        explanation: t('الـ filters بتتحل من الأقرب للأبعد.', 'Filters resolve nearest-first.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`LoggingInterceptor` global و `CacheInterceptor` على الـ route. أنهي جزء "بعد" بيتنفذ الأول؟', '`LoggingInterceptor` is global and `CacheInterceptor` is on the route. Whose "after" part runs first?'),
        options: ['LoggingInterceptor', 'CacheInterceptor', t('في نفس الوقت', 'Simultaneously'), t('عشوائي', 'Random')],
        answer: 1,
        explanation: t('الجزء "بعد" بيتنفذ بالعكس — الأقرب للـ handler يخلص الأول.', 'The "after" parts run in reverse — the one nearest the handler finishes first.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('رتّب الـ pipeline', 'Order the pipeline'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل middleware و guard و interceptor و pipe و filter كل واحد بيعمل `console.log` باسمه', 'Create a middleware, guard, interceptor, pipe, and filter that each `console.log` their name'),
          t('سجلهم global وعلى endpoint واحد، وخلي الـ handler يرمي error لو `?fail=1`', 'Register them globally and on one endpoint, and make the handler throw if `?fail=1`'),
          t('اكتب الـ output المتوقع للحالتين', 'Write the expected output for both cases'),
        ],
        solution: {
          lang: 'typescript',
          code: `@Injectable() class LogMw implements NestMiddleware { use(_q: any, _s: any, next: () => void) { console.log('middleware'); next(); } }
@Injectable() class LogGuard implements CanActivate { canActivate() { console.log('guard'); return true; } }
@Injectable() class LogInt implements NestInterceptor {
  intercept(_c: ExecutionContext, next: CallHandler) {
    console.log('interceptor before');
    return next.handle().pipe(tap(() => console.log('interceptor after')));
  }
}
@Injectable() class LogPipe implements PipeTransform { transform(v: unknown) { console.log('pipe'); return v; } }
@Catch() class LogFilter implements ExceptionFilter {
  catch(e: unknown, host: ArgumentsHost) {
    console.log('filter');
    host.switchToHttp().getResponse().status(500).json({ message: 'failed' });
  }
}

@Controller('demo')
class DemoController {
  @Get()
  run(@Query('fail', LogPipe) fail?: string) {
    console.log('handler');
    if (fail) throw new Error('boom');
    return 'ok';
  }
}
// GET /demo      → middleware, guard, interceptor before, pipe, handler, interceptor after
// GET /demo?fail=1 → middleware, guard, interceptor before, pipe, handler, filter`,
        },
        explanation: t('لما الـ handler يرمي، الـ `tap` مابيتنفذش لأن الـ stream طلع error، والـ filter هو اللي بيرد.', 'When the handler throws, `tap` never fires because the stream errors, and the filter writes the response.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ request lifecycle في Nest وإمتى تستخدم كل enhancer.', 'Explain the Nest request lifecycle and when to use each enhancer.'),
        a: t('Middleware (raw req/res، مايعرفش الـ handler) ← Guards (قرار allow/deny بالـ metadata) ← Interceptors قبل ← Pipes (تحويل/validation لكل argument) ← Handler ← Interceptors بعد (تعديل الـ response، timing) ← Filters لو حصل exception في أي مكان. اختار حسب المعلومة اللي محتاجها: الـ handler metadata → guard، الـ response → interceptor، argument واحد → pipe.', 'Middleware (raw req/res, unaware of the handler) → Guards (allow/deny using metadata) → Interceptors before → Pipes (per-argument transform/validation) → Handler → Interceptors after (reshape response, timing) → Filters when an exception occurs anywhere. Choose by the information you need: handler metadata → guard, the response → interceptor, a single argument → pipe.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('ليه `APP_GUARD` أحسن من `app.useGlobalGuards()`؟', 'Why is `APP_GUARD` better than `app.useGlobalGuards()`?'),
        a: t('`APP_GUARD` بيخلي الـ guard provider جوه الـ container فيقدر يحقن dependencies، وبيتطبق تلقائي في أي `TestingModule` بيستورد الـ AppModule. `useGlobalGuards` بياخد instance انت عامله يدوي بره الـ DI ولازم تكرره في الـ e2e setup.', '`APP_GUARD` makes the guard a provider inside the container so it can inject dependencies, and it applies automatically in any `TestingModule` importing AppModule. `useGlobalGuards` takes a manually created instance outside DI that you must repeat in e2e setup.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-middleware', 'nestjs-guards', 'nestjs-interceptors', 'nestjs-pipes-exception-filters', 'nestjs-internals-lifecycle'],
    realWorld: [
      t('أي SaaS API: guard global للـ JWT، و interceptor للـ response envelope، و filter موحد للأخطاء بيرجع `requestId` للـ support.', 'Any SaaS API: a global JWT guard, an interceptor for the response envelope, and a unified error filter returning `requestId` for support.'),
      t('Debugging "ليه الـ endpoint بيرجع 403 قبل الـ validation؟" — لأن الـ guards قبل الـ pipes.', 'Debugging "why does the endpoint return 403 before validation?" — because guards run before pipes.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────── 2
  {
    id: 'nestjs-middleware',
    title: t('الـ Middleware في Nest: class و functional و global', 'Middleware in Nest: Class, Functional, and Global'),
    summary: t(
      'الـ middleware في Nest هو Express middleware بنفس الـ signature، بس تقدر تعمله class بالـ DI وتطبقه على routes معينة بـ `MiddlewareConsumer`. هنعمل request-id و logging و tenant resolution ونعرف حدوده.',
      'Nest middleware is Express middleware with the same signature, but it can be a DI-enabled class applied to specific routes through `MiddlewareConsumer`. We build request-id, logging, and tenant resolution and learn its limits.',
    ),
    difficulty: 'intermediate',
    minutes: 15,
    group: G,
    prerequisites: ['nestjs-request-pipeline'],
    objectives: [
      t('تكتب class middleware و functional middleware', 'Write class middleware and functional middleware'),
      t('تطبق middleware على routes و methods معينة وتستثني routes', 'Apply middleware to specific routes and methods, and exclude routes'),
      t('تفرق بين `consumer.apply` و `app.use`', 'Distinguish `consumer.apply` from `app.use`'),
      t('تعرف إمتى الـ middleware هو الأداة الغلط', 'Know when middleware is the wrong tool'),
    ],
    sections: [
      sec('what', t('الـ middleware بيعمل إيه؟', 'What does middleware do?'), [
        p(
          'الـ middleware function بتاخد `(req, res, next)` وبتتنادى **قبل** ما الـ router يختار الـ handler. تقدر تقرا وتعدل `req` و `res`، تنهي الـ request (`res.status(429).end()`)، أو تنادي `next()` عشان تكمل. لو نسيت `next()` والـ response ماخلصش، الـ request هيفضل معلق لحد الـ timeout.',
          'A middleware function receives `(req, res, next)` and runs **before** the router picks the handler. It can read and mutate `req` and `res`, end the request (`res.status(429).end()`), or call `next()` to continue. Forget `next()` without ending the response and the request hangs until timeout.',
        ),
        p(
          'الفرق عن Express: في Nest الـ middleware ممكن يبقى class عليه `@Injectable()` فبيتحقن فيه services (زي `ConfigService` أو `TenantsService`)، وبيتسجل من جوه الـ module اللي بيستخدمه — مش في ملف واحد كبير.',
          'The difference from Express: in Nest middleware can be an `@Injectable()` class, so services (such as `ConfigService` or `TenantsService`) can be injected, and it is registered from within the module that uses it — not in one giant file.',
        ),
      ]),
      sec('class', t('Class middleware', 'Class middleware'), [
        code('typescript', `
          // src/common/middleware/request-id.middleware.ts
          import { Injectable, NestMiddleware } from '@nestjs/common';
          import { randomUUID } from 'node:crypto';
          import type { Request, Response, NextFunction } from 'express';

          @Injectable()
          export class RequestIdMiddleware implements NestMiddleware {
            use(req: Request, res: Response, next: NextFunction) {
              const incoming = req.header('x-request-id');
              const id = incoming && incoming.length <= 64 ? incoming : randomUUID();
              req.headers['x-request-id'] = id;
              res.setHeader('x-request-id', id);
              next();
            }
          }
        `, {
          notes: [
            [10, 'بنقبل الـ id من الـ load balancer لو موجود، بس بحد أقصى للطول عشان مايتحقنش في الـ logs.', 'Accept an upstream id from the load balancer, capped in length so it cannot pollute logs.'],
            [13, 'لازم `next()` — غير كده الـ request هيقف هنا.', '`next()` is required — otherwise the request stops here.'],
          ],
        }),
        code('typescript', `
          @Injectable()
          export class TenantMiddleware implements NestMiddleware {
            constructor(private readonly tenants: TenantsService) {}

            async use(req: Request & { tenant?: Tenant }, res: Response, next: NextFunction) {
              const host = req.hostname;              // acme.shop.io
              const slug = host.split('.')[0];
              const tenant = await this.tenants.findBySlug(slug);
              if (!tenant) throw new NotFoundException('Unknown tenant');
              req.tenant = tenant;
              next();
            }
          }
        `, {
          notes: [
            [3, 'الـ DI شغال عادي لأن الـ class ده provider في الـ module.', 'DI works normally because the class is a provider in the module.'],
            [9, 'الـ exception هنا بتتمسك بالـ global exception filter وبترجع 404 منسقة.', 'This exception is caught by the global exception filter and returns a formatted 404.'],
          ],
        }),
      ]),
      sec('apply', t('التطبيق بـ MiddlewareConsumer', 'Applying with MiddlewareConsumer'), [
        p(
          'الـ module بيعمل implement لـ `NestModule` ويكتب `configure()`. الـ `forRoutes` بياخد strings أو controllers أو objects فيها `path` و `method`. الـ `exclude` بيستثني routes.',
          'The module implements `NestModule` and writes `configure()`. `forRoutes` accepts strings, controllers, or objects with `path` and `method`. `exclude` removes routes.',
        ),
        code('typescript', `
          @Module({
            imports: [TenantsModule],
            controllers: [ProductsController, OrdersController],
          })
          export class ShopModule implements NestModule {
            configure(consumer: MiddlewareConsumer) {
              consumer
                .apply(RequestIdMiddleware, TenantMiddleware)
                .exclude(
                  { path: 'health', method: RequestMethod.GET },
                  'webhooks/*path',
                )
                .forRoutes(ProductsController, { path: 'orders', method: RequestMethod.POST });

              consumer.apply(rawBodyLogger).forRoutes({ path: 'webhooks/*path', method: RequestMethod.ALL });
            }
          }
        `, {
          notes: [
            [8, 'أكتر من middleware في `apply` بيتنفذوا بالترتيب.', 'Multiple middleware in `apply` run in order.'],
            [11, 'Nest 11 مع Express 5: الـ wildcards لازم يبقى ليها اسم (`*path`).', 'Nest 11 with Express 5: wildcards must be named (`*path`).'],
            [13, 'لما تمرر controller، الـ middleware بيتطبق على كل routes الـ controller ده.', 'Passing a controller applies the middleware to all of its routes.'],
          ],
        }),
        version(
          'Nest 11: الـ path `*` لوحده بقى `*path` (أو `{*path}` عشان يطابق الـ root كمان). Nest بيحاول يحول الـ patterns القديمة ويطلع warning، بس اكتبها بالصيغة الجديدة.',
          'Nest 11: a bare `*` path became `*path` (or `{*path}` to also match the root). Nest tries to convert old patterns with a warning, but write the new syntax.',
        ),
      ]),
      sec('functional', t('Functional middleware و global middleware', 'Functional and global middleware'), [
        p(
          'لو الـ middleware مالوش dependencies، اكتبه function عادية — أبسط وأسرع شوية. أي Express middleware موجود (helmet، compression، cookie-parser) هو functional middleware.',
          'If the middleware has no dependencies, write a plain function — simpler and slightly faster. Any existing Express middleware (helmet, compression, cookie-parser) is functional middleware.',
        ),
        code('typescript', `
          export function rawBodyLogger(req: Request, _res: Response, next: NextFunction) {
            console.log('[webhook]', req.method, req.originalUrl);
            next();
          }

          // main.ts — global middleware قبل أي حاجة
          import helmet from 'helmet';
          import cookieParser from 'cookie-parser';

          const app = await NestFactory.create(AppModule);
          app.use(helmet());
          app.use(cookieParser());
          app.enableCors({ origin: ['https://app.example.com'], credentials: true });
        `),
        table(
          ['', 'app.use()', 'consumer.apply().forRoutes(\'*path\')'],
          [t('الـ DI', 'DI'), t('لأ', 'No'), t('أيوه (لو class)', 'Yes (if a class)')],
          [t('مكانه', 'Location'), 'main.ts', t('جوه الـ module', 'Inside the module')],
          [t('الـ exceptions', 'Exceptions'), t('ممكن ماتعديش على الـ Nest filters', 'May bypass Nest filters'), t('بتتمسك بالـ filters', 'Caught by filters')],
          [t('في الـ e2e', 'In e2e'), t('لازم تكررها', 'Must be repeated'), t('تلقائي', 'Automatic')],
          [t('استخدامه', 'Use for'), t('helmet، compression، cors', 'helmet, compression, cors'), t('أي حاجة محتاجة services', 'Anything needing services')],
        ),
      ]),
      sec('limits', t('حدود الـ middleware وأخطاء شائعة', 'Middleware limits and common mistakes'), [
        mistake(
          'عمل الـ authorization في middleware: `if (req.user.role !== \'admin\')`. الـ middleware مايعرفش الـ route محتاج أنهي role، فهتلاقي نفسك بتعمل `if (req.path.startsWith(\'/admin\'))` — هش جدًا. استخدم guard مع `@Roles()`.',
          'Doing authorization in middleware: `if (req.user.role !== \'admin\')`. Middleware does not know what role the route needs, so you end up writing `if (req.path.startsWith(\'/admin\'))` — very brittle. Use a guard with `@Roles()`.',
        ),
        mistake(
          'تحاول تعدل الـ response body في middleware بـ monkey-patching لـ `res.json`. ده شغل الـ interceptor — بيشوف القيمة اللي الـ handler رجعها قبل الـ serialization.',
          'Trying to change the response body in middleware by monkey-patching `res.json`. That is an interceptor\'s job — it sees the handler\'s return value before serialization.',
        ),
        warn(
          'مع Fastify adapter الـ `req` و `res` مش Express objects، والـ middleware بيستقبل الـ raw Node `IncomingMessage`/`ServerResponse`. لو كاتب middleware بيعتمد على `res.locals` أو `req.originalUrl` مش هيشتغل نفس الشكل.',
          'With the Fastify adapter, `req` and `res` are not Express objects, and middleware receives the raw Node `IncomingMessage`/`ServerResponse`. Middleware relying on `res.locals` or `req.originalUrl` will not behave the same.',
        ),
        best(
          'استخدم الـ middleware لحاجات مستوى الـ HTTP اللي مش بتهتم بالـ handler: security headers، request id، body size، CORS، raw body للـ webhooks، و `AsyncLocalStorage` context (زي `nestjs-cls`). كل الباقي له مكان أحسن في الـ pipeline.',
          'Use middleware for HTTP-level concerns indifferent to the handler: security headers, request id, body size, CORS, raw body for webhooks, and `AsyncLocalStorage` context (such as `nestjs-cls`). Everything else has a better place in the pipeline.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي يحصل لو الـ middleware مانادى `next()` ولا أنهى الـ response؟', 'What happens if middleware neither calls `next()` nor ends the response?'),
        options: [t('Nest بينادي next تلقائي', 'Nest calls next automatically'), t('الـ request بيفضل معلق لحد الـ timeout', 'The request hangs until timeout'), t('500', '500'), t('404', '404')],
        answer: 1,
        explanation: t('مفيش حاجة بتكمل السلسلة.', 'Nothing continues the chain.'),
        difficulty: 'beginner',
      },
      {
        q: t('إزاي تخلي middleware يستخدم `ConfigService`؟', 'How can middleware use `ConfigService`?'),
        options: [t('تعمله class بـ `@Injectable()` وتطبقه بـ `consumer.apply`', 'Make it an `@Injectable()` class applied via `consumer.apply`'), t('`app.use(new X())`', '`app.use(new X())`'), t('مستحيل', 'Impossible'), t('`APP_MIDDLEWARE`', '`APP_MIDDLEWARE`')],
        answer: 0,
        explanation: t('مفيش `APP_MIDDLEWARE` token؛ الـ DI متاح عن طريق الـ consumer.', 'There is no `APP_MIDDLEWARE` token; DI is available through the consumer.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في Nest 11 إزاي تكتب route pattern لكل حاجة تحت `/admin`؟', 'In Nest 11, how do you match everything under `/admin`?'),
        options: ["'admin/*'", "'admin/*path'", "'admin/(.*)'", "'admin/**'"],
        answer: 1,
        explanation: t('Express 5 بيطلب named wildcard.', 'Express 5 requires a named wildcard.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Maintenance mode middleware', 'A maintenance-mode middleware'),
        difficulty: 'intermediate',
        requirements: [
          t('لو `MAINTENANCE=true` في الـ config رجع 503 بـ `Retry-After: 600`', 'If `MAINTENANCE=true` in config, return 503 with `Retry-After: 600`'),
          t('استثني `GET /health` وأي request فيه header `x-admin-bypass` صحيح', 'Exclude `GET /health` and any request carrying a valid `x-admin-bypass` header'),
        ],
        solution: {
          lang: 'typescript',
          code: `@Injectable()
export class MaintenanceMiddleware implements NestMiddleware {
  constructor(private readonly config: ConfigService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const on = this.config.get<string>('MAINTENANCE') === 'true';
    const bypass = req.header('x-admin-bypass') === this.config.get<string>('ADMIN_BYPASS_TOKEN');
    if (on && !bypass) {
      res.setHeader('Retry-After', '600');
      res.status(503).json({ message: 'Down for maintenance' });
      return;
    }
    next();
  }
}

export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(MaintenanceMiddleware)
      .exclude({ path: 'health', method: RequestMethod.GET })
      .forRoutes('*path');
  }
}`,
        },
        explanation: t('ده استخدام مثالي للـ middleware: قرار على مستوى الـ HTTP مالوش علاقة بالـ handler.', 'An ideal middleware use: an HTTP-level decision unrelated to the handler.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين middleware و guard في Nest؟', 'What is the difference between middleware and a guard in Nest?'),
        a: t('الـ middleware بيتنفذ قبل الـ routing resolution وبيشوف `req/res/next` بس، فمايعرفش الـ handler ولا الـ metadata. الـ guard بيتنفذ بعده وبياخد `ExecutionContext` فيقدر يقرا `@Roles` من الـ handler، وبيرجع boolean واضح (false = 403)، وبيشتغل على HTTP و WS و RPC.', 'Middleware runs before route resolution and sees only `req/res/next`, so it knows neither the handler nor its metadata. A guard runs after it with an `ExecutionContext`, can read `@Roles` from the handler, returns a clear boolean (false = 403), and works over HTTP, WS, and RPC.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إزاي تعمل request-scoped context (زي الـ request id) متاح في أي service من غير ما تمرره؟', 'How do you make request context (like the request id) available in any service without passing it around?'),
        a: t('`AsyncLocalStorage` من `node:async_hooks` — middleware بيعمل `als.run(store, next)`، وأي كود في نفس الـ async chain يقرا `als.getStore()`. `nestjs-cls` بيغلف ده. أحسن من `Scope.REQUEST` لأنه مش بيعيد بناء الـ provider graph لكل request.', '`AsyncLocalStorage` from `node:async_hooks` — a middleware calls `als.run(store, next)`, and any code in the same async chain reads `als.getStore()`. `nestjs-cls` wraps this. It beats `Scope.REQUEST` because it does not rebuild the provider graph per request.'),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-request-pipeline', 'nestjs-guards', 'nestjs-custom-providers-scopes', 'express'],
    realWorld: [
      t('Multi-tenant SaaS: middleware بيحدد الـ tenant من الـ subdomain قبل أي حاجة.', 'Multi-tenant SaaS: middleware resolves the tenant from the subdomain before anything else.'),
      t('Stripe webhooks: middleware بيحتفظ بالـ raw body عشان التحقق من الـ signature.', 'Stripe webhooks: middleware preserves the raw body for signature verification.'),
    ],
  },
];

export default lessons;
