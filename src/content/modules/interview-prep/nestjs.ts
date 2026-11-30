import { t, p, table, tip, diagram, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-nestjs',
    title: t('أسئلة إنترفيو: NestJS', 'Interview Questions: NestJS'),
    summary: t(
      'الـ modules والـ DI والـ IoC container، الـ request pipeline (middleware و guards و interceptors و pipes و filters)، الـ scopes، الـ auth، الـ testing، والـ microservices.',
      'Modules, DI and the IoC container, the request pipeline (middleware, guards, interceptors, pipes, filters), scopes, auth, testing, and microservices.',
    ),
    difficulty: 'advanced',
    minutes: 32,
    group: t('الباك إند', 'Backend'),
    prerequisites: ['nestjs', 'interview-prep-express'],
    objectives: [
      t('تشرح إزاي الـ DI container في Nest بيبني الـ providers', 'Explain how Nest\'s DI container builds providers'),
      t('ترتب مراحل الـ request pipeline وتعرف كل واحدة بتتستخدم لإيه', 'Order the request pipeline stages and know what each is for'),
      t('تحل مشاكل شائعة: circular dependencies، request scope، و testing', 'Solve common issues: circular dependencies, request scope, and testing'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'إنترفيو NestJS بيختبر إنك فاهم **ليه** الـ framework متصمم كده، مش بس حافظ decorators. أهم سؤالين: "إزاي الـ DI بيشتغل؟" و "الـ request بيعدي على إيه بالترتيب؟". لو رسمت الـ pipeline ده من دماغك، نص الأسئلة اتحلت. راجع [[nestjs]] و [[interview-prep-express]].',
          'A NestJS interview tests whether you understand **why** the framework is designed this way, not just memorized decorators. The two key questions: "How does DI work?" and "What does a request pass through, in order?". If you can draw this pipeline from memory, half the questions are solved. Review [[nestjs]] and [[interview-prep-express]].',
        ),
        diagram(`
          flowchart LR
            A["Request"] --> B["Middleware"]
            B --> C["Guards"]
            C --> D["Interceptors - before"]
            D --> E["Pipes"]
            E --> F["Route handler"]
            F --> G["Interceptors - after"]
            G --> H["Response"]
            C -. "throw" .-> X["Exception filters"]
            E -. "throw" .-> X
            F -. "throw" .-> X
            X --> H
        `, t('ترتيب الـ request pipeline في NestJS', 'The NestJS request pipeline order')),
        table(
          [t('الموضوع', 'Topic'), t('سؤال نموذجي', 'Typical question')],
          ['DI', t('إزاي Nest بيعرف يحقن `UsersService`؟', 'How does Nest know to inject `UsersService`?')],
          ['Pipeline', t('Guard ولا Interceptor ولا Middleware؟', 'Guard, interceptor or middleware?')],
          ['Modules', t('ليه الـ provider مش متاح في module تاني؟', 'Why is a provider not available in another module?')],
          ['Scopes', t('إيه تكلفة `Scope.REQUEST`؟', 'What does `Scope.REQUEST` cost?')],
          ['Testing', '`Test.createTestingModule`, `overrideProvider`'],
        ),
        tip(
          'اربط كل مفهوم بمقابله في Angular أو Laravel لو الـ interviewer يعرفهم: الـ modules والـ DI زي Angular، والـ IoC container زي Laravel Service Container. ده بيبين إنك فاهم الأفكار مش الـ syntax بس.',
          'Map each concept to its Angular or Laravel counterpart if the interviewer knows them: modules and DI like Angular, the IoC container like the Laravel Service Container. It shows you understand ideas, not just syntax.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('إيه هو NestJS؟ وليه تستخدمه بدل Express مباشرة؟', 'What is NestJS, and why use it instead of plain Express?'),
        a: t('Framework لـ Node.js مكتوب بـ TypeScript بيشتغل فوق HTTP adapter (Express by default، أو Fastify). بيضيف architecture opinionated: modules للتقسيم، DI container، decorators للـ routing والـ metadata، وطبقات واضحة للـ cross-cutting concerns (guards و pipes و interceptors و filters). الفايدة في الفرق الكبيرة: كل الناس بتكتب بنفس الشكل، الكود قابل للـ testing لأن الـ dependencies بتتحقن، وفيه حلول رسمية للـ config والـ validation والـ queues والـ microservices والـ WebSockets. العيب: boilerplate و learning curve، وممكن يبقى overkill لـ service صغيرة.', 'A Node.js framework written in TypeScript that runs on an HTTP adapter (Express by default, or Fastify). It adds an opinionated architecture: modules for boundaries, a DI container, decorators for routing and metadata, and clear layers for cross-cutting concerns (guards, pipes, interceptors, filters). The benefit in large teams: everyone writes the same shape, code is testable because dependencies are injected, and there are official solutions for config, validation, queues, microservices and WebSockets. The downside: boilerplate and a learning curve, possibly overkill for a small service.'),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('إمتى تختار الـ Fastify adapter؟', 'When would you choose the Fastify adapter?')],
        mistakes: [t('القول إن Nest "بديل" لـ Express — هو بيشتغل فوقه', 'Saying Nest "replaces" Express — it runs on top of it')],
      },
      {
        q: t('إزاي الـ Dependency Injection بيشتغل في Nest من جوا؟', 'How does Dependency Injection work in Nest internally?'),
        a: t('وقت الـ bootstrap، Nest بيعمل scan للـ module tree من الـ root module. لكل class عليها `@Injectable()` أو `@Controller()`، TypeScript (مع `emitDecoratorMetadata`) بيكتب metadata اسمها `design:paramtypes` فيها types الـ constructor parameters، و `reflect-metadata` بيقراها. الـ injector بيستخدم الـ type (أو الـ token في `@Inject()`) كـ key يدور بيه على provider في الـ module ده أو في الـ exports بتاعة الـ modules اللي عامل لها import، يبني الـ dependencies الأول (recursively)، ويخزن instance واحدة (singleton by default). لو مالقاش الـ token، بيرمي "Nest can\'t resolve dependencies of X".', 'At bootstrap, Nest scans the module tree from the root module. For each class decorated with `@Injectable()` or `@Controller()`, TypeScript (with `emitDecoratorMetadata`) emits `design:paramtypes` metadata listing the constructor parameter types, read via `reflect-metadata`. The injector uses the type (or the token in `@Inject()`) as a key to find a provider in that module or in the exports of imported modules, builds dependencies first (recursively), and caches one instance (singleton by default). If the token is missing, it throws "Nest can\'t resolve dependencies of X".'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'typescript', code: `@Injectable()
export class OrdersService {
  constructor(
    private readonly repo: OrdersRepository,              // token = class
    @Inject(PAYMENT_GATEWAY) private readonly pay: PaymentGateway, // token = symbol/string
  ) {}
}

// Interfaces vanish at runtime, so they cannot be tokens:
export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');
@Module({
  providers: [OrdersService, OrdersRepository, { provide: PAYMENT_GATEWAY, useClass: StripeGateway }],
})
export class OrdersModule {}` },
        followUps: [t('ليه مينفعش تستخدم interface كـ injection token؟', 'Why can you not use an interface as an injection token?')],
        mistakes: [t('`import type` للـ class اللي بتحقنها — الـ metadata بتضيع والـ DI يفشل', 'Using `import type` for an injected class — the metadata is lost and DI fails'),],
      },
      {
        q: t('الـ error ده بيظهر: "Nest can\'t resolve dependencies of the OrdersService (?). Please make sure that the argument UsersService at index [0] is available in the OrdersModule context." إيه الحل؟', 'You get: "Nest can\'t resolve dependencies of the OrdersService (?). Please make sure that the argument UsersService at index [0] is available in the OrdersModule context." How do you fix it?'),
        a: t('الـ providers private للـ module بتاعهم by default. عشان `OrdersModule` يستخدم `UsersService`: لازم `UsersModule` يعمل `exports: [UsersService]`، و `OrdersModule` يعمل `imports: [UsersModule]`. الغلطة الشائعة: تضيف `UsersService` في `providers` بتاع `OrdersModule` — ده بيعمل **instance تانية** منفصلة (ومعاها مشاكل لو هي محتاجة dependencies تانية). لو الـ provider محتاجه في كل حتة (config، logger)، ممكن `@Global()` بس باعتدال.', 'Providers are private to their module by default. For `OrdersModule` to use `UsersService`: `UsersModule` must declare `exports: [UsersService]`, and `OrdersModule` must declare `imports: [UsersModule]`. The common mistake: adding `UsersService` to `OrdersModule.providers` — that creates a **second, separate instance** (and breaks if it has its own dependencies). If a provider is needed everywhere (config, logger), `@Global()` is an option, used sparingly.'),
        level: 'junior',
        kind: 'debugging',
        code: { lang: 'typescript', code: `@Module({ providers: [UsersService, UsersRepository], exports: [UsersService] })
export class UsersModule {}

@Module({ imports: [UsersModule], providers: [OrdersService], controllers: [OrdersController] })
export class OrdersModule {}` },
        mistakes: [t('`@Global()` على كل module عشان "يخلص" من الـ errors — بيضيع الـ boundaries', '`@Global()` on every module to "make errors go away" — it erases boundaries')],
      },
      {
        q: t('إيه الفرق بين Middleware و Guard و Interceptor و Pipe و Exception Filter؟ وإمتى تستخدم كل واحد؟', 'What is the difference between middleware, guards, interceptors, pipes and exception filters? When do you use each?'),
        a: t('**Middleware**: أول حاجة، زي Express، مايعرفش أنهي handler هيتنفذ — للـ logging الخام، الـ cookies، الـ CORS، request id. **Guard**: بيرجع true/false — "مسموح يكمل؟" — للـ authentication والـ authorization؛ عنده `ExecutionContext` فيقرا metadata زي `@Roles()`. **Interceptor**: بيلف الـ handler قبل وبعد بـ RxJS — transform للـ response، timing، caching، timeouts. **Pipe**: على الـ arguments — validation وتحويل (`ValidationPipe`، `ParseIntPipe`). **Exception Filter**: بيمسك الـ exceptions ويحولها لـ response. الترتيب: middleware ← guards ← interceptors (قبل) ← pipes ← handler ← interceptors (بعد)، والـ filters لو حصل throw.', '**Middleware**: runs first, like Express, unaware of which handler will run — raw logging, cookies, CORS, request ids. **Guard**: returns true/false — "may this proceed?" — for authentication and authorization; it has `ExecutionContext` so it can read metadata like `@Roles()`. **Interceptor**: wraps the handler before and after using RxJS — response transformation, timing, caching, timeouts. **Pipe**: operates on arguments — validation and transformation (`ValidationPipe`, `ParseIntPipe`). **Exception filter**: catches exceptions and maps them to responses. Order: middleware → guards → interceptors (before) → pipes → handler → interceptors (after), with filters on throw.'),
        level: 'mid',
        kind: 'concept',
        followUps: [
          t('ليه الـ auth الأفضل في Guard مش Middleware؟', 'Why is auth better in a guard than in middleware?'),
          t('لو فيه global و controller و method guards، بيتنفذوا بأنهي ترتيب؟', 'With global, controller and method guards, in what order do they run?'),
        ],
        mistakes: [t('عمل validation جوا interceptor أو authorization جوا pipe', 'Doing validation inside an interceptor or authorization inside a pipe')],
      },
      {
        q: t('اكتب RBAC: decorator `@Roles()` و Guard بيتحقق منه.', 'Implement RBAC: a `@Roles()` decorator and a guard that enforces it.'),
        a: t('الـ decorator بيحط metadata على الـ handler بـ `SetMetadata` (أو `Reflector.createDecorator`). الـ Guard بيقرا الـ metadata بـ `Reflector.getAllAndOverride` (الـ method تغلب الـ class)، ولو مفيش roles مطلوبة يسمح. بيقارن بـ `request.user` اللي حطه الـ JWT guard قبله. بترجع `false` ← Nest بيرمي `ForbiddenException` (403).', 'The decorator attaches metadata to the handler via `SetMetadata` (or `Reflector.createDecorator`). The guard reads it with `Reflector.getAllAndOverride` (method overrides class) and allows the request if no roles are required. It compares against `request.user`, set by the JWT guard that runs before it. Returning `false` → Nest throws `ForbiddenException` (403).'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!required?.length) return true;
    const { user } = ctx.switchToHttp().getRequest();
    return required.some((r) => user?.roles?.includes(r));
  }
}

@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)   // order matters: authenticate first
export class AdminUsersController {
  @Delete(':id') @Roles(Role.Admin)
  remove(@Param('id', ParseUUIDPipe) id: string) { /* ... */ }
}` },
        followUps: [t('إزاي تعمل كل الـ routes محمية by default مع `@Public()` للاستثناءات؟', 'How do you make all routes protected by default with `@Public()` exceptions?')],
        mistakes: [t('`RolesGuard` قبل `JwtAuthGuard` فـ `request.user` يبقى undefined', 'Putting `RolesGuard` before `JwtAuthGuard` so `request.user` is undefined')],
      },
      {
        q: t('إزاي `ValidationPipe` بيشتغل؟ وإيه فايدة `whitelist` و `forbidNonWhitelisted` و `transform`؟', 'How does `ValidationPipe` work, and what do `whitelist`, `forbidNonWhitelisted` and `transform` do?'),
        a: t('الـ pipe بياخد الـ body الخام (plain object)، يحوله لـ instance من الـ DTO class بـ class-transformer، ويشغل decorators الـ class-validator؛ لو فيه errors يرمي `BadRequestException` بالتفاصيل. `whitelist: true` بيشيل أي property مالهاش decorator — بيمنع mass assignment (زي `role: "admin"`). `forbidNonWhitelisted` بيرفض الـ request بدل ما يشيلها بصمت. `transform: true` بيرجعلك instance حقيقي ويحول الـ primitives (`"5"` ← `5` في الـ params). الـ DTO لازم class مش interface لأن الـ interfaces مش موجودة وقت الـ runtime.', 'The pipe takes the raw body (a plain object), converts it to an instance of the DTO class with class-transformer, and runs the class-validator decorators; on errors it throws a `BadRequestException` with details. `whitelist: true` strips any property without a decorator — preventing mass assignment (e.g. `role: "admin"`). `forbidNonWhitelisted` rejects the request instead of silently stripping. `transform: true` gives you a real instance and converts primitives (`"5"` → `5` in params). DTOs must be classes, not interfaces, because interfaces do not exist at runtime.'),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'typescript', code: `app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

export class CreateUserDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(8) password!: string;
  @IsOptional() @ValidateNested() @Type(() => AddressDto) address?: AddressDto;
}
export class UpdateUserDto extends PartialType(OmitType(CreateUserDto, ['password'] as const)) {}` },
        mistakes: [t('نسيان `@Type(() => Dto)` مع `@ValidateNested()` فالـ nested object مابيتعملوش validation', 'Forgetting `@Type(() => Dto)` with `@ValidateNested()` so nested objects are not validated')],
      },
      {
        q: t('إيه الـ provider scopes؟ وإيه مشكلة `Scope.REQUEST`؟', 'What are provider scopes, and what is the problem with `Scope.REQUEST`?'),
        a: t('**DEFAULT** (singleton): instance واحدة للتطبيق كله — الأسرع ولازم تكون stateless. **REQUEST**: instance جديدة لكل request — مفيد للـ multi-tenancy (connection حسب الـ tenant) أو حقن `REQUEST`. **TRANSIENT**: instance جديدة لكل consumer بيحقنه. المشكلة: الـ request scope **بيتنقل لفوق** — أي provider أو controller بيعتمد على request-scoped provider بيبقى request-scoped هو كمان، فسلسلة كاملة بتتبني مع كل request (أبطأ وأكتر ميموري). البديل: `AsyncLocalStorage` (مثلاً `nestjs-cls`) لحمل الـ context (user، tenant، correlation id) مع singletons، أو durable providers للـ multi-tenancy.', '**DEFAULT** (singleton): one instance for the whole app — fastest, must be stateless. **REQUEST**: a new instance per request — useful for multi-tenancy (per-tenant connection) or injecting `REQUEST`. **TRANSIENT**: a new instance per consumer. The problem: request scope **bubbles up** — any provider or controller depending on a request-scoped provider becomes request-scoped too, so a whole chain is rebuilt per request (slower, more memory). Alternatives: `AsyncLocalStorage` (e.g. `nestjs-cls`) to carry context (user, tenant, correlation id) with singletons, or durable providers for multi-tenancy.'),
        level: 'advanced',
        kind: 'concept',
        followUps: [t('إيه اللي يحصل لو خزنت `currentUser` في property جوا singleton service؟', 'What happens if you store `currentUser` in a property of a singleton service?')],
        mistakes: [t('state خاص بالـ request في singleton — requests متزامنة بتكتب فوق بعض (data leak بين المستخدمين)', 'Request-specific state in a singleton — concurrent requests overwrite each other (data leaking between users)')],
      },
      {
        q: t('إيه الـ circular dependency في Nest؟ وإزاي تحلها؟', 'What is a circular dependency in Nest and how do you resolve it?'),
        a: t('لما A محتاج B و B محتاج A (providers أو modules). Nest مايقدرش يبني أي واحد الأول فبيرمي error أو بيحقن `undefined`. الحل المؤقت: `forwardRef(() => X)` في الطرفين (في `imports` وفي `@Inject`). لكن الدايرة غالبًا علامة على design غلط: الحل الحقيقي استخراج الجزء المشترك لـ service/module تالت، أو عكس الاتجاه بـ events (`EventEmitter2` أو domain events) فـ A يبعت event و B يسمع من غير ما A يعرفه. كمان barrel files (`index.ts`) ممكن تعمل circular imports على مستوى الـ JS نفسها.', 'When A needs B and B needs A (providers or modules). Nest cannot build either first, so it throws or injects `undefined`. The stopgap: `forwardRef(() => X)` on both sides (in `imports` and `@Inject`). But a cycle usually signals a design flaw: the real fix is extracting the shared part into a third service/module, or inverting the direction with events (`EventEmitter2` or domain events) so A emits and B listens without A knowing B. Barrel files (`index.ts`) can also cause circular imports at the JS level itself.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'typescript', code: `// Instead of UsersService <-> OrdersService:
@Injectable()
export class OrdersService {
  constructor(private readonly events: EventEmitter2) {}
  async place(dto: PlaceOrderDto) {
    const order = await this.repo.save(dto);
    this.events.emit('order.placed', { orderId: order.id, userId: dto.userId });
    return order;
  }
}

@Injectable()
export class LoyaltyListener {
  @OnEvent('order.placed')
  handle(e: { userId: string }) { /* add points */ }
}` },
      },
      {
        q: t('إزاي تعمل unit test لـ service بيعتمد على repository؟', 'How do you unit-test a service that depends on a repository?'),
        a: t('بـ `Test.createTestingModule` تبني module صغير فيه الـ service الحقيقي والـ dependencies كـ mocks (`useValue`)، وبعدين `module.get()`. أو من غير Nest خالص: `new OrdersService(mockRepo)` — وده ميزة الـ constructor injection. للـ e2e: تبني الـ `AppModule` الحقيقي وتستخدم `overrideProvider` للحاجات الخارجية (payment، mail)، وتعمل `app.init()` وتضرب بـ supertest على `app.getHttpServer()`. خلي بالك تطبق نفس الـ global pipes/filters اللي في `main.ts` على تطبيق التست.', 'With `Test.createTestingModule` build a small module containing the real service and its dependencies as mocks (`useValue`), then `module.get()`. Or without Nest at all: `new OrdersService(mockRepo)` — a benefit of constructor injection. For e2e: build the real `AppModule`, use `overrideProvider` for external things (payment, mail), call `app.init()` and hit `app.getHttpServer()` with supertest. Remember to apply the same global pipes/filters from `main.ts` to the test app.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `describe('OrdersService', () => {
  let service: OrdersService;
  const repo = { findById: jest.fn(), save: jest.fn() };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [OrdersService, { provide: OrdersRepository, useValue: repo }],
    }).compile();
    service = moduleRef.get(OrdersService);
    jest.clearAllMocks();
  });

  it('throws NotFound for missing order', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.cancel('x')).rejects.toBeInstanceOf(NotFoundException);
  });
});` },
        mistakes: [t('الـ e2e test بيعدي بس الـ production بيفشل لأن `ValidationPipe` متسجل في `main.ts` بس', 'E2E tests pass but production fails because `ValidationPipe` is only registered in `main.ts`')],
      },
      {
        q: t('هتعمل JWT authentication مع refresh tokens إزاي في Nest؟', 'How do you implement JWT authentication with refresh tokens in Nest?'),
        a: t('`AuthService` بيتحقق من الـ password (argon2/bcrypt) ويصدر access token قصير (مثلاً 15 دقيقة) و refresh token طويل. الـ refresh token في cookie `HttpOnly` و `Secure` و `SameSite=strict` ومسار محدد، والـ hash بتاعه متخزن في الـ DB مع `familyId`. `/auth/refresh` بيعمل **rotation**: يلغي القديم ويصدر جديد؛ ولو token قديم اتستخدم تاني (reuse) يبقى اتسرق ← الغي العيلة كلها. الحماية بـ `JwtAuthGuard` global (`APP_GUARD`) مع `@Public()` للـ login. ممكن Passport (`@nestjs/passport`) أو guard بسيط بـ `JwtService.verifyAsync`.', '`AuthService` verifies the password (argon2/bcrypt) and issues a short access token (e.g. 15 minutes) and a long refresh token. The refresh token lives in an `HttpOnly`, `Secure`, `SameSite=strict` cookie scoped to a path, with its hash stored in the DB alongside a `familyId`. `/auth/refresh` performs **rotation**: revoke the old one and issue a new one; if an old token is reused, it was stolen → revoke the whole family. Protect routes with a global `JwtAuthGuard` (`APP_GUARD`) plus `@Public()` for login. Use Passport (`@nestjs/passport`) or a simple guard with `JwtService.verifyAsync`.'),
        level: 'advanced',
        kind: 'scenario',
        code: { lang: 'typescript', code: `@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwt: JwtService, private reflector: Reflector) {}
  async canActivate(ctx: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()]);
    if (isPublic) return true;
    const req = ctx.switchToHttp().getRequest();
    const token = req.headers.authorization?.replace(/^Bearer /, '');
    if (!token) throw new UnauthorizedException();
    try { req.user = await this.jwt.verifyAsync(token); return true; }
    catch { throw new UnauthorizedException(); }
  }
}
// app.module.ts: providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }]` },
        followUps: [t('ليه `APP_GUARD` أحسن من `app.useGlobalGuards()`؟', 'Why is `APP_GUARD` better than `app.useGlobalGuards()`?')],
        mistakes: [t('تخزين الـ refresh token plain في الـ DB أو في `localStorage`', 'Storing the refresh token in plain text in the DB or in `localStorage`')],
      },
      {
        q: t('عندك endpoint بيبعت email ويولد PDF والـ response بياخد 8 ثواني. هتعمل إيه؟', 'An endpoint sends an email and generates a PDF, and the response takes 8 seconds. What do you do?'),
        a: t('انقل الشغل البطيء لـ background job: `@nestjs/bullmq` مع Redis. الـ controller يحفظ الطلب ويضيف job ويرد فورًا بـ `202 Accepted` و job id (أو يرجع الـ resource وحالته `processing`). الـ `@Processor` worker (ويفضل process منفصل) بيولد الـ PDF ويبعت الـ email، مع `attempts` و backoff، وتكون الـ jobs idempotent (`jobId` ثابت). المستخدم يعرف بالنتيجة بـ polling أو WebSocket أو email. ولو الـ job بيتعمل بعد DB write، استخدم outbox pattern عشان ماتضيعش jobs لو الـ Redis وقع.', 'Move the slow work to a background job: `@nestjs/bullmq` with Redis. The controller persists the request, enqueues a job, and responds immediately with `202 Accepted` and a job id (or returns the resource with status `processing`). A `@Processor` worker (ideally a separate process) generates the PDF and sends the email, with `attempts` and backoff, and jobs are idempotent (a stable `jobId`). The user learns the result via polling, WebSocket or email. If the job follows a DB write, use the outbox pattern so jobs are not lost when Redis is down.'),
        level: 'advanced',
        kind: 'system-design',
        code: { lang: 'typescript', code: `@Controller('invoices')
export class InvoicesController {
  constructor(@InjectQueue('invoices') private queue: Queue) {}
  @Post(':id/send') @HttpCode(202)
  async send(@Param('id') id: string) {
    await this.queue.add('render-and-send', { id }, { jobId: \`send:\${id}\`, attempts: 5, backoff: { type: 'exponential', delay: 2000 } });
    return { status: 'queued' };
  }
}

@Processor('invoices')
export class InvoicesProcessor extends WorkerHost {
  async process(job: Job<{ id: string }>) {
    const pdf = await this.pdf.render(job.data.id);
    await this.mail.send(job.data.id, pdf);
  }
}` },
      },
      {
        q: t('إزاي Nest بيدعم الـ microservices؟ وإيه الفرق بين `@MessagePattern` و `@EventPattern`؟', 'How does Nest support microservices, and what is the difference between `@MessagePattern` and `@EventPattern`?'),
        a: t('`@nestjs/microservices` بيدي abstraction فوق transports (TCP، Redis، NATS، RabbitMQ، Kafka، gRPC، MQTT): نفس الـ controllers والـ DI والـ pipes/guards/interceptors، بس الـ handlers بتستقبل messages بدل HTTP. `@MessagePattern` = **request-response**: الـ client بيستنى رد (`client.send()` بيرجع Observable). `@EventPattern` = **fire-and-forget**: `client.emit()` من غير رد — مناسب للـ domain events. تقدر تعمل hybrid app (HTTP + microservice) بـ `connectMicroservice`. في الـ production فكر في: الـ timeouts والـ retries، الـ idempotency (Kafka/RabbitMQ بيوصلوا at-least-once)، الـ contracts بين الـ services، والـ tracing.', '`@nestjs/microservices` abstracts over transports (TCP, Redis, NATS, RabbitMQ, Kafka, gRPC, MQTT): the same controllers, DI and pipes/guards/interceptors, but handlers receive messages instead of HTTP. `@MessagePattern` = **request-response**: the client awaits a reply (`client.send()` returns an Observable). `@EventPattern` = **fire-and-forget**: `client.emit()` without a reply — suited to domain events. You can build a hybrid app (HTTP + microservice) with `connectMicroservice`. In production consider: timeouts and retries, idempotency (Kafka/RabbitMQ deliver at-least-once), contracts between services, and tracing.'),
        level: 'advanced',
        kind: 'concept',
        followUps: [t('ليه `client.send()` مابيعملش حاجة لو ماعملتش subscribe؟', 'Why does `client.send()` do nothing unless you subscribe?')],
        mistakes: [t('استخدام request-response synchronous بين services كتير فتبني distributed monolith', 'Chaining many synchronous request-response calls between services, building a distributed monolith')],
      },
    ],
    related: ['nestjs', 'express', 'interview-prep-express', 'interview-prep-node', 'interview-prep-design-patterns'],
    realWorld: [
      t('أشهر مشاكل Nest في الـ production: state في singleton service بيسرّب داتا بين المستخدمين، request scope بيبطّأ التطبيق كله، و circular dependencies متغطية بـ `forwardRef`.', 'Most common Nest production issues: state in a singleton service leaking data between users, request scope slowing the whole app, and circular dependencies papered over with `forwardRef`.'),
      t('شركات كتير بتختار Nest لما الفريق يكبر عن 5–6 backend engineers عشان الـ structure الموحد بيقلل وقت الـ onboarding والـ code review.', 'Many companies adopt Nest once the team grows beyond 5–6 backend engineers because the uniform structure reduces onboarding and code review time.'),
    ],
  },
];
export default lessons;
