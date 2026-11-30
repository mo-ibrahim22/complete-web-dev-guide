import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Testing', 'Testing');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. Unit testing
  {
    id: 'nestjs-testing-unit',
    title: t('Unit Testing في Nest: Test.createTestingModule والـ Mocks', 'Unit Testing in Nest: Test.createTestingModule and Mocks'),
    summary: t(
      'إزاي تختبر services و controllers و guards و interceptors و pipes بـ Jest (أو Vitest)، وتعمل mock للـ dependencies بـ `useValue` و `overrideProvider` و `useMocker`.',
      'How to test services, controllers, guards, interceptors and pipes with Jest (or Vitest), mocking dependencies with `useValue`, `overrideProvider` and `useMocker`.',
    ),
    difficulty: 'intermediate',
    minutes: 24,
    group: G,
    prerequisites: ['nestjs-dependency-injection', 'nestjs-custom-providers-scopes'],
    objectives: [
      t('تفهم الـ testing pyramid وأنواع الـ tests في Nest', 'Understand the testing pyramid and test types in Nest'),
      t('تبني testing module وتعمل mock للـ providers', 'Build a testing module and mock providers'),
      t('تختبر service و controller بشكل معزول', 'Test a service and a controller in isolation'),
      t('تختبر guard و interceptor و pipe من غير HTTP', 'Test a guard, an interceptor and a pipe without HTTP'),
    ],
    sections: [
      sec('pyramid', t('أنواع الـ Tests', 'Kinds of tests'), [
        table(
          [t('النوع', 'Type'), t('بيختبر إيه', 'What it tests'), t('الـ Dependencies', 'Dependencies'), t('السرعة', 'Speed'), t('الأداة في Nest', 'Nest tool')],
          ['Unit', t('class واحدة (service/guard/pipe)', 'One class (service/guard/pipe)'), t('كلها mocks', 'All mocked'), t('ms', 'ms'), 'Test.createTestingModule + jest.fn()'],
          ['Integration', t('module + DB حقيقية', 'A module + real DB'), t('حقيقية جزئياً', 'Partly real'), t('ثواني', 'Seconds'), 'TestingModule + Testcontainers'],
          ['E2E', t('الـ app كله عبر HTTP', 'The whole app over HTTP'), t('حقيقية', 'Real'), t('ثواني–دقايق', 'Seconds–minutes'), 'createNestApplication + supertest'],
        ),
        p(
          "الـ Nest CLI بيعملك Jest جاهز: `*.spec.ts` جنب الكود للـ unit tests، و `test/*.e2e-spec.ts` للـ e2e. القاعدة: unit tests كتير وسريعة للـ business logic، وشوية e2e للـ flows المهمة.",
          "The Nest CLI sets up Jest for you: `*.spec.ts` next to the code for unit tests, and `test/*.e2e-spec.ts` for e2e. The rule: many fast unit tests for business logic, a few e2e tests for critical flows.",
        ),
        info(
          "Vitest بديل أسرع بيشتغل مع Nest، بس محتاج plugin زي `unplugin-swc` عشان الـ decorator metadata (`emitDecoratorMetadata`) — esbuild لوحده مش بيطلعها، والـ DI هيفشل.",
          "Vitest is a faster alternative that works with Nest, but it needs a plugin like `unplugin-swc` for decorator metadata (`emitDecoratorMetadata`) — esbuild alone does not emit it, and DI will fail.",
        ),
      ]),
      sec('module', t('Test.createTestingModule من جوه', 'Test.createTestingModule under the hood'), [
        p(
          "الـ `Test.createTestingModule()` بيبني IoC container حقيقي زي `NestFactory` بالظبط — بيعمل scan للـ module metadata وبيحل الـ dependencies — بس من غير HTTP server. ده معناه إن الـ DI في الـ test هو نفس الـ DI في production، وأي provider ناقص هيطلعلك نفس الـ error: `Nest can't resolve dependencies of ...`.",
          "`Test.createTestingModule()` builds a real IoC container exactly like `NestFactory` — scanning module metadata and resolving dependencies — but without an HTTP server. So DI in tests is the same DI as in production, and a missing provider produces the same error: `Nest can't resolve dependencies of ...`.",
        ),
        code('typescript', `
          // users.service.ts
          @Injectable()
          export class UsersService {
            constructor(
              @InjectRepository(User) private readonly repo: Repository<User>,
              private readonly hasher: PasswordHasher,
              private readonly events: EventEmitter2,
            ) {}

            async register(dto: RegisterDto) {
              const exists = await this.repo.existsBy({ email: dto.email.toLowerCase() });
              if (exists) throw new ConflictException('Email already registered');
              const user = await this.repo.save(this.repo.create({
                email: dto.email.toLowerCase(),
                passwordHash: await this.hasher.hash(dto.password),
              }));
              this.events.emit('user.registered', { userId: user.id });
              return user;
            }
          }
        `, { title: t('الـ service اللي هنختبرها', 'The service under test') }),
        code('typescript', `
          // users.service.spec.ts
          describe('UsersService', () => {
            let service: UsersService;
            let repo: jest.Mocked<Pick<Repository<User>, 'existsBy' | 'create' | 'save'>>;
            const events = { emit: jest.fn() };

            beforeEach(async () => {
              repo = {
                existsBy: jest.fn(),
                create: jest.fn((x) => x as User),
                save: jest.fn(async (u) => ({ ...u, id: 'u1' }) as User),
              };
              const moduleRef = await Test.createTestingModule({
                providers: [
                  UsersService,
                  { provide: getRepositoryToken(User), useValue: repo },
                  { provide: PasswordHasher, useValue: { hash: jest.fn().mockResolvedValue('hashed') } },
                  { provide: EventEmitter2, useValue: events },
                ],
              }).compile();
              service = moduleRef.get(UsersService);
            });

            afterEach(() => jest.clearAllMocks());

            it('creates a user with a hashed password and emits an event', async () => {
              repo.existsBy.mockResolvedValue(false);
              const user = await service.register({ email: 'A@x.com', password: 'Secret123!' });
              expect(user).toMatchObject({ id: 'u1', email: 'a@x.com', passwordHash: 'hashed' });
              expect(events.emit).toHaveBeenCalledWith('user.registered', { userId: 'u1' });
            });

            it('rejects duplicate emails', async () => {
              repo.existsBy.mockResolvedValue(true);
              await expect(service.register({ email: 'a@x.com', password: 'x' })).rejects.toBeInstanceOf(ConflictException);
              expect(repo.save).not.toHaveBeenCalled();
            });
          });
        `, {
          title: t('الـ unit test', 'The unit test'),
          notes: [
            [16, '`getRepositoryToken(User)` هو نفس الـ token اللي `@InjectRepository(User)` بيستخدمه.', '`getRepositoryToken(User)` is the same token `@InjectRepository(User)` uses.'],
            [21, '`moduleRef.get()` بيرجع الـ instance اللي الـ container بناها بالـ mocks.', '`moduleRef.get()` returns the instance the container built with the mocks.'],
            [33, 'بنختبر الـ **behaviour** (exception + مفيش save) مش التفاصيل الداخلية.', 'We test **behaviour** (exception + no save), not internal details.'],
          ],
          output: `PASS  src/users/users.service.spec.ts
  UsersService
    ✓ creates a user with a hashed password and emits an event (4 ms)
    ✓ rejects duplicate emails (1 ms)`,
        }),
      ]),
      sec('mocking', t('طرق الـ Mocking', 'Mocking strategies'), [
        table(
          [t('الطريقة', 'Technique'), t('إمتى', 'When')],
          ['{ provide: X, useValue: mock }', t('أبسط حاجة: object فيه `jest.fn()`', 'Simplest: an object of `jest.fn()`')],
          ['.overrideProvider(X).useValue(mock)', t('لما بتعمل import لـ module حقيقي وعايز تبدّل provider جواه', 'When importing a real module and replacing one provider inside it')],
          ['.overrideGuard / .overrideInterceptor / .overridePipe / .overrideFilter', t('تشيل guard حقيقي (مثلاً JWT) في controller test', 'Remove a real guard (e.g. JWT) in a controller test')],
          ['.overrideModule(A).useModule(FakeA)', t('تبدّل module كامل (Nest 10+)', 'Replace a whole module (Nest 10+)')],
          ['.useMocker(createMock)', t('auto-mock لأي dependency ناقصة (مع `@golevelup/ts-jest`)', 'Auto-mock any missing dependency (with `@golevelup/ts-jest`)')],
        ),
        code('typescript', `
          const moduleRef = await Test.createTestingModule({ controllers: [OrdersController] })
            .useMocker((token) => {
              if (token === OrdersService) return { findOne: jest.fn().mockResolvedValue({ id: 1 }) };
              return createMock(); // any other dependency
            })
            .overrideGuard(JwtAuthGuard)
            .useValue({ canActivate: () => true })
            .compile();
        `, {
          notes: [[2, '`useMocker` بيتنادى لكل dependency مش متسجلة — بيوفّر كتابة mocks يدوي لـ 6 dependencies.', '`useMocker` is called for every unregistered dependency — saves writing six manual mocks.']],
        }),
        mistake(
          "إنك تعمل mock لكل حاجة وبعدين تختبر إن الـ mock اتنادى بس (`expect(repo.save).toHaveBeenCalled()`) من غير ما تتأكد من النتيجة. ده test بيختبر الـ implementation مش الـ behaviour، وبيكسر مع أي refactor.",
          "Mocking everything and then only asserting the mock was called (`expect(repo.save).toHaveBeenCalled()`) without checking the outcome. That tests implementation, not behaviour, and breaks on every refactor.",
        ),
      ]),
      sec('controller', t('اختبار Controller', 'Testing a controller'), [
        p(
          "الـ controller المفروض يكون رفيع (thin): ياخد input ويكلم service ويرجّع. فالـ unit test بتاعه بيتأكد من الـ mapping ده بس. الـ guards والـ pipes **مش بتشتغل** لما تنادي method الـ controller مباشرة — دي بتتختبر في e2e أو لوحدها.",
          "A controller should be thin: take input, call a service, return. Its unit test only checks that mapping. Guards and pipes **do not run** when you call the controller method directly — test them in e2e or in isolation.",
        ),
        code('typescript', `
          it('GET /orders/:id delegates to the service with the current user', async () => {
            const service = moduleRef.get(OrdersService);
            const result = await controller.findOne(1, { id: 'u1', roles: ['customer'] });
            expect(service.findOne).toHaveBeenCalledWith(1, 'u1');
            expect(result).toEqual({ id: 1 });
          });
        `),
      ]),
      sec('enhancers', t('اختبار Guards و Interceptors و Pipes', 'Testing guards, interceptors and pipes'), [
        p(
          "دي classes عادية — تقدر تعملها `new` مباشرة. المهم تبني `ExecutionContext` مزيف.",
          "These are plain classes — you can `new` them directly. The key is building a fake `ExecutionContext`.",
        ),
        code('typescript', `
          // roles.guard.spec.ts
          const ctxFor = (user: unknown): ExecutionContext => ({
            switchToHttp: () => ({ getRequest: () => ({ user }) }),
            getHandler: () => ({}),
            getClass: () => ({}),
          }) as unknown as ExecutionContext;

          describe('RolesGuard', () => {
            const reflector = { getAllAndOverride: jest.fn() } as unknown as Reflector;
            const guard = new RolesGuard(reflector);

            it('allows when no roles are required', () => {
              (reflector.getAllAndOverride as jest.Mock).mockReturnValue(undefined);
              expect(guard.canActivate(ctxFor({ roles: [] }))).toBe(true);
            });

            it('denies a user lacking the role', () => {
              (reflector.getAllAndOverride as jest.Mock).mockReturnValue(['admin']);
              expect(guard.canActivate(ctxFor({ roles: ['customer'] }))).toBe(false);
            });
          });
        `, {
          title: t('Guard', 'Guard'),
          notes: [[1, 'أو استخدم `createMock<ExecutionContext>()` من `@golevelup/ts-jest`.', 'Or use `createMock<ExecutionContext>()` from `@golevelup/ts-jest`.']],
        }),
        code('typescript', `
          // transform.interceptor.spec.ts
          it('wraps the response in { data }', async () => {
            const interceptor = new TransformInterceptor();
            const next: CallHandler = { handle: () => of({ id: 1 }) };
            const out = await lastValueFrom(interceptor.intercept({} as ExecutionContext, next));
            expect(out).toEqual({ data: { id: 1 } });
          });

          // parse-positive-int.pipe.spec.ts
          it('rejects zero', () => {
            const pipe = new ParsePositiveIntPipe();
            expect(() => pipe.transform('0', { type: 'param' } as ArgumentMetadata)).toThrow(BadRequestException);
          });
        `, {
          title: t('Interceptor و Pipe', 'Interceptor and pipe'),
          notes: [[4, 'الـ `CallHandler` مجرد object فيه `handle()` بيرجع Observable — `of()` بتمثل الـ controller.', 'A `CallHandler` is just an object whose `handle()` returns an Observable — `of()` stands in for the controller.']],
        }),
        best(
          "سمّي الـ tests بالـ behaviour: `rejects expired tokens` أحسن من `test canActivate 2`. وخلي كل test مستقل: `beforeEach` يبني الـ module من جديد و `jest.clearAllMocks()` بعد كل test.",
          "Name tests by behaviour: `rejects expired tokens` beats `test canActivate 2`. Keep tests independent: rebuild the module in `beforeEach` and `jest.clearAllMocks()` after each test.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('لما تنادي `controller.create(dto)` مباشرة في unit test، الـ ValidationPipe بيشتغل؟', 'When calling `controller.create(dto)` directly in a unit test, does ValidationPipe run?'),
        options: [t('أيوه', 'Yes'), t('لأ — الـ enhancers بتشتغل عبر الـ router بس', 'No — enhancers run only through the router'), t('لو global بس', 'Only if global'), t('في Jest بس', 'Only in Jest')],
        answer: 1,
        explanation: t('الـ pipeline بيتبني في الـ RouterExecutionContext وقت الـ HTTP request.', 'The pipeline is assembled by the router execution context during an HTTP request.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي تبدّل provider جوه module مستورد في الـ test؟', 'How do you replace a provider inside an imported module in a test?'),
        options: ['`.overrideProvider(X).useValue(mock)`', '`jest.mock(\"module\")` only', '`@Global()`', '`moduleRef.set()`'],
        answer: 0,
        explanation: t('ده الـ API الرسمي في الـ TestingModuleBuilder.', 'That is the official TestingModuleBuilder API.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه Vitest محتاج `unplugin-swc` مع Nest؟', 'Why does Vitest need `unplugin-swc` with Nest?'),
        options: [t('للسرعة', 'Speed'), t('عشان `emitDecoratorMetadata` اللي الـ DI بيعتمد عليه', 'For `emitDecoratorMetadata`, which DI relies on'), t('للـ coverage', 'Coverage'), t('مش محتاج', 'It does not')],
        answer: 1,
        explanation: t('من غير `design:paramtypes` الـ container مش عارف يحقن إيه.', 'Without `design:paramtypes` the container cannot know what to inject.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('اختبار AuthService.login', 'Test AuthService.login'),
        difficulty: 'intermediate',
        requirements: [
          t('mock لـ UsersService و JwtService و PasswordHasher', 'Mock UsersService, JwtService and PasswordHasher'),
          t('3 tests: نجاح، إيميل مش موجود، باسورد غلط — والاتنين الأخيرين نفس الـ `UnauthorizedException`', '3 tests: success, unknown email, wrong password — the last two throw the same `UnauthorizedException`'),
        ],
        solution: {
          lang: 'typescript',
          code: `beforeEach(async () => {
  const m = await Test.createTestingModule({
    providers: [
      AuthService,
      { provide: UsersService, useValue: { findByEmail: jest.fn() } },
      { provide: PasswordHasher, useValue: { verify: jest.fn() } },
      { provide: JwtService, useValue: { signAsync: jest.fn().mockResolvedValue('jwt') } },
    ],
  }).compile();
  auth = m.get(AuthService); users = m.get(UsersService); hasher = m.get(PasswordHasher);
});

it('returns a token for valid credentials', async () => {
  users.findByEmail.mockResolvedValue({ id: 'u1', passwordHash: 'h' });
  hasher.verify.mockResolvedValue(true);
  await expect(auth.login('a@x.com', 'p')).resolves.toEqual({ accessToken: 'jwt' });
});

it.each([
  ['unknown email', null, false],
  ['wrong password', { id: 'u1', passwordHash: 'h' }, false],
])('rejects %s', async (_, user, ok) => {
  users.findByEmail.mockResolvedValue(user);
  hasher.verify.mockResolvedValue(ok);
  await expect(auth.login('a@x.com', 'p')).rejects.toThrow(UnauthorizedException);
});`,
        },
        explanation: t('نفس الـ exception للحالتين بيمنع user enumeration، والـ test بيضمن ده.', 'The same exception for both cases prevents user enumeration, and the test locks that in.'),
      },
    ],
    interview: [
      {
        q: t('إزاي بتختبر service بتعتمد على TypeORM repository من غير DB؟', 'How do you unit-test a service that depends on a TypeORM repository without a DB?'),
        a: t('بسجّل provider بـ `getRepositoryToken(Entity)` و `useValue` فيه `jest.fn()` للـ methods المستخدمة بس، وبختبر الـ behaviour. بس الـ queries نفسها (relations، constraints) بتتختبر في integration tests على DB حقيقية لأن الـ mock مش بيثبت إن الـ SQL صح.', 'Register a provider with `getRepositoryToken(Entity)` and a `useValue` of `jest.fn()` for the methods used, then test behaviour. The queries themselves (relations, constraints) are covered by integration tests on a real DB, because a mock cannot prove the SQL is correct.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('الـ test بيفشل بـ "Nest can\'t resolve dependencies of the OrdersService (?, Logger)". تعمل إيه؟', 'A test fails with "Nest can\'t resolve dependencies of the OrdersService (?, Logger)". What do you do?'),
        a: t('الـ `?` في الـ index 0 يعني الـ dependency الأولى مش متسجلة في الـ testing module. أضيف mock ليها بنفس الـ token (class أو string token أو `getRepositoryToken`)، أو أستخدم `useMocker`. لو هي class، أتأكد إنها مش circular import بيخلي الـ type `undefined`.', 'The `?` at index 0 means the first dependency is not registered in the testing module. Add a mock with the same token (class, string token or `getRepositoryToken`) or use `useMocker`. If it is a class, check for a circular import making the type `undefined`.'),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['nestjs-testing-e2e', 'nestjs-dependency-injection', 'testing'],
    realWorld: [
      t('الـ CI بيشغّل الـ unit tests في كل PR في أقل من دقيقة.', 'CI runs unit tests on every PR in under a minute.'),
      t('اختبار الـ guards لوحدها بيمنع ثغرات صلاحيات قبل ما توصل production.', 'Testing guards in isolation catches authorisation bugs before production.'),
    ],
  },
];

export default lessons;
