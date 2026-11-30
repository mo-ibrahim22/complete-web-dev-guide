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
];

export default lessons;
