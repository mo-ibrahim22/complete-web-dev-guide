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

  // ─────────────────────────────────────────────────────────────── 3
  {
    id: 'nestjs-guards',
    title: t('الـ Guards: CanActivate و ExecutionContext و Authorization', 'Guards: CanActivate, ExecutionContext, and Authorization'),
    summary: t(
      'الـ guard هو اللي بيقرر الـ request يعدي للـ handler ولا لأ. هنكتب auth guard و roles guard و `@Public()` decorator و ownership guard، ونفهم الفرق بين 401 و 403 وإزاي الـ `Reflector` بيقرا الـ metadata.',
      'A guard decides whether the request may reach the handler. We write an auth guard, a roles guard, a `@Public()` decorator, and an ownership guard, and learn 401 vs 403 and how the `Reflector` reads metadata.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: G,
    prerequisites: ['nestjs-request-pipeline', 'nestjs-decorators-metadata'],
    objectives: [
      t('تكتب guard بيعمل implement لـ `CanActivate`', 'Write a guard implementing `CanActivate`'),
      t('تفرق بين authentication guard و authorization guard', 'Distinguish authentication guards from authorization guards'),
      t('تستخدم `Reflector` و custom decorators للـ roles و public routes', 'Use `Reflector` and custom decorators for roles and public routes'),
      t('تختار بين `false` و رمي exception مخصوص', 'Choose between returning `false` and throwing a specific exception'),
    ],
    sections: [
      sec('what', t('الـ Guard يعني إيه؟', 'What is a guard?'), [
        p(
          'الـ guard هو class بيعمل implement لـ `CanActivate` وفيه method واحدة: `canActivate(context)` بترجع `boolean` أو `Promise<boolean>` أو `Observable<boolean>`. `true` = كمل، `false` = Nest بيرمي `ForbiddenException` (403). مسؤولية واحدة: **مين مسموحله يدخل**. زي البواب على باب العمارة: بيشوف الكارنيه ويقرر.',
          'A guard is a class implementing `CanActivate` with one method: `canActivate(context)` returning `boolean`, `Promise<boolean>`, or `Observable<boolean>`. `true` = proceed, `false` = Nest throws `ForbiddenException` (403). Single responsibility: **who is allowed in**. Like a building doorman checking your ID card.',
        ),
        table(
          ['', t('Authentication guard', 'Authentication guard'), t('Authorization guard', 'Authorization guard')],
          [t('السؤال', 'Question'), t('إنت مين؟', 'Who are you?'), t('مسموحلك تعمل كده؟', 'Are you allowed to do this?')],
          [t('بيعتمد على', 'Relies on'), t('token / session / API key', 'Token / session / API key'), t('`req.user` + metadata (`@Roles`)', '`req.user` + metadata (`@Roles`)')],
          [t('الفشل', 'Failure'), '401 Unauthorized', '403 Forbidden'],
          [t('مثال', 'Example'), 'JwtAuthGuard', 'RolesGuard, PoliciesGuard'],
        ),
      ]),
      sec('auth-guard', t('Authentication guard بسيط', 'A simple authentication guard'), [
        p(
          'قبل ما نستخدم Passport (في [[nestjs-auth-jwt-refresh]])، خلينا نكتب JWT guard يدوي عشان نشوف إن مفيش سحر:',
          'Before using Passport (in [[nestjs-auth-jwt-refresh]]), let us write a JWT guard by hand to see there is no magic:',
        ),
        code('typescript', `
          @Injectable()
          export class JwtAuthGuard implements CanActivate {
            constructor(
              private readonly jwt: JwtService,
              private readonly reflector: Reflector,
            ) {}

            async canActivate(ctx: ExecutionContext): Promise<boolean> {
              const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
                ctx.getHandler(),
                ctx.getClass(),
              ]);
              if (isPublic) return true;

              const req = ctx.switchToHttp().getRequest<Request>();
              const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
              if (scheme !== 'Bearer' || !token) throw new UnauthorizedException('Missing bearer token');

              try {
                req.user = await this.jwt.verifyAsync<JwtPayload>(token);
              } catch {
                throw new UnauthorizedException('Invalid or expired token');
              }
              return true;
            }
          }

          // public.decorator.ts
          export const IS_PUBLIC_KEY = 'isPublic';
          export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
        `, {
          notes: [
            [9, 'بيدور على `@Public()` على الـ method الأول ثم الـ class.', 'Looks for `@Public()` on the method first, then the class.'],
            [18, 'بنرمي 401 صريح بدل `return false` اللي كان هيبقى 403 — الـ client لازم يعرف إنه محتاج يعمل login.', 'We throw an explicit 401 instead of `return false`, which would be 403 — the client must know to log in.'],
            [21, '`verifyAsync` بيتحقق من الـ signature والـ `exp`.', '`verifyAsync` checks both the signature and `exp`.'],
          ],
        }),
        code('typescript', `
          // app.module.ts — كل الـ routes محمية by default
          providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }]

          @Controller('auth')
          export class AuthController {
            @Public()
            @Post('login')
            login(@Body() dto: LoginDto) { /* ... */ }

            @Get('me')
            me(@CurrentUser() user: JwtPayload) { return user; }
          }
        `),
        best(
          '**Secure by default**: الـ auth guard يبقى global، والـ public routes تتعلم صراحةً بـ `@Public()`. العكس (تفتكر تحط `@UseGuards` على كل controller) معناه إن أول endpoint تنساه هيبقى مفتوح.',
          '**Secure by default**: make the auth guard global and explicitly mark public routes with `@Public()`. The opposite (remembering `@UseGuards` on each controller) means the first endpoint you forget is wide open.',
        ),
      ]),
      sec('roles', t('Roles guard بالـ Reflector', 'A roles guard with the Reflector'), [
        code('typescript', `
          export enum Role { User = 'user', Editor = 'editor', Admin = 'admin' }

          // roles.decorator.ts — Nest 10+ typed decorator
          export const Roles = Reflector.createDecorator<Role[]>();

          @Injectable()
          export class RolesGuard implements CanActivate {
            constructor(private readonly reflector: Reflector) {}

            canActivate(ctx: ExecutionContext): boolean {
              const required = this.reflector.getAllAndOverride(Roles, [ctx.getHandler(), ctx.getClass()]);
              if (!required?.length) return true;

              const { user } = ctx.switchToHttp().getRequest<{ user?: JwtPayload }>();
              if (!user) throw new UnauthorizedException();
              return required.some((role) => user.roles.includes(role));
            }
          }

          @Controller('articles')
          @Roles([Role.Editor, Role.Admin])
          export class ArticlesController {
            @Get() list() {}                         // editor or admin

            @Delete(':id')
            @Roles([Role.Admin])                     // overrides: admin only
            remove(@Param('id') id: string) {}
          }
        `, {
          notes: [
            [4, '`Reflector.createDecorator` بيعمل decorator و key مع type safety من غير `SetMetadata` يدوي.', '`Reflector.createDecorator` creates a decorator and key with type safety, without manual `SetMetadata`.'],
            [11, '`getAllAndOverride` = الـ method يغلب الـ class. لو عايز تجمع الاتنين استخدم `getAllAndMerge`.', '`getAllAndOverride` = method wins over class. To combine both use `getAllAndMerge`.'],
            [16, '`some` = أي role من المطلوبين كفاية. لو عايز كلهم استخدم `every`.', '`some` = any required role suffices. Use `every` to require all.'],
          ],
          output: `
            DELETE /articles/9   (user.roles = ['editor']) → 403 Forbidden resource
            DELETE /articles/9   (user.roles = ['admin'])  → 200
          `,
        }),
        info(
          'ترتيب التسجيل مهم: `JwtAuthGuard` لازم يتنفذ قبل `RolesGuard` عشان `req.user` يبقى موجود. لو الاتنين `APP_GUARD` سجلهم بالترتيب ده في نفس الـ module.',
          'Registration order matters: `JwtAuthGuard` must run before `RolesGuard` so `req.user` exists. If both are `APP_GUARD`, register them in that order within the same module.',
        ),
      ]),
      sec('ownership', t('Ownership و resource-based checks', 'Ownership and resource-based checks'), [
        p(
          'الـ roles مش كفاية لقاعدة زي "المستخدم يعدل الـ order بتاعه بس". هنا الـ guard محتاج يجيب الـ resource. فيه رأيين: تعملها في guard (واضح ومتجمع) أو في الـ service (لأن الـ service كده كده هيجيب الـ resource). الـ guard مناسب لما القاعدة بسيطة ومتكررة.',
          'Roles are not enough for a rule like "users may edit only their own order". The guard then needs to load the resource. There are two schools: do it in a guard (explicit and centralized) or in the service (since the service loads the resource anyway). A guard fits when the rule is simple and repeated.',
        ),
        code('typescript', `
          @Injectable()
          export class OrderOwnerGuard implements CanActivate {
            constructor(private readonly orders: OrdersService) {}

            async canActivate(ctx: ExecutionContext) {
              const req = ctx.switchToHttp().getRequest();
              const user: JwtPayload = req.user;
              if (user.roles.includes(Role.Admin)) return true;

              const order = await this.orders.findOne(Number(req.params.id));
              if (!order) throw new NotFoundException();
              if (order.customerId !== user.sub) throw new ForbiddenException('Not your order');

              req.order = order;           // تجنب query تانية في الـ handler
              return true;
            }
          }

          @Patch(':id')
          @UseGuards(OrderOwnerGuard)
          update(@Req() req: { order: Order }, @Body() dto: UpdateOrderDto) {
            return this.orders.update(req.order, dto);
          }
        `, {
          notes: [
            [10, 'خلي بالك: `req.params.id` لسه string هنا — الـ pipes ماتنفذتش.', 'Note: `req.params.id` is still a string here — pipes have not run yet.'],
            [12, 'بعض الفرق بترجع 404 بدل 403 عشان ماتكشفش إن الـ resource موجود.', 'Some teams return 404 instead of 403 to avoid revealing the resource exists.'],
          ],
        }),
        warn(
          'الـ guards بتتنفذ **قبل** الـ pipes، فأي param بتقراه من `req.params` أو `req.body` جوه الـ guard لسه ماتعملوش validation ولا transform. اعمل الـ parsing بنفسك بحذر.',
          'Guards run **before** pipes, so any param read from `req.params` or `req.body` inside a guard is unvalidated and untransformed. Parse it yourself carefully.',
        ),
      ]),
      sec('mistakes', t('أخطاء شائعة', 'Common mistakes'), [
        mistake(
          'ترجع `false` من الـ auth guard لما الـ token مش موجود. ده بيطلع 403، والـ frontend مش هيعمل refresh/redirect للـ login لأنه بيستنى 401.',
          'Returning `false` from the auth guard when the token is missing. That yields 403, and the frontend will not refresh/redirect to login because it expects 401.',
        ),
        mistake(
          'تقرا الـ roles من الـ request body أو header يبعته الـ client. الـ roles لازم تيجي من مصدر موثوق: الـ JWT الموقّع أو الداتابيز.',
          'Reading roles from the request body or a client-sent header. Roles must come from a trusted source: the signed JWT or the database.',
        ),
        mistake(
          'تنسى إن الـ guards بتشتغل على WebSockets و microservices برضه — `switchToHttp()` في gateway هيرجع objects غلط. استخدم `ctx.getType()`.',
          'Forgetting guards also run on WebSockets and microservices — `switchToHttp()` inside a gateway returns the wrong objects. Use `ctx.getType()`.',
        ),
        ul(
          ['خلي كل guard مسؤول عن سؤال واحد.', 'Keep each guard answering one question.'],
          ['ارمي exceptions مخصوصة (`UnauthorizedException` vs `ForbiddenException`).', 'Throw specific exceptions (`UnauthorizedException` vs `ForbiddenException`).'],
          ['الـ permissions المعقدة (CASL/policies) اتشرحت في [[nestjs-auth-rbac]].', 'Complex permissions (CASL/policies) are covered in [[nestjs-auth-rbac]].'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`canActivate` رجعت `false`. الـ status code إيه؟', '`canActivate` returned `false`. What is the status code?'),
        options: ['401', '403', '400', '404'],
        answer: 1,
        explanation: t('Nest بيرمي `ForbiddenException` تلقائي.', 'Nest throws `ForbiddenException` automatically.'),
        difficulty: 'beginner',
      },
      {
        q: t('`@Roles([Admin])` على الـ method و `@Roles([Editor])` على الـ class مع `getAllAndOverride`. القيمة إيه؟', '`@Roles([Admin])` on the method and `@Roles([Editor])` on the class with `getAllAndOverride`. What is the value?'),
        options: ['[Editor]', '[Admin]', '[Admin, Editor]', 'undefined'],
        answer: 1,
        explanation: t('الـ handler بيغلب.', 'The handler wins.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `req.params.id` جوه الـ guard string حتى مع `ParseIntPipe`؟', 'Why is `req.params.id` a string inside a guard even with `ParseIntPipe`?'),
        options: [t('bug', 'A bug'), t('الـ guards بتتنفذ قبل الـ pipes', 'Guards run before pipes'), t('الـ guards مش بتشوف الـ params', 'Guards cannot see params'), t('لازم `transform: true`', '`transform: true` is required')],
        answer: 1,
        explanation: t('ترتيب الـ pipeline.', 'Pipeline order.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('API key guard', 'An API key guard'),
        difficulty: 'intermediate',
        requirements: [
          t('`@ApiKeyProtected()` decorator على الـ controllers اللي بيستخدمها partners', 'An `@ApiKeyProtected()` decorator for partner-facing controllers'),
          t('الـ guard يقرا `x-api-key` ويقارنه بقايمة من الـ config بـ constant-time comparison', 'The guard reads `x-api-key` and compares it against a config list using constant-time comparison'),
          t('401 لو مش موجود، 403 لو غلط', '401 if missing, 403 if wrong'),
        ],
        solution: {
          lang: 'typescript',
          code: `export const ApiKeyProtected = Reflector.createDecorator<boolean>({ transform: () => true });

@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly keys: Buffer[];
  constructor(private readonly reflector: Reflector, config: ConfigService) {
    this.keys = config.getOrThrow<string>('PARTNER_API_KEYS').split(',').map((k) => Buffer.from(k));
  }

  canActivate(ctx: ExecutionContext) {
    const needed = this.reflector.getAllAndOverride(ApiKeyProtected, [ctx.getHandler(), ctx.getClass()]);
    if (!needed) return true;
    const header = ctx.switchToHttp().getRequest<Request>().header('x-api-key');
    if (!header) throw new UnauthorizedException('Missing API key');
    const given = Buffer.from(header);
    const ok = this.keys.some((k) => k.length === given.length && timingSafeEqual(k, given));
    if (!ok) throw new ForbiddenException('Invalid API key');
    return true;
  }
}`,
        },
        explanation: t('`timingSafeEqual` بيمنع timing attacks، والـ decorator بيخلي الـ guard global بس شغال على الـ routes المعلّمة.', '`timingSafeEqual` prevents timing attacks, and the decorator lets the guard be global yet active only on marked routes.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تعمل كل الـ routes محمية ماعدا شوية public؟', 'How do you protect all routes except a few public ones?'),
        a: t('`APP_GUARD` بالـ auth guard، و `@Public()` = `SetMetadata(IS_PUBLIC_KEY, true)`، والـ guard يعمل `reflector.getAllAndOverride(IS_PUBLIC_KEY, [handler, class])` ويرجع `true` لو موجود.', '`APP_GUARD` with the auth guard, `@Public()` = `SetMetadata(IS_PUBLIC_KEY, true)`, and the guard calls `reflector.getAllAndOverride(IS_PUBLIC_KEY, [handler, class])` returning `true` when set.'),
        level: 'junior',
        kind: 'coding',
      },
      {
        q: t('الـ ownership check تعمله في guard ولا service؟', 'Should an ownership check live in a guard or a service?'),
        a: t('الاتنين مقبول. الـ guard بيخلي القاعدة declarative وظاهرة على الـ route، بس بيعمل query زيادة إلا لو حطيت الـ resource على الـ request. الـ service أنسب لما القاعدة جزء من الـ domain أو محتاجة transaction، وبيتختبر أسهل. المهم إن القاعدة تبقى في مكان واحد.', 'Both are acceptable. A guard makes the rule declarative and visible on the route, but costs an extra query unless you attach the resource to the request. The service fits when the rule is part of the domain or needs a transaction, and it is easier to test. What matters is that the rule lives in one place.'),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-request-pipeline', 'nestjs-auth-rbac', 'nestjs-auth-jwt-refresh', 'nestjs-decorators-metadata'],
    realWorld: [
      t('Admin panels: `@Roles(Admin)` على controller كامل و `@Public()` على endpoint الـ login.', 'Admin panels: `@Roles(Admin)` on an entire controller and `@Public()` on the login endpoint.'),
      t('B2B APIs: API key guard للـ partners و JWT guard للـ users على نفس التطبيق.', 'B2B APIs: an API key guard for partners and a JWT guard for users in the same app.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────── 4
  {
    id: 'nestjs-interceptors',
    title: t('الـ Interceptors: CallHandler و RxJS و Logging و Transform و Caching', 'Interceptors: CallHandler, RxJS, Logging, Transform, Caching'),
    summary: t(
      'الـ interceptor بيلف الـ handler من الناحيتين: يقدر يشتغل قبله، ويعدل أو يستبدل النتيجة بعده باستخدام RxJS operators. هنعمل logging بالوقت، response envelope، serialization، timeout، و caching.',
      'An interceptor wraps the handler on both sides: it can act before it and modify or replace the result after it using RxJS operators. We build timed logging, a response envelope, serialization, timeouts, and caching.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: G,
    prerequisites: ['nestjs-request-pipeline'],
    objectives: [
      t('تفهم `CallHandler.handle()` كـ Observable للـ handler', 'Understand `CallHandler.handle()` as an Observable of the handler'),
      t('تستخدم `tap` و `map` و `catchError` و `timeout` في interceptors', 'Use `tap`, `map`, `catchError`, and `timeout` in interceptors'),
      t('تعمل response envelope و serialization بـ `ClassSerializerInterceptor`', 'Build a response envelope and serialization with `ClassSerializerInterceptor`'),
      t('تعمل short-circuit للـ handler (caching)', 'Short-circuit the handler (caching)'),
    ],
    sections: [
      sec('what', t('الـ Interceptor بيشتغل إزاي؟', 'How does an interceptor work?'), [
        p(
          'الـ interceptor بيعمل implement لـ `NestInterceptor` وفيه `intercept(context, next)`. الـ `next.handle()` بيرجع **Observable** بيمثل تنفيذ باقي السلسلة (الـ interceptors الجوه + الـ pipes + الـ handler). لو مانديتش `handle()` الـ handler مش هيتنفذ خالص. أي كود قبل `handle()` = "قبل"، وأي operator على الـ stream = "بعد". مستوحى من الـ Aspect-Oriented Programming.',
          'An interceptor implements `NestInterceptor` with `intercept(context, next)`. `next.handle()` returns an **Observable** representing the rest of the chain (inner interceptors + pipes + handler). If you never call `handle()`, the handler never runs. Code before `handle()` = "before", operators on the stream = "after". Inspired by Aspect-Oriented Programming.',
        ),
        diagram(`
          sequenceDiagram
            participant C as Client
            participant I as LoggingInterceptor
            participant H as Pipes + Handler
            C->>I: request
            I->>I: start = Date.now()
            I->>H: next.handle()
            H-->>I: Observable emits result
            I->>I: tap: log duration
            I-->>C: response
        `),
        info(
          'حتى لو الـ handler بيرجع Promise أو قيمة عادية، Nest بيحوله Observable عشان الـ interceptors تشتغل بنفس الأسلوب.',
          'Even if the handler returns a Promise or a plain value, Nest converts it to an Observable so interceptors work uniformly.',
        ),
      ]),
      sec('logging', t('Logging و timing', 'Logging and timing'), [
        code('typescript', `
          @Injectable()
          export class LoggingInterceptor implements NestInterceptor {
            private readonly logger = new Logger('HTTP');

            intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
              if (ctx.getType() !== 'http') return next.handle();
              const req = ctx.switchToHttp().getRequest<Request>();
              const start = performance.now();
              const handler = ctx.getClass().name + '.' + ctx.getHandler().name;

              return next.handle().pipe(
                tap({
                  next: () => {
                    const res = ctx.switchToHttp().getResponse<Response>();
                    this.logger.log(req.method + ' ' + req.originalUrl + ' ' + res.statusCode + ' ' + (performance.now() - start).toFixed(1) + 'ms ' + handler);
                  },
                  error: (err) => {
                    this.logger.warn(req.method + ' ' + req.originalUrl + ' failed: ' + err.message + ' ' + (performance.now() - start).toFixed(1) + 'ms');
                  },
                }),
              );
            }
          }
        `, {
          notes: [
            [9, 'الـ interceptor (بعكس الـ middleware) يعرف اسم الـ controller والـ method.', 'Unlike middleware, an interceptor knows the controller and method names.'],
            [12, '`tap` بيراقب من غير ما يغير القيمة.', '`tap` observes without changing the value.'],
            [17, 'الـ `error` callback بيشوف الـ exception قبل ما توصل للـ filter.', 'The `error` callback sees the exception before it reaches the filter.'],
          ],
          output: `
            [HTTP] GET /orders/7 200 12.4ms OrdersController.findOne
            [HTTP] POST /orders failed: Insufficient stock 8.1ms
          `,
        }),
      ]),
      sec('transform', t('Response transform و serialization', 'Response transform and serialization'), [
        p(
          'كتير من الفرق بتوحد شكل الـ response: `{ data, meta }`. بدل ما كل handler يعمل كده بإيده، interceptor واحد بـ `map`:',
          'Many teams standardize the response shape: `{ data, meta }`. Instead of every handler doing it, one interceptor with `map`:',
        ),
        code('typescript', `
          export interface Envelope<T> { data: T; meta: { requestId: string; timestamp: string } }

          @Injectable()
          export class EnvelopeInterceptor<T> implements NestInterceptor<T, Envelope<T>> {
            intercept(ctx: ExecutionContext, next: CallHandler<T>): Observable<Envelope<T>> {
              const req = ctx.switchToHttp().getRequest<Request>();
              return next.handle().pipe(
                map((data) => ({
                  data,
                  meta: { requestId: String(req.headers['x-request-id'] ?? ''), timestamp: new Date().toISOString() },
                })),
              );
            }
          }
        `, {
          output: `
            GET /products/1
            → { "data": { "id": 1, "title": "Mug" }, "meta": { "requestId": "a1b2…", "timestamp": "2026-11-30T10:00:00.000Z" } }
          `,
        }),
        p(
          'الـ `ClassSerializerInterceptor` المدمج بيطبق `instanceToPlain()` من class-transformer على النتيجة، فالـ `@Exclude()` و `@Expose()` و `@Transform()` على الـ entity/response DTO بيشتغلوا. ده بيمنع تسريب `passwordHash`.',
          'The built-in `ClassSerializerInterceptor` applies class-transformer\'s `instanceToPlain()` to the result, so `@Exclude()`, `@Expose()`, and `@Transform()` on the entity/response DTO take effect. It prevents leaking `passwordHash`.',
        ),
        code('typescript', `
          export class UserResponse {
            id: number;
            email: string;
            @Exclude() passwordHash: string;
            @Expose({ groups: ['admin'] }) lastLoginIp: string;
            @Expose() get displayName() { return this.email.split('@')[0]; }

            constructor(partial: Partial<UserResponse>) { Object.assign(this, partial); }
          }

          @Controller('users')
          @UseInterceptors(ClassSerializerInterceptor)
          export class UsersController {
            @Get(':id')
            @SerializeOptions({ groups: ['user'] })
            async findOne(@Param('id', ParseIntPipe) id: number) {
              return new UserResponse(await this.users.findOne(id));
            }
          }
        `, {
          notes: [
            [4, 'مش هيظهر في الـ JSON أبدًا.', 'Never appears in the JSON.'],
            [5, 'بيظهر بس لو الـ groups فيها `admin`.', 'Only appears when groups include `admin`.'],
            [17, 'لازم ترجع **instance** — الـ plain object من الـ ORM ممكن مايبقاش instance من الـ class ده.', 'You must return an **instance** — a plain ORM object may not be an instance of this class.'],
          ],
        }),
        mistake(
          'ترجع plain object (`{ ...user }` أو نتيجة Prisma) وتستنى إن `@Exclude` يشتغل. class-transformer بيقرا الـ metadata من الـ prototype، والـ plain object مالوش prototype الـ class. لف النتيجة في `new UserResponse(...)` أو `plainToInstance`.',
          'Returning a plain object (`{ ...user }` or a Prisma result) and expecting `@Exclude` to work. class-transformer reads metadata from the prototype, which a plain object lacks. Wrap results with `new UserResponse(...)` or `plainToInstance`.',
        ),
      ]),
      sec('errors-timeout', t('Timeouts و تحويل الأخطاء', 'Timeouts and error mapping'), [
        code('typescript', `
          @Injectable()
          export class TimeoutInterceptor implements NestInterceptor {
            constructor(private readonly reflector: Reflector) {}

            intercept(ctx: ExecutionContext, next: CallHandler) {
              const ms = this.reflector.get<number>('timeout', ctx.getHandler()) ?? 5000;
              return next.handle().pipe(
                timeout(ms),
                catchError((err) =>
                  err instanceof TimeoutError
                    ? throwError(() => new RequestTimeoutException('Took longer than ' + ms + 'ms'))
                    : throwError(() => err),
                ),
              );
            }
          }

          export const Timeout = (ms: number) => SetMetadata('timeout', ms);

          @Get('report')
          @Timeout(30_000)
          generate() { return this.reports.heavy(); }
        `, {
          notes: [
            [8, '`timeout` من RxJS بيعمل error لو مفيش قيمة طلعت في الوقت ده.', 'RxJS `timeout` errors if no value is emitted within the window.'],
            [11, 'بنحول `TimeoutError` لـ 408 والباقي بيعدي للـ filter زي ما هو.', 'We map `TimeoutError` to 408 and let everything else through to the filter.'],
          ],
        }),
        warn(
          'الـ timeout بيقطع الـ response بس — الـ query أو الشغل اللي في الخلفية لسه شغال. للعمليات التقيلة استخدم `AbortSignal` توصله للـ DB driver أو انقلها لـ queue.',
          'A timeout only cuts the response — the query or background work keeps running. For heavy operations pass an `AbortSignal` to the DB driver or move the work to a queue.',
        ),
      ]),
      sec('caching', t('Short-circuit: الـ caching', 'Short-circuiting: caching'), [
        p(
          'الـ interceptor يقدر **مايناديش** `next.handle()` ويرجع `of(cached)` — كده الـ pipes والـ handler مش هيتنفذوا خالص. ده اللي `CacheInterceptor` من `@nestjs/cache-manager` بيعمله (اتشرح في [[nestjs-advanced-health-cache-schedule]]). نسخة مبسطة:',
          'An interceptor may **skip** `next.handle()` and return `of(cached)` — pipes and the handler never run. That is what `CacheInterceptor` from `@nestjs/cache-manager` does (covered in [[nestjs-advanced-health-cache-schedule]]). A simplified version:',
        ),
        code('typescript', `
          @Injectable()
          export class SimpleCacheInterceptor implements NestInterceptor {
            constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

            async intercept(ctx: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
              const req = ctx.switchToHttp().getRequest<Request>();
              if (req.method !== 'GET') return next.handle();

              const key = 'http:' + req.originalUrl;
              const hit = await this.cache.get(key);
              if (hit !== undefined && hit !== null) return of(hit);

              return next.handle().pipe(tap((body) => void this.cache.set(key, body, 60_000)));
            }
          }
        `, {
          notes: [
            [5, '`intercept` ممكن تبقى async وترجع `Promise<Observable>`.', '`intercept` may be async and return `Promise<Observable>`.'],
            [11, 'cache hit: الـ handler مش بيتنفذ.', 'Cache hit: the handler is skipped.'],
          ],
        }),
        warn(
          'ما تعملش cache لـ endpoints بتعتمد على المستخدم (`/me`) بـ key فيه الـ URL بس — هتسرب داتا مستخدم لمستخدم تاني. ضيف الـ user id للـ key أو ماتعملش cache.',
          'Never cache user-dependent endpoints (`/me`) with a URL-only key — you will leak one user\'s data to another. Include the user id in the key or do not cache.',
        ),
        table(
          [t('الاستخدام', 'Use case'), t('الـ RxJS operator', 'RxJS operator')],
          [t('logging/metrics', 'Logging/metrics'), 'tap'],
          [t('تغيير شكل الـ response', 'Reshape the response'), 'map'],
          [t('تحويل الأخطاء', 'Map errors'), 'catchError + throwError'],
          [t('حد زمني', 'Time limit'), 'timeout'],
          [t('إعادة محاولة (بحذر، للـ idempotent بس)', 'Retry (carefully, idempotent only)'), 'retry({ count, delay })'],
          [t('cache / short-circuit', 'Cache / short-circuit'), t('`of(value)` من غير `handle()`', '`of(value)` without `handle()`')],
        ),
        best(
          'الـ interceptors مكانها الحاجات اللي بتلف **كل** الـ handlers بنفس الشكل. لو لقيت interceptor فيه `if (handler === \'x\')` كتير، يبقى المنطق ده مكانه الـ service.',
          'Interceptors suit concerns that wrap **all** handlers uniformly. If an interceptor fills up with `if (handler === \'x\')`, that logic belongs in the service.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي يحصل لو الـ interceptor رجع `of(42)` من غير `next.handle()`؟', 'What happens if an interceptor returns `of(42)` without calling `next.handle()`?'),
        options: [t('error', 'An error'), t('الـ response = 42 والـ handler مايتنفذش', 'The response is 42 and the handler never runs'), t('الـ handler بيتنفذ والنتيجة 42', 'The handler runs and the result is 42'), t('timeout', 'A timeout')],
        answer: 1,
        explanation: t('ده الـ short-circuit اللي الـ caching بيعتمد عليه.', 'That is the short-circuit caching relies on.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي operator تستخدمه عشان تلف الـ response في `{ data }`؟', 'Which operator wraps the response in `{ data }`?'),
        options: ['tap', 'map', 'catchError', 'timeout'],
        answer: 1,
        explanation: t('`map` بيغير القيمة؛ `tap` بيراقب بس.', '`map` changes the value; `tap` only observes.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `@Exclude()` مش شغال مع نتيجة Prisma؟', 'Why does `@Exclude()` not work on a Prisma result?'),
        options: [t('Prisma بيشيله', 'Prisma strips it'), t('النتيجة plain object مش instance من الـ class', 'The result is a plain object, not a class instance'), t('لازم `whitelist`', '`whitelist` is required'), t('بيشتغل عادي', 'It works fine')],
        answer: 1,
        explanation: t('لازم instance عشان الـ metadata.', 'An instance is needed for the metadata.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Deprecation interceptor', 'A deprecation interceptor'),
        difficulty: 'intermediate',
        requirements: [
          t('`@Deprecated(\'2027-01-01\')` decorator على أي endpoint', 'A `@Deprecated(\'2027-01-01\')` decorator for any endpoint'),
          t('الـ interceptor يضيف headers `Deprecation: true` و `Sunset: <date>` ويسجل warning', 'The interceptor adds `Deprecation: true` and `Sunset: <date>` headers and logs a warning'),
        ],
        solution: {
          lang: 'typescript',
          code: `export const Deprecated = Reflector.createDecorator<string>();

@Injectable()
export class DeprecationInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Deprecation');
  constructor(private readonly reflector: Reflector) {}

  intercept(ctx: ExecutionContext, next: CallHandler) {
    const sunset = this.reflector.getAllAndOverride(Deprecated, [ctx.getHandler(), ctx.getClass()]);
    if (!sunset) return next.handle();
    const http = ctx.switchToHttp();
    const res = http.getResponse<Response>();
    res.setHeader('Deprecation', 'true');
    res.setHeader('Sunset', new Date(sunset).toUTCString());
    this.logger.warn('Deprecated endpoint hit: ' + http.getRequest<Request>().originalUrl);
    return next.handle();
  }
}`,
        },
        explanation: t('الـ headers بتتحط "قبل" عشان تظهر حتى لو الـ handler رمى exception.', 'Headers are set in the "before" phase so they appear even if the handler throws.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين interceptor و middleware؟', 'What is the difference between an interceptor and middleware?'),
        a: t('الـ middleware بيتنفذ قبل الـ routing ومابيشوفش الـ response value ولا الـ handler. الـ interceptor بيلف الـ handler بـ Observable، يعرف الـ handler والـ metadata، ويقدر يعدل/يستبدل النتيجة، يعمل timing، أو يعمل short-circuit — وبيشتغل على WS و RPC كمان.', 'Middleware runs before routing and sees neither the response value nor the handler. An interceptor wraps the handler as an Observable, knows the handler and metadata, and can modify/replace the result, time it, or short-circuit — and it works on WS and RPC too.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليه Nest بيستخدم RxJS في الـ interceptors؟', 'Why does Nest use RxJS in interceptors?'),
        a: t('عشان الـ handler ممكن يرجع قيمة أو Promise أو stream (SSE/microservices)، والـ Observable بيوحدهم. والـ operators (`map`، `timeout`، `retry`، `catchError`) بتخلي الـ cross-cutting logic composable من غير callbacks متداخلة.', 'Because a handler may return a value, a Promise, or a stream (SSE/microservices), and the Observable unifies them. Operators (`map`, `timeout`, `retry`, `catchError`) make cross-cutting logic composable without nested callbacks.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-request-pipeline', 'nestjs-pipes-exception-filters', 'nestjs-advanced-health-cache-schedule', 'nestjs-advanced-logging-swagger'],
    realWorld: [
      t('Public APIs بتستخدم envelope interceptor عشان كل response فيه `requestId` للـ debugging.', 'Public APIs use an envelope interceptor so every response carries a `requestId` for debugging.'),
      t('Metrics لـ Prometheus: interceptor بيسجل الـ latency لكل route في histogram.', 'Prometheus metrics: an interceptor records per-route latency in a histogram.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────── 5
  {
    id: 'nestjs-pipes-exception-filters',
    title: t('الـ Pipes والـ Exception Filters: تحويل المدخلات وتوحيد الأخطاء', 'Pipes and Exception Filters: Transforming Input and Unifying Errors'),
    summary: t(
      'الـ pipes بتحول وتتحقق من كل argument قبل الـ handler (built-in و custom)، والـ exception filters بتحول أي exception لـ response منسق. هنغطي `HttpException` والـ built-in exceptions والـ custom exceptions والـ global filter وتحويل أخطاء الداتابيز.',
      'Pipes transform and validate each argument before the handler (built-in and custom), and exception filters turn any exception into a formatted response. We cover `HttpException`, built-in exceptions, custom exceptions, a global filter, and mapping database errors.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: G,
    prerequisites: ['nestjs-request-pipeline', 'nestjs-dtos-validationpipe'],
    objectives: [
      t('تستخدم الـ built-in pipes (`ParseIntPipe`، `ParseUUIDPipe`، `DefaultValuePipe`…)', 'Use the built-in pipes (`ParseIntPipe`, `ParseUUIDPipe`, `DefaultValuePipe`…)'),
      t('تكتب custom pipe بيعمل transform و validation', 'Write a custom pipe that transforms and validates'),
      t('تفهم الـ built-in exception layer و `HttpException`', 'Understand the built-in exception layer and `HttpException`'),
      t('تكتب custom exceptions و global filter بيوحد الأخطاء ويحول أخطاء الـ ORM', 'Write custom exceptions and a global filter that unifies errors and maps ORM errors'),
    ],
    sections: [
      sec('pipes', t('الـ Pipes: transform و validate', 'Pipes: transform and validate'), [
        p(
          'الـ pipe هو class بيعمل implement لـ `PipeTransform` وفيه `transform(value, metadata)`. ليه شغلانتين بس: **transformation** (يحول `"42"` لـ `42`) أو **validation** (يرمي exception لو القيمة غلط). بيتنفذ على argument واحد في المرة، بعد الـ guards والـ interceptors ("قبل")، وقبل الـ handler مباشرة.',
          'A pipe is a class implementing `PipeTransform` with `transform(value, metadata)`. It has two jobs only: **transformation** (turn `"42"` into `42`) or **validation** (throw if the value is invalid). It runs on one argument at a time, after guards and interceptors ("before"), right before the handler.',
        ),
        table(
          ['Pipe', t('بيعمل إيه', 'Does'), t('مثال', 'Example')],
          ['ValidationPipe', t('DTO validation (class-validator)', 'DTO validation (class-validator)'), '@Body() dto: CreateDto'],
          ['ParseIntPipe / ParseFloatPipe', t('string لرقم أو 400', 'String to number or 400'), "@Param('id', ParseIntPipe)"],
          ['ParseBoolPipe', t('`"true"`/`"false"` لـ boolean', '`"true"`/`"false"` to boolean'), "@Query('active', ParseBoolPipe)"],
          ['ParseUUIDPipe', t('يتأكد إنه UUID (version اختياري)', 'Ensures a UUID (optional version)'), "new ParseUUIDPipe({ version: '4' })"],
          ['ParseEnumPipe', t('يتأكد إن القيمة في الـ enum', 'Ensures the value is in an enum'), 'new ParseEnumPipe(Status)'],
          ['ParseArrayPipe', t('`"1,2,3"` لـ array مع validation', '`"1,2,3"` to an array with validation'), "new ParseArrayPipe({ items: Number, separator: ',' })"],
          ['ParseDatePipe', t('string لـ Date (Nest 11)', 'String to Date (Nest 11)'), "@Query('from', ParseDatePipe)"],
          ['DefaultValuePipe', t('قيمة افتراضية لو undefined', 'Default when undefined'), "@Query('page', new DefaultValuePipe(1), ParseIntPipe)"],
          ['ParseFilePipe', t('validation للملفات المرفوعة', 'Validation of uploaded files'), 'MaxFileSizeValidator, FileTypeValidator'],
        ),
        code('typescript', `
          @Get()
          list(
            @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
            @Query('ids', new ParseArrayPipe({ items: Number, separator: ',', optional: true })) ids?: number[],
            @Query('status', new ParseEnumPipe(OrderStatus, { optional: true })) status?: OrderStatus,
          ) {
            return this.orders.list({ page, ids, status });
          }

          @Get(':id')
          findOne(
            @Param('id', new ParseUUIDPipe({ version: '4', errorHttpStatusCode: HttpStatus.NOT_FOUND })) id: string,
          ) {
            return this.orders.findOne(id);
          }
        `, {
          notes: [
            [3, 'الـ pipes على نفس الـ param بتتنفذ بالترتيب: default الأول بعدين parse.', 'Pipes on the same param run in order: default first, then parse.'],
            [12, 'UUID غلط → 404 بدل 400، لأن مفيش resource بالـ id ده أصلًا.', 'Invalid UUID → 404 instead of 400, since no resource can have that id.'],
          ],
          output: `
            GET /orders?page=abc          → 400 "Validation failed (numeric string is expected)"
            GET /orders?ids=1,2,x         → 400 "Validation failed (numeric string is expected)"
            GET /orders/not-a-uuid        → 404
          `,
        }),
        version(
          '`ParseDatePipe` اتضاف في Nest 11. في الإصدارات الأقدم استخدم DTO بـ `@Type(() => Date) @IsDate()`.',
          '`ParseDatePipe` was added in Nest 11. In older versions use a DTO with `@Type(() => Date) @IsDate()`.',
        ),
      ]),
      sec('custom-pipe', t('Custom pipes', 'Custom pipes'), [
        p(
          'Custom pipe بيبقى مفيد لتحويل متكرر خاص بالـ domain. مثال: تحويل `slug` لـ entity كامل ("entity-loading pipe")، أو parsing لـ sort string زي `-createdAt,price`.',
          'A custom pipe is useful for repeated domain-specific conversion. Examples: turning a `slug` into a full entity ("entity-loading pipe"), or parsing a sort string like `-createdAt,price`.',
        ),
        code('typescript', `
          export type SortSpec = { field: string; dir: 'asc' | 'desc' }[];

          @Injectable()
          export class ParseSortPipe implements PipeTransform<string | undefined, SortSpec> {
            constructor(private readonly allowed: string[]) {}

            transform(value: string | undefined, meta: ArgumentMetadata): SortSpec {
              if (!value) return [];
              return value.split(',').map((raw) => {
                const dir = raw.startsWith('-') ? 'desc' : 'asc';
                const field = raw.replace(/^-/, '');
                if (!this.allowed.includes(field)) {
                  throw new BadRequestException(meta.data + ': cannot sort by "' + field + '"');
                }
                return { field, dir };
              });
            }
          }

          @Get()
          list(@Query('sort', new ParseSortPipe(['createdAt', 'price'])) sort: SortSpec) {
            return this.products.list({ sort });
          }
        `, {
          notes: [
            [7, '`meta.data` = اسم الـ param (`sort`)، `meta.type` = `query`، `meta.metatype` = الـ TS type.', '`meta.data` = the param name (`sort`), `meta.type` = `query`, `meta.metatype` = the TS type.'],
          ],
          output: `
            GET /products?sort=-createdAt,price  → sort = [{ field: 'createdAt', dir: 'desc' }, { field: 'price', dir: 'asc' }]
            GET /products?sort=password          → 400 sort: cannot sort by "password"
          `,
        }),
        code('typescript', `
          // Entity-loading pipe بالـ DI
          @Injectable()
          export class ProductBySlugPipe implements PipeTransform<string, Promise<Product>> {
            constructor(private readonly products: ProductsService) {}
            async transform(slug: string) {
              const product = await this.products.findBySlug(slug);
              if (!product) throw new NotFoundException('Product ' + slug + ' not found');
              return product;
            }
          }

          @Get(':slug')
          show(@Param('slug', ProductBySlugPipe) product: Product) {
            return product;
          }
        `, {
          notes: [
            [13, 'مرر الـ class (مش `new`) عشان Nest يحقن `ProductsService`.', 'Pass the class (not `new`) so Nest injects `ProductsService`.'],
          ],
        }),
      ]),
      sec('exceptions', t('الـ Exceptions: الـ built-in layer و HttpException', 'Exceptions: the built-in layer and HttpException'), [
        p(
          'Nest عنده **exception layer** مدمج: أي exception مش متمسكة بتوصل لـ global filter داخلي (`BaseExceptionFilter`). لو هي `HttpException` بيرجع الـ status والـ body بتوعها. لو أي حاجة تانية (`Error` عادي، error من الداتابيز) بيرجع `500 Internal server error` من غير تفاصيل — وده كويس أمنيًا.',
          'Nest has a built-in **exception layer**: any uncaught exception reaches an internal global filter (`BaseExceptionFilter`). If it is an `HttpException`, it returns its status and body. Anything else (a plain `Error`, a DB error) yields `500 Internal server error` with no details — which is good for security.',
        ),
        table(
          ['Exception', 'Status', t('استخدام', 'Use')],
          ['BadRequestException', '400', t('input غلط', 'Invalid input')],
          ['UnauthorizedException', '401', t('مش authenticated', 'Not authenticated')],
          ['ForbiddenException', '403', t('authenticated بس مش مسموح', 'Authenticated but not allowed')],
          ['NotFoundException', '404', t('الـ resource مش موجود', 'Resource does not exist')],
          ['ConflictException', '409', t('تعارض (email متكرر، version قديم)', 'Conflict (duplicate email, stale version)')],
          ['UnprocessableEntityException', '422', t('business rule فشلت', 'Business rule failed')],
          ['PayloadTooLargeException', '413', t('ملف كبير', 'File too large')],
          ['InternalServerErrorException', '500', t('خطأ غير متوقع', 'Unexpected error')],
          ['ServiceUnavailableException', '503', t('dependency واقعة', 'A dependency is down')],
        ),
        code('typescript', `
          throw new NotFoundException('Order 42 not found');
          // → 404 { "statusCode": 404, "message": "Order 42 not found", "error": "Not Found" }

          throw new ConflictException({ code: 'EMAIL_TAKEN', message: 'Email already registered' });
          // → 409 { "code": "EMAIL_TAKEN", "message": "Email already registered" }

          throw new BadRequestException('Invalid coupon', { cause: err, description: 'Coupon expired' });
          // cause بيتسجل في الـ logs بس مش بيترجع للـ client
        `),
        p(
          'الـ **custom exceptions**: ورث من `HttpException` (أو من واحدة من الـ built-in) عشان يبقى عندك error codes ثابتة يعتمد عليها الـ frontend:',
          '**Custom exceptions**: extend `HttpException` (or a built-in one) to get stable error codes the frontend can rely on:',
        ),
        code('typescript', `
          export class DomainException extends HttpException {
            constructor(public readonly code: string, message: string, status = HttpStatus.UNPROCESSABLE_ENTITY) {
              super({ code, message }, status);
            }
          }

          export class InsufficientStockException extends DomainException {
            constructor(productId: number, available: number) {
              super('INSUFFICIENT_STOCK', 'Only ' + available + ' left for product ' + productId);
            }
          }

          // في الـ service
          if (product.stock < qty) throw new InsufficientStockException(product.id, product.stock);
        `),
        best(
          'خلي الـ domain layer (لو بتعمل clean architecture) يرمي errors عادية مش مرتبطة بـ HTTP (`class InsufficientStockError extends Error`)، والـ filter يحولها لـ HTTP status. كده الـ services تقدر تتستخدم من queue worker أو CLI.',
          'Let the domain layer (in clean architecture) throw plain, HTTP-agnostic errors (`class InsufficientStockError extends Error`), and have a filter map them to HTTP statuses. Services then remain usable from queue workers or a CLI.',
        ),
      ]),
      sec('filters', t('الـ Exception Filters', 'Exception filters'), [
        p(
          'الـ filter بيعمل implement لـ `ExceptionFilter`، وعليه `@Catch(...types)` اللي بيحدد هو بيمسك أنهي نوع. `@Catch()` فاضية = بيمسك كل حاجة. بياخد الـ exception و `ArgumentsHost` ويكتب الـ response بنفسه.',
          'A filter implements `ExceptionFilter` and is decorated with `@Catch(...types)` to choose which types it handles. An empty `@Catch()` catches everything. It receives the exception and an `ArgumentsHost` and writes the response itself.',
        ),
        code('typescript', `
          @Catch()
          export class AllExceptionsFilter implements ExceptionFilter {
            private readonly logger = new Logger(AllExceptionsFilter.name);
            constructor(private readonly adapterHost: HttpAdapterHost) {}

            catch(exception: unknown, host: ArgumentsHost) {
              const { httpAdapter } = this.adapterHost;
              const ctx = host.switchToHttp();
              const req = ctx.getRequest<Request>();

              let status = HttpStatus.INTERNAL_SERVER_ERROR;
              let body: Record<string, unknown> = { code: 'INTERNAL', message: 'Internal server error' };

              if (exception instanceof HttpException) {
                status = exception.getStatus();
                const res = exception.getResponse();
                body = typeof res === 'string' ? { code: HttpStatus[status], message: res } : (res as Record<string, unknown>);
              } else if (exception instanceof Prisma.PrismaClientKnownRequestError && exception.code === 'P2002') {
                status = HttpStatus.CONFLICT;
                body = { code: 'UNIQUE_VIOLATION', message: 'Resource already exists', fields: exception.meta?.target };
              } else {
                this.logger.error(exception instanceof Error ? exception.stack : String(exception));
              }

              httpAdapter.reply(ctx.getResponse(), {
                statusCode: status,
                ...body,
                path: httpAdapter.getRequestUrl(req),
                requestId: req.headers['x-request-id'],
                timestamp: new Date().toISOString(),
              }, status);
            }
          }

          // app.module.ts
          providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }]
        `, {
          notes: [
            [4, '`HttpAdapterHost` بيخلي الـ filter platform-agnostic (Express أو Fastify).', '`HttpAdapterHost` keeps the filter platform-agnostic (Express or Fastify).'],
            [18, 'P2002 = unique constraint violation في Prisma → 409 بدل 500.', 'P2002 = unique constraint violation in Prisma → 409 instead of 500.'],
            [22, 'الأخطاء غير المتوقعة بس هي اللي بتتسجل بالـ stack — ماتملاش الـ logs بـ 404.', 'Only unexpected errors are logged with a stack — do not flood logs with 404s.'],
          ],
          output: `
            {
              "statusCode": 409,
              "code": "UNIQUE_VIOLATION",
              "message": "Resource already exists",
              "fields": ["email"],
              "path": "/users",
              "requestId": "7f1c…",
              "timestamp": "2026-11-30T10:00:00.000Z"
            }
          `,
        }),
        p(
          'لو عايز تعدل بس جزء وتسيب الباقي للـ default، ورث من `BaseExceptionFilter` ونادي `super.catch(exception, host)`.',
          'To customize only part and leave the rest to the default, extend `BaseExceptionFilter` and call `super.catch(exception, host)`.',
        ),
        code('typescript', `
          @Catch(EntityNotFoundError)          // TypeORM
          export class EntityNotFoundFilter extends BaseExceptionFilter {
            catch(exception: EntityNotFoundError, host: ArgumentsHost) {
              super.catch(new NotFoundException('Resource not found'), host);
            }
          }
        `),
        mistake(
          'ترجع `exception.message` لكل الأخطاء للـ client. رسالة error من Postgres ممكن تكشف أسماء tables و columns وأحيانًا قيم. الـ 500 لازم ترجع رسالة عامة، والتفاصيل تروح للـ logs/Sentry مع `requestId`.',
          'Returning `exception.message` to clients for every error. A Postgres error message can reveal table and column names, sometimes values. A 500 must return a generic message, with details going to logs/Sentry alongside `requestId`.',
        ),
        mistake(
          'تعمل `try/catch` في كل controller عشان ترجع response منسق. ده بالظبط شغل الـ global filter — الـ controllers لازم تفضل happy-path بس.',
          'Wrapping every controller in `try/catch` to format responses. That is exactly the global filter\'s job — controllers should stay happy-path only.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`throw new Error(\'db down\')` في service من غير filter مخصوص. الـ client بيشوف إيه؟', '`throw new Error(\'db down\')` in a service with no custom filter. What does the client see?'),
        options: [t('500 مع "db down"', '500 with "db down"'), t('500 مع "Internal server error"', '500 with "Internal server error"'), t('400', '400'), t('الـ app بيقع', 'The app crashes')],
        answer: 1,
        explanation: t('الـ built-in filter بيخفي تفاصيل أي exception مش `HttpException`.', 'The built-in filter hides details of any non-`HttpException`.'),
        difficulty: 'beginner',
      },
      {
        q: t('`@Query(\'page\', new DefaultValuePipe(1), ParseIntPipe)` و الـ request مافيهوش `page`. القيمة إيه؟', '`@Query(\'page\', new DefaultValuePipe(1), ParseIntPipe)` and the request has no `page`. What is the value?'),
        options: ['undefined', '1', 'NaN', '400'],
        answer: 1,
        explanation: t('الـ default بيتنفذ الأول وبعدين `ParseIntPipe` بيعدي الرقم.', 'The default runs first, then `ParseIntPipe` passes the number through.'),
        difficulty: 'beginner',
      },
      {
        q: t('إزاي تخلي الـ global filter يقدر يحقن services؟', 'How can a global filter inject services?'),
        options: [t('`app.useGlobalFilters(new F())`', '`app.useGlobalFilters(new F())`'), t('`{ provide: APP_FILTER, useClass: F }`', '`{ provide: APP_FILTER, useClass: F }`'), t('`@Global()`', '`@Global()`'), t('مستحيل', 'Impossible')],
        answer: 1,
        explanation: t('الـ `APP_FILTER` بيخليه provider في الـ container.', '`APP_FILTER` makes it a provider in the container.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي واحد مسموحله يعمل transform للـ argument؟', 'Which component may transform an argument?'),
        options: ['Guard', 'Pipe', 'Filter', 'Middleware'],
        answer: 1,
        explanation: t('الـ pipe بيرجع القيمة الجديدة اللي الـ handler بياخدها.', 'A pipe returns the new value the handler receives.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Domain errors → HTTP', 'Domain errors → HTTP'),
        difficulty: 'advanced',
        requirements: [
          t('اعمل `abstract class DomainError extends Error` فيه `code`', 'Create `abstract class DomainError extends Error` with a `code`'),
          t('`NotFoundError` و `BusinessRuleError` و `ConflictError` يورثوا منه', '`NotFoundError`, `BusinessRuleError`, and `ConflictError` extend it'),
          t('filter واحد `@Catch(DomainError)` يحولهم لـ 404/422/409 بشكل `{ code, message }`', 'A single `@Catch(DomainError)` filter maps them to 404/422/409 as `{ code, message }`'),
        ],
        solution: {
          lang: 'typescript',
          code: `export abstract class DomainError extends Error {
  abstract readonly code: string;
}
export class NotFoundError extends DomainError { readonly code = 'NOT_FOUND'; }
export class BusinessRuleError extends DomainError { constructor(public readonly code: string, msg: string) { super(msg); } }
export class ConflictError extends DomainError { readonly code = 'CONFLICT'; }

const STATUS = new Map<Function, number>([
  [NotFoundError, 404],
  [BusinessRuleError, 422],
  [ConflictError, 409],
]);

@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter {
  catch(err: DomainError, host: ArgumentsHost) {
    const status = STATUS.get(err.constructor) ?? 400;
    host.switchToHttp().getResponse<Response>().status(status).json({ code: err.code, message: err.message });
  }
}

// app.module.ts
providers: [
  { provide: APP_FILTER, useClass: AllExceptionsFilter },
  { provide: APP_FILTER, useClass: DomainErrorFilter },
]`,
        },
        explanation: t('الـ services مابقتش تعرف HTTP. الـ filters المسجلة global بتتجرب من آخر واحد اتسجل، فالـ `DomainErrorFilter` المحدد بيمسك قبل الـ catch-all.', 'Services no longer know about HTTP. Global filters are tried from the last registered, so the specific `DomainErrorFilter` catches before the catch-all.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين pipe و guard لو الاتنين ممكن يرفضوا الـ request؟', 'What is the difference between a pipe and a guard if both can reject a request?'),
        a: t('الـ guard بيرد على "مسموحلك؟" بناءً على الـ context كله والـ metadata ويتنفذ بدري. الـ pipe بيشتغل على argument واحد ويرد على "القيمة دي صح؟ وحولها لإيه؟"، وبيتنفذ قبل الـ handler مباشرة. الـ guard بيرجع boolean، الـ pipe بيرجع القيمة الجديدة.', 'A guard answers "are you allowed?" using the whole context and metadata, and runs early. A pipe works on one argument and answers "is this value valid, and what should it become?", running right before the handler. A guard returns a boolean; a pipe returns the new value.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إزاي تصمم error handling strategy لـ API كبير في Nest؟', 'How would you design an error-handling strategy for a large Nest API?'),
        a: t('(1) شكل error موحد `{ statusCode, code, message, details?, requestId }`. (2) الـ domain بيرمي errors مستقلة عن HTTP بـ codes ثابتة. (3) filters: واحد للـ domain errors، واحد للـ ORM errors (unique/FK/not found)، و catch-all بيسجل لـ Sentry ويرجع 500 عام. (4) الـ validation errors بـ `exceptionFactory` بنفس الشكل. (5) مفيش `try/catch` في الـ controllers.', '(1) A unified error shape `{ statusCode, code, message, details?, requestId }`. (2) The domain throws HTTP-agnostic errors with stable codes. (3) Filters: one for domain errors, one for ORM errors (unique/FK/not found), and a catch-all that reports to Sentry and returns a generic 500. (4) Validation errors use `exceptionFactory` with the same shape. (5) No `try/catch` in controllers.'),
        level: 'advanced',
        kind: 'system-design',
      },
    ],
    related: ['nestjs-request-pipeline', 'nestjs-dtos-validationpipe', 'nestjs-interceptors', 'nestjs-prisma'],
    realWorld: [
      t('الـ mobile apps بتعتمد على `code` ثابت (`INSUFFICIENT_STOCK`) عشان تعرض رسالة مترجمة بدل نص الـ backend.', 'Mobile apps rely on a stable `code` (`INSUFFICIENT_STOCK`) to show a localized message instead of backend text.'),
      t('الـ `requestId` في كل error بيخلي الـ support يلاقي الـ log بالظبط من screenshot العميل.', 'A `requestId` in every error lets support find the exact log from a customer\'s screenshot.'),
    ],
  },
];

export default lessons;
