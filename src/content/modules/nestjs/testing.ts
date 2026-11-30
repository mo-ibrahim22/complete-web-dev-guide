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
  // ───────────────────────────────────────────────────────────── 2. Integration & e2e
  {
    id: 'nestjs-testing-e2e',
    title: t('Integration و E2E Testing: Supertest و Testcontainers والـ Auth', 'Integration and E2E Testing: Supertest, Testcontainers and Auth'),
    summary: t(
      'إزاي تشغّل الـ app كله في الـ test، تختبر الـ endpoints بـ supertest، تستخدم PostgreSQL حقيقية بـ Testcontainers، وتختبر الـ authentication والـ authorization.',
      'How to boot the whole app in tests, hit endpoints with supertest, use a real PostgreSQL via Testcontainers, and test authentication and authorisation.',
    ),
    difficulty: 'advanced',
    minutes: 24,
    group: G,
    prerequisites: ['nestjs-testing-unit'],
    objectives: [
      t('تبني e2e test بـ `createNestApplication` و supertest', 'Build e2e tests with `createNestApplication` and supertest'),
      t('تطبّق نفس الـ global config (pipes، prefix) في الـ test', 'Apply the same global config (pipes, prefix) in tests'),
      t('تشغّل DB حقيقية معزولة بـ Testcontainers وتنظفها بين الـ tests', 'Run an isolated real DB with Testcontainers and clean it between tests'),
      t('تختبر flows الـ auth: 401 و 403 و refresh', 'Test auth flows: 401, 403 and refresh'),
    ],
    sections: [
      sec('setup', t('أول E2E Test', 'A first e2e test'), [
        p(
          "الـ e2e test بيبني الـ `AppModule` الحقيقي وبيشغّل HTTP server حقيقي (من غير port — supertest بيستخدم `app.getHttpServer()` مباشرة). المشكلة الكلاسيكية: الإعدادات اللي في `main.ts` (`useGlobalPipes`، `setGlobalPrefix`، `enableVersioning`) **مش** بتتطبق لوحدها. الحل: حطها في function مشتركة.",
          "An e2e test builds the real `AppModule` and starts a real HTTP server (no port needed — supertest uses `app.getHttpServer()` directly). The classic trap: settings in `main.ts` (`useGlobalPipes`, `setGlobalPrefix`, `enableVersioning`) are **not** applied automatically. The fix: put them in a shared function.",
        ),
        code('typescript', `
          // src/setup-app.ts
          export function setupApp(app: INestApplication) {
            app.setGlobalPrefix('api');
            app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
            app.enableShutdownHooks();
            return app;
          }
          // main.ts:  const app = setupApp(await NestFactory.create(AppModule)); await app.listen(3000);
        `, {
          notes: [[1, 'أو الأحسن: سجّل الـ pipe كـ `APP_PIPE` provider في الـ AppModule، فيتطبق تلقائياً في الـ tests.', 'Even better: register the pipe as an `APP_PIPE` provider in AppModule so it applies automatically in tests.']],
        }),
        code('typescript', `
          // test/tasks.e2e-spec.ts
          import request from 'supertest';

          describe('Tasks (e2e)', () => {
            let app: INestApplication;

            beforeAll(async () => {
              const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
                .overrideProvider(MailService).useValue({ send: jest.fn() })
                .compile();
              app = setupApp(moduleRef.createNestApplication());
              await app.init();
            });

            afterAll(() => app.close());

            it('POST /api/tasks validates the body', () =>
              request(app.getHttpServer())
                .post('/api/tasks')
                .send({ title: '', hacker: true })
                .expect(400)
                .expect(({ body }) => {
                  expect(body.message).toEqual(expect.arrayContaining([
                    'title should not be empty',
                    'property hacker should not exist',
                  ]));
                }));
          });
        `, {
          notes: [
            [9, 'بنبدّل الخدمات الخارجية (mail، payment gateway) بس — الباقي حقيقي.', 'Only external services (mail, payment gateway) are replaced — everything else is real.'],
            [12, '`init()` بيشغّل الـ lifecycle hooks ويسجّل الـ routes من غير `listen`.', '`init()` runs lifecycle hooks and registers routes without `listen`.'],
            [15, 'من غير `close()` Jest بيفضل مستني الـ DB connections: "Jest did not exit".', 'Without `close()` Jest hangs on open DB connections: "Jest did not exit".'],
          ],
          output: `PASS test/tasks.e2e-spec.ts
  Tasks (e2e)
    ✓ POST /api/tasks validates the body (38 ms)`,
        }),
      ]),
      sec('db', t('DB حقيقية بـ Testcontainers', 'A real DB with Testcontainers'), [
        p(
          "الـ mocks مش بتكشف أخطاء الـ SQL ولا الـ constraints ولا الـ migrations. Testcontainers بيشغّل Postgres في Docker container لكل test run، وبيدّيك connection string. مفيش «شغالة عندي ومش شغالة في CI».",
          "Mocks do not catch SQL errors, constraint violations or migration issues. Testcontainers starts Postgres in a Docker container per test run and hands you the connection string. No more \"works on my machine but not in CI\".",
        ),
        code('typescript', `
          // test/global-setup.ts  (jest "globalSetup")
          import { PostgreSqlContainer } from '@testcontainers/postgresql';

          export default async () => {
            const pg = await new PostgreSqlContainer('postgres:17-alpine').start();
            process.env.DATABASE_URL = pg.getConnectionUri();
            (globalThis as any).__PG__ = pg;
          };

          // test/global-teardown.ts
          export default async () => { await (globalThis as any).__PG__?.stop(); };
        `, {
          title: t('تشغيل Postgres مرة واحدة لكل الـ suite', 'Start Postgres once per suite'),
          notes: [[5, 'نفس الـ major version اللي في production عشان الـ behaviour يطابق.', 'Same major version as production so behaviour matches.']],
        }),
        code('typescript', `
          // test/utils/db.ts
          export async function resetDb(app: INestApplication) {
            const ds = app.get(DataSource);
            const tables = ds.entityMetadatas.map((m) => \`"\${m.tableName}"\`).join(', ');
            await ds.query(\`TRUNCATE \${tables} RESTART IDENTITY CASCADE\`);
          }

          // in the spec
          beforeAll(async () => {
            // ... createNestApplication, init
            await app.get(DataSource).runMigrations(); // test the real migrations
          });
          beforeEach(() => resetDb(app));
        `, {
          notes: [
            [5, '`TRUNCATE ... CASCADE` أسرع بكتير من `DELETE` ومن إعادة إنشاء الـ schema.', '`TRUNCATE ... CASCADE` is much faster than `DELETE` or recreating the schema.'],
            [11, 'تشغيل الـ migrations بدل `synchronize: true` بيختبر الـ migrations نفسها.', 'Running migrations instead of `synchronize: true` tests the migrations themselves.'],
          ],
        }),
        table(
          [t('الاستراتيجية', 'Strategy'), t('السرعة', 'Speed'), t('العزل', 'Isolation'), t('ملاحظة', 'Note')],
          [t('TRUNCATE قبل كل test', 'TRUNCATE before each test'), t('كويسة', 'Good'), t('كامل', 'Full'), t('الأبسط والأكثر أماناً', 'Simplest and safest')],
          [t('transaction + rollback لكل test', 'Transaction + rollback per test'), t('الأسرع', 'Fastest'), t('كامل', 'Full'), t('صعب لو الكود بيفتح transactions لوحده', 'Hard if code opens its own transactions')],
          [t('DB منفصلة لكل Jest worker', 'Separate DB per Jest worker'), t('عالية بالتوازي', 'High in parallel'), t('كامل', 'Full'), t('استخدم `JEST_WORKER_ID` في اسم الـ DB', 'Use `JEST_WORKER_ID` in the DB name')],
          ['SQLite in-memory', t('سريعة', 'Fast'), t('كامل', 'Full'), t('مش زي Postgres — بتخبي bugs', 'Not Postgres — hides bugs')],
        ),
      ]),
      sec('auth', t('اختبار الـ Auth', 'Testing auth'), [
        code('typescript', `
          async function loginAs(app: INestApplication, role: 'admin' | 'customer') {
            const email = \`\${role}-\${Date.now()}@test.local\`;
            await app.get(UsersService).createWithRole({ email, password: 'Passw0rd!' }, role);
            const res = await request(app.getHttpServer())
              .post('/api/auth/login').send({ email, password: 'Passw0rd!' }).expect(200);
            return res.body.accessToken as string;
          }

          it('401 without a token', () =>
            request(app.getHttpServer()).get('/api/admin/users').expect(401));

          it('403 for a customer', async () => {
            const token = await loginAs(app, 'customer');
            await request(app.getHttpServer()).get('/api/admin/users').auth(token, { type: 'bearer' }).expect(403);
          });

          it('200 for an admin', async () => {
            const token = await loginAs(app, 'admin');
            await request(app.getHttpServer()).get('/api/admin/users').auth(token, { type: 'bearer' }).expect(200);
          });

          it('rotates the refresh token and rejects reuse', async () => {
            const agent = request.agent(app.getHttpServer()); // keeps cookies
            await agent.post('/api/auth/login').send({ email: 'a@test.local', password: 'Passw0rd!' });
            const first = await agent.post('/api/auth/refresh').expect(200);
            const oldCookie = first.headers['set-cookie'];
            await agent.post('/api/auth/refresh').expect(200);
            await request(app.getHttpServer()).post('/api/auth/refresh').set('Cookie', oldCookie).expect(401);
          });
        `, {
          notes: [
            [1, 'بنعمل login حقيقي بدل ما نزوّر JWT — كده بنختبر الـ strategy والـ guard فعلاً.', 'We log in for real instead of forging a JWT — this actually exercises the strategy and guard.'],
            [22, '`request.agent` بيحفظ الـ cookies بين الـ requests زي المتصفح.', '`request.agent` keeps cookies across requests like a browser.'],
            [27, 'reuse detection: الـ refresh token القديم لازم يترفض بعد الـ rotation.', 'Reuse detection: the old refresh token must be rejected after rotation.'],
          ],
        }),
        tip(
          "اختبر الـ 401 و 403 لكل endpoint حساس في table-driven test (`it.each`) — أرخص حماية ضد إن حد ينسى `@UseGuards` على route جديد.",
          "Test 401 and 403 for every sensitive endpoint in a table-driven test (`it.each`) — the cheapest protection against someone forgetting `@UseGuards` on a new route.",
        ),
      ]),
      sec('practices', t('أفضل ممارسات وأخطاء شائعة', 'Best practices and common mistakes'), [
        ul(
          ["شغّل الـ e2e بـ `--runInBand` أو DB لكل worker — الـ tests المتوازية على نفس الـ DB بتتداخل.", "Run e2e with `--runInBand` or one DB per worker — parallel tests on one DB interfere."],
          ["استخدم factories (`makeUser({ role: 'admin' })`) بدل JSON fixtures طويلة.", "Use factories (`makeUser({ role: 'admin' })`) instead of long JSON fixtures."],
          ["الوقت: استخدم `jest.useFakeTimers()` أو inject `Clock` provider بدل `Date.now()` المباشر.", "Time: use `jest.useFakeTimers()` or inject a `Clock` provider instead of calling `Date.now()` directly."],
          ["الـ queues: في الـ e2e إما تبدّل الـ producer بـ mock وتتأكد إن الـ job اتضاف، أو تشغّل Redis container وتستنى الـ job يخلص.", "Queues: in e2e either replace the producer with a mock and assert the job was added, or run a Redis container and wait for the job to finish."],
        ),
        mistake(
          "`synchronize: true` في الـ tests: الـ schema بيتعمل من الـ entities مش من الـ migrations، فـ migration بايظة بتعدي الـ CI وتقع في production.",
          "`synchronize: true` in tests: the schema is built from entities, not migrations, so a broken migration passes CI and fails in production.",
        ),
        best(
          "خلي الـ CI يشغّل: lint → unit → e2e (بـ Testcontainers أو service containers في GitHub Actions) → build. والـ coverage مقياس مساعد مش هدف.",
          "Have CI run: lint → unit → e2e (via Testcontainers or GitHub Actions service containers) → build. Treat coverage as a signal, not a goal.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه الـ ValidationPipe مش شغال في الـ e2e test رغم إنه شغال في الـ app؟', 'Why does ValidationPipe not run in an e2e test although it works in the app?'),
        options: [t('supertest بيمنعه', 'supertest blocks it'), t('اتسجل بـ `useGlobalPipes` في `main.ts` والـ test مش بيشغّل `main.ts`', 'It was registered with `useGlobalPipes` in `main.ts`, which tests do not run'), t('Jest مش بيدعم decorators', 'Jest lacks decorators'), t('لازم port', 'A port is required')],
        answer: 1,
        explanation: t('استخدم `setupApp()` مشتركة أو `APP_PIPE`.', 'Use a shared `setupApp()` or `APP_PIPE`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أحسن طريقة لاختبار migrations؟', 'Best way to test migrations?'),
        options: ['synchronize: true', t('تشغيلها على Postgres حقيقية في الـ tests', 'Run them on real Postgres in tests'), 'SQLite', t('يدوي', 'Manually')],
        answer: 1,
        explanation: t('استخدم Testcontainers + `runMigrations()`.', 'Testcontainers + `runMigrations()`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`request.agent(server)` بيفيد في إيه؟', 'What is `request.agent(server)` useful for?'),
        options: [t('السرعة', 'Speed'), t('حفظ الـ cookies بين الـ requests', 'Keeping cookies across requests'), t('mock للـ DB', 'Mocking the DB'), t('التوازي', 'Parallelism')],
        answer: 1,
        explanation: t('مفيد لـ sessions و refresh tokens في cookies.', 'Useful for sessions and refresh tokens stored in cookies.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('حماية كل الـ admin routes', 'Guard every admin route'),
        difficulty: 'advanced',
        requirements: [
          t('`it.each` على list من `[method, path]` لكل الـ admin endpoints', '`it.each` over a list of `[method, path]` for every admin endpoint'),
          t('تتأكد من 401 بدون token و 403 بـ customer token', 'Assert 401 without a token and 403 with a customer token'),
        ],
        solution: {
          lang: 'typescript',
          code: `const adminRoutes: [string, string][] = [
  ['get', '/api/admin/users'],
  ['delete', '/api/admin/users/1'],
  ['patch', '/api/admin/settings'],
];

describe.each(adminRoutes)('%s %s', (method, path) => {
  it('401 anonymous', () => (request(app.getHttpServer()) as any)[method](path).expect(401));
  it('403 customer', async () => {
    const token = await loginAs(app, 'customer');
    await (request(app.getHttpServer()) as any)[method](path).auth(token, { type: 'bearer' }).expect(403);
  });
});`,
        },
        explanation: t('أي route admin جديد بيتضاف للـ list، والـ test بيكشف لو الـ guard اتنسى.', 'Every new admin route is added to the list, and the test catches a forgotten guard.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين integration و e2e test في Nest؟ وإزاي تختار DB للـ tests؟', 'Difference between integration and e2e tests in Nest, and how do you choose a test DB?'),
        a: t('الـ integration بيختبر module أو مجموعة providers مع dependencies حقيقية (DB) من غير HTTP. الـ e2e بيشغّل الـ app كله ويضرب HTTP بـ supertest. للـ DB: نفس الـ engine والـ version بتاع production عبر Testcontainers، مع migrations حقيقية و TRUNCATE بين الـ tests. SQLite بتخبي فروق (JSONB، locking، case sensitivity).', 'Integration tests exercise a module or providers with real dependencies (DB) without HTTP. E2E tests boot the whole app and hit HTTP with supertest. For the DB: the same engine and version as production via Testcontainers, with real migrations and TRUNCATE between tests. SQLite hides differences (JSONB, locking, case sensitivity).'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('الـ e2e tests بتعدي لوحدها وبتفشل مع بعض. ليه؟', 'E2E tests pass individually but fail together. Why?'),
        a: t('state مشترك: DB مش بتتنضف، tests متوازية على نفس الـ DB، singletons فيها cache، أو mocks مش بتتعمل reset. الحل: reset في `beforeEach`، `--runInBand` أو DB لكل worker، `jest.clearAllMocks()`، وبيانات unique (emails بـ timestamp).', 'Shared state: the DB is not cleaned, parallel tests share one DB, singletons hold cache, or mocks are not reset. Fix: reset in `beforeEach`, `--runInBand` or a DB per worker, `jest.clearAllMocks()`, and unique data (timestamped emails).'),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['nestjs-testing-unit', 'nestjs-deploy-observability', 'testing'],
    realWorld: [
      t('GitHub Actions بيشغّل Testcontainers على `ubuntu-latest` من غير إعداد إضافي.', 'GitHub Actions runs Testcontainers on `ubuntu-latest` with no extra setup.'),
      t('اختبارات الـ 401/403 بتتعمل gate إجباري قبل الـ merge في فرق الـ fintech.', 'Fintech teams make 401/403 tests a mandatory gate before merge.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 3. Async boundaries
  {
    id: 'nestjs-testing-async-boundaries',
    title: t('اختبار الـ WebSockets والـ Queues والـ Microservices + Test data و CI', 'Testing WebSockets, Queues and Microservices + Test Data and CI'),
    summary: t(
      'إزاي تختبر الحاجات اللي مش HTTP: Socket.IO gateways بـ client حقيقي، BullMQ processors من غير ومع Redis، `@MessagePattern` handlers و ClientProxy، test data factories، fake timers، وتنظيم الـ tests في CI.',
      'How to test what is not HTTP: Socket.IO gateways with a real client, BullMQ processors with and without Redis, `@MessagePattern` handlers and ClientProxy, test-data factories, fake timers, and organizing tests in CI.',
    ),
    difficulty: 'advanced',
    minutes: 21,
    group: G,
    prerequisites: ['nestjs-testing-unit', 'nestjs-testing-e2e'],
    objectives: [
      t('تختبر gateway end-to-end بـ `socket.io-client`', 'Test a gateway end-to-end with `socket.io-client`'),
      t('تفصل logic الـ processor عشان يتختبر unit، وتعمل integration test مع Redis', 'Separate processor logic for unit tests, and integration-test with Redis'),
      t('تختبر microservice handlers والـ gateway اللي بيكلمها', 'Test microservice handlers and the gateway that calls them'),
      t('تبني test data factories و CI pipeline سريع وموثوق', 'Build test-data factories and a fast, reliable CI pipeline'),
    ],
    sections: [
      sec('gateway', t('اختبار WebSocket gateway', 'Testing a WebSocket gateway'), [
        p(
          "الـ gateway فيه جزئين: logic (تتختبر unit زي أي class بـ fake socket)، و wiring (الـ auth في الـ handshake، الـ rooms، الـ events). الجزء التاني محتاج app حقيقي على port وـ client حقيقي.",
          "A gateway has two parts: logic (unit-testable like any class with a fake socket) and wiring (handshake auth, rooms, events). The second part needs a real app on a port and a real client.",
        ),
        code('typescript', `
          describe('ChatGateway (e2e)', () => {
            let app: INestApplication;
            let url: string;
            const sockets: Socket[] = [];

            beforeAll(async () => {
              const mod = await Test.createTestingModule({ imports: [AppModule] })
                .overrideProvider(MembersService).useValue({ conversationIdsOf: async () => ['c1'], isMember: async (c: string) => c === 'c1' })
                .compile();
              app = mod.createNestApplication();
              await app.listen(0);                                   // random free port
              url = (await app.getUrl()).replace('[::1]', 'localhost');
            });
            afterEach(() => sockets.splice(0).forEach((s) => s.disconnect()));
            afterAll(() => app.close());

            const connect = (token: string) => new Promise<Socket>((resolve, reject) => {
              const s = io(\`\${url}/chat\`, { auth: { token }, transports: ['websocket'], forceNew: true });
              sockets.push(s);
              s.on('connect', () => resolve(s));
              s.on('disconnect', () => reject(new Error('rejected')));
            });

            it('rejects a bad token', async () => {
              await expect(connect('nope')).rejects.toThrow('rejected');
            });

            it('broadcasts a message to other members', async () => {
              const [alice, bob] = await Promise.all([connect(tokenFor('alice')), connect(tokenFor('bob'))]);
              const received = new Promise((r) => bob.once('message:new', r));
              const ack = await alice.emitWithAck('message:send', { conversationId: 'c1', clientMsgId: randomUUID(), body: 'hi' });
              expect(ack).toMatchObject({ ok: true });
              await expect(received).resolves.toMatchObject({ body: 'hi' });
            });

            it('refuses to send into a foreign conversation', async () => {
              const alice = await connect(tokenFor('alice'));
              const err = new Promise((r) => alice.once('exception', r));
              alice.emit('message:send', { conversationId: 'c2', clientMsgId: randomUUID(), body: 'x' });
              await expect(err).resolves.toMatchObject({ message: 'Forbidden' });
            });
          });
        `, {
          notes: [
            [11, '`listen(0)` بيختار port فاضي — مهم لما الـ tests بتشتغل parallel.', '`listen(0)` picks a free port — important when tests run in parallel.'],
            [18, '`forceNew` و `transports: [\'websocket\']` بيمنعوا reuse للـ connection والـ polling fallback اللي بيبطّأ الـ tests.', '`forceNew` and `transports: [\'websocket\']` avoid connection reuse and the slow polling fallback.'],
            [29, 'بنسجّل الـ listener **قبل** الـ emit — لو اتسجّل بعده ممكن الـ event يفوت (race).', 'Register the listener **before** emitting — registering after can miss the event (race).'],
            [30, '`emitWithAck` (Socket.IO 4.6+) بيرجّع Promise بالـ acknowledgement.', '`emitWithAck` (Socket.IO 4.6+) returns a Promise of the acknowledgement.'],
            [38, 'الـ `WsException` بيوصل للـ client كـ event اسمه `exception` بالـ default.', 'A `WsException` reaches the client as an `exception` event by default.'],
          ],
        }),
      ]),
      sec('queues', t('اختبار BullMQ processors', 'Testing BullMQ processors'), [
        p(
          "أسهل طريقة: خلي الـ processor رفيع، والـ logic في service عادي. الـ service بيتختبر unit، والـ processor نفسه بتختبره بـ fake `Job` object. والـ integration (retries و backoff الحقيقيين) مع Redis في Testcontainers.",
          "The easiest approach: keep the processor thin with logic in a regular service. Unit-test the service, test the processor with a fake `Job` object, and run integration (real retries and backoff) against Redis in Testcontainers.",
        ),
        code('typescript', `
          describe('UploadProcessor', () => {
            const uploads = { get: jest.fn(), setStatus: jest.fn(), fail: jest.fn(), ready: jest.fn() };
            const storage = { readRange: jest.fn(), getBuffer: jest.fn(), put: jest.fn() };
            let processor: UploadProcessor;

            beforeEach(async () => {
              const mod = await Test.createTestingModule({
                providers: [
                  UploadProcessor,
                  { provide: UploadsRepo, useValue: uploads },
                  { provide: StorageService, useValue: storage },
                  { provide: CsvImporter, useValue: { import: jest.fn() } },
                ],
              }).compile();
              processor = mod.get(UploadProcessor);
            });

            const fakeJob = (data: object) => ({ data, attemptsMade: 0, opts: { attempts: 3 }, updateProgress: jest.fn() }) as unknown as Job;

            it('fails without retry when the bytes are not a JPEG', async () => {
              uploads.get.mockResolvedValue({ id: 'u1', key: 'raw/u1', contentType: 'image/jpeg' });
              storage.readRange.mockResolvedValue(Buffer.from('hello, I am a text file'));
              await expect(processor.process(fakeJob({ uploadId: 'u1' }))).rejects.toBeInstanceOf(UnrecoverableError);
              expect(uploads.fail).toHaveBeenCalledWith('u1', expect.stringContaining('does not match'));
            });
          });
        `, {
          notes: [
            [7, 'الـ processor بيتعمل compile من غير `BullModule` — مش محتاج Redis للـ unit test.', 'The processor compiles without `BullModule` — no Redis needed for the unit test.'],
            [18, 'الـ fake Job فيه بس الـ fields اللي الـ processor بيستخدمها.', 'The fake Job contains only the fields the processor uses.'],
          ],
        }),
        code('typescript', `
          // integration: real Redis, real worker, assert on retries
          let redis: StartedRedisContainer;
          beforeAll(async () => { redis = await new RedisContainer('redis:7-alpine').start(); });

          it('retries a transient failure then succeeds', async () => {
            const queue = new Queue('t', { connection: { url: redis.getConnectionUrl() } });
            let calls = 0;
            const worker = new Worker('t', async () => { if (++calls < 3) throw new Error('timeout'); return 'ok'; },
              { connection: { url: redis.getConnectionUrl() } });
            const events = new QueueEvents('t', { connection: { url: redis.getConnectionUrl() } });

            const job = await queue.add('x', {}, { attempts: 5, backoff: { type: 'fixed', delay: 10 } });
            await expect(job.waitUntilFinished(events, 5000)).resolves.toBe('ok');
            expect(calls).toBe(3);
            await Promise.all([worker.close(), queue.close(), events.close()]);
          });
        `, {
          title: t('Integration مع Redis', 'Integration with Redis'),
          notes: [
            [13, '`waitUntilFinished` بيستنى completion أو بيرمي لو الـ job فشلت نهائياً.', '`waitUntilFinished` awaits completion or throws if the job finally fails.'],
          ],
        }),
        tip(
          "في الـ e2e tests للـ HTTP مش محتاج تشغّل الـ workers: اعمل `overrideProvider(getQueueToken('emails')).useValue({ add: jest.fn() })` واتأكد إن الـ job اتضافت بالـ data الصح.",
          "In HTTP e2e tests you need not run workers: `overrideProvider(getQueueToken('emails')).useValue({ add: jest.fn() })` and assert the job was added with the right data.",
        ),
      ]),
      sec('microservices', t('اختبار الـ Microservices', 'Testing microservices'), [
        code('typescript', `
          // 1) The handler is just a controller method -> unit test directly
          it('reserves stock on order.created', async () => {
            const inventory = { reserve: jest.fn() };
            const inbox = { once: jest.fn((_id: string, fn: () => Promise<void>) => fn()) };
            const ctrl = new InventoryController(inventory as any, inbox as any);
            const ctx = { getChannelRef: () => ({ ack: jest.fn(), nack: jest.fn() }), getMessage: () => ({ fields: {} }) } as any;
            await ctrl.onOrderCreated(envelope({ orderId: 'o1', items: [] }), ctx);
            expect(inventory.reserve).toHaveBeenCalled();
          });

          // 2) The gateway: mock the ClientProxy with RxJS observables
          const ordersClient = { send: jest.fn() };
          const mod = await Test.createTestingModule({ imports: [GatewayModule] })
            .overrideProvider('ORDERS').useValue(ordersClient).compile();

          it('maps an RPC timeout to 504', async () => {
            ordersClient.send.mockReturnValue(NEVER);                // never emits -> timeout() fires
            await request(app.getHttpServer()).get('/orders/' + randomUUID()).set(auth).expect(504);
          });

          it('returns order when the service replies', async () => {
            ordersClient.send.mockReturnValue(of({ id: 'o1', items: [] }));
            await request(app.getHttpServer()).get('/orders/o1').set(auth).expect(200);
          });
        `, {
          notes: [
            [18, '`NEVER` observable بيحاكي service مش بيرد — بيختبر الـ `timeout()` والـ error mapping.', 'The `NEVER` observable simulates an unresponsive service — testing `timeout()` and error mapping.'],
            [23, '`of(value)` بيحاكي رد ناجح.', '`of(value)` simulates a successful reply.'],
          ],
        }),
        info(
          "للـ contract بين services استخدم consumer-driven contract tests (Pact): الـ consumer بيكتب الـ shape المتوقع، والـ producer بيتحقق منه في الـ CI بتاعه. ده بيمسك breaking changes قبل الـ deploy من غير ما تشغّل كل الـ services.",
          "For contracts between services use consumer-driven contract tests (Pact): the consumer records the expected shape, and the producer verifies it in its CI. This catches breaking changes before deploy without running every service.",
        ),
      ]),
      sec('data-time', t('Test data factories و fake timers', 'Test-data factories and fake timers'), [
        code('typescript', `
          // test/factories.ts
          let seq = 0;
          export const buildUser = (over: Partial<User> = {}): User => ({
            id: randomUUID(),
            email: \`user\${++seq}@test.local\`,
            name: 'Test User',
            role: 'member',
            createdAt: new Date('2025-01-01T00:00:00Z'),
            ...over,
          } as User);

          export const createUser = (ds: DataSource, over: Partial<User> = {}) =>
            ds.getRepository(User).save(buildUser(over));

          // usage
          const admin = await createUser(ds, { role: 'admin' });
        `, {
          notes: [
            [5, 'emails فريدة بـ counter عشان الـ unique constraints ماتفشلش الـ tests.', 'Unique emails via a counter so unique constraints do not fail tests.'],
            [12, '`build` من غير DB للـ unit tests، و `create` بيحفظ للـ integration — نفس الـ defaults.', '`build` without a DB for unit tests, `create` persists for integration — same defaults.'],
          ],
        }),
        code('typescript', `
          it('expires refresh tokens after 30 days', () => {
            jest.useFakeTimers().setSystemTime(new Date('2025-03-01T00:00:00Z'));
            const token = service.issueRefresh('u1');
            jest.setSystemTime(new Date('2025-03-31T00:00:01Z'));
            expect(service.isExpired(token)).toBe(true);
            jest.useRealTimers();
          });
        `, { title: t('الوقت كـ dependency', 'Time as a dependency') }),
        best(
          "الأنضف من fake timers إنك تحقن `Clock` provider (`{ now(): Date }`) — كده الـ tests بتتحكم في الوقت من غير ما تأثر على timers الـ libraries.",
          "Cleaner than fake timers is injecting a `Clock` provider (`{ now(): Date }`) — tests then control time without affecting library timers.",
        ),
      ]),
      sec('ci', t('تنظيم الـ tests في CI', 'Organizing tests in CI'), [
        table(
          [t('الطبقة', 'Layer'), t('بتشتغل إمتى', 'Runs when'), t('الوقت المستهدف', 'Target time'), t('بتحتاج', 'Needs')],
          ['Unit', t('كل push، و pre-commit على الملفات المتغيرة', 'Every push, and pre-commit on changed files'), t('< 30 ثانية', '< 30s'), t('ولا حاجة', 'Nothing')],
          ['Integration', t('كل PR', 'Every PR'), t('< 3 دقايق', '< 3 min'), t('Testcontainers (Postgres/Redis)', 'Testcontainers (Postgres/Redis)')],
          ['E2E', t('كل PR (المسارات الحرجة)', 'Every PR (critical paths)'), t('< 5 دقايق', '< 5 min'), t('App كامل + containers', 'Full app + containers')],
          [t('Contract / load', 'Contract / load'), t('nightly أو قبل release', 'Nightly or pre-release'), t('حسب الحاجة', 'As needed'), t('Pact broker، k6', 'Pact broker, k6')],
        ),
        code('yaml', `
          # .github/workflows/test.yml
          jobs:
            test:
              runs-on: ubuntu-latest
              steps:
                - uses: actions/checkout@v4
                - uses: actions/setup-node@v4
                  with: { node-version: 22, cache: npm }
                - run: npm ci
                - run: npm run lint && npx tsc --noEmit
                - run: npm run test -- --ci --coverage
                - run: npm run test:e2e -- --ci --runInBand
        `, {
          notes: [
            [12, '`--runInBand` للـ e2e لو بيشاركوا DB واحدة؛ أو DB/schema لكل worker لو عايز parallel.', '`--runInBand` for e2e if they share one DB; or a DB/schema per worker for parallelism.'],
          ],
        }),
        mistake(
          "Flaky tests بسبب `setTimeout(500)` تستنى event. استنى الـ event نفسه بـ Promise (`once`) أو `waitUntilFinished` — مش وقت ثابت.",
          "Flaky tests caused by `setTimeout(500)` waiting for an event. Await the event itself via a Promise (`once`) or `waitUntilFinished` — not a fixed delay.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه `app.listen(0)` في اختبار الـ gateway؟', 'Why `app.listen(0)` in a gateway test?'),
        options: [t('أسرع', 'Faster'), t('الـ OS بيختار port فاضي فالـ tests المتوازية ماتتعارضش', 'The OS picks a free port so parallel tests do not clash'), t('بيقفل الـ HTTP', 'Disables HTTP'), t('مطلوب لـ Socket.IO', 'Required by Socket.IO')],
        answer: 1,
        explanation: t('port ثابت بيعمل `EADDRINUSE` لما suites تشتغل مع بعض.', 'A fixed port causes `EADDRINUSE` when suites run together.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي تحاكي microservice مش بيرد في test الـ gateway؟', 'How do you simulate an unresponsive microservice in a gateway test?'),
        options: [t('`of(null)`', '`of(null)`'), t('`NEVER` observable', 'The `NEVER` observable'), t('`throwError`', '`throwError`'), t('تقفل Redis', 'Stop Redis')],
        answer: 1,
        explanation: t('`NEVER` مابيبعتش أي قيمة فالـ `timeout()` بيشتغل.', '`NEVER` emits nothing, so `timeout()` fires.'),
        difficulty: 'advanced',
      },
      {
        q: t('ليه بنسجّل الـ listener قبل الـ emit في tests الـ sockets؟', 'Why register the listener before emitting in socket tests?'),
        options: [t('Style بس', 'Style only'), t('عشان مانفوّتش الـ event لو وصل بسرعة (race)', 'To avoid missing the event if it arrives quickly (race)'), t('Socket.IO بيطلب كده', 'Socket.IO requires it'), t('للـ coverage', 'For coverage')],
        answer: 1,
        explanation: t('الـ events مش بتتخزن؛ لو مفيش listener وقت الوصول بتضيع.', 'Events are not buffered; if no listener exists on arrival, they are lost.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اختبار الـ typing event', 'Test the typing event'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب e2e test: alice بتبعت `typing` في `c1` ← bob ياخد event فيه `userId` بتاع alice', 'Write an e2e test: alice emits `typing` in `c1` → bob receives an event with alice\'s `userId`'),
          t('واتأكد إن alice نفسها مابتاخدش الـ event', 'And verify alice herself does not receive it'),
        ],
        hints: [t('لإثبات إن event ماوصلش استنى فترة قصيرة بعد event تاني معروف إنه وصل', 'To prove an event did not arrive, wait briefly after another event known to arrive')],
        solution: {
          lang: 'typescript',
          code: `it('typing reaches others but not the sender', async () => {
  const [alice, bob] = await Promise.all([connect(tokenFor('alice')), connect(tokenFor('bob'))]);
  const selfSpy = jest.fn();
  alice.on('typing', selfSpy);
  const got = new Promise<any>((r) => bob.once('typing', r));
  alice.emit('typing', { conversationId: 'c1' });
  await expect(got).resolves.toMatchObject({ userId: 'alice', conversationId: 'c1' });
  await new Promise((r) => setTimeout(r, 50));    // small grace window for a wrongly-routed event
  expect(selfSpy).not.toHaveBeenCalled();
});`,
        },
        explanation: t('`socket.to(room)` بيستثني الـ sender؛ `server.to(room)` لأ — والـ test ده بيمسك الفرق.', '`socket.to(room)` excludes the sender; `server.to(room)` does not — this test catches the difference.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تختبر BullMQ processor؟', 'How do you test a BullMQ processor?'),
        a: t('Unit: compile الـ processor مع mocked dependencies من غير BullModule، ونادي `process()` بـ fake Job، وتأكد من السلوك (بما فيه `UnrecoverableError`). Integration: Redis في Testcontainers، Queue + Worker حقيقيين، و `waitUntilFinished` عشان تتأكد من الـ retries. وفي الـ HTTP e2e اعمل mock للـ queue وتأكد من `add`.', 'Unit: compile the processor with mocked dependencies and no BullModule, call `process()` with a fake Job, and assert behaviour (including `UnrecoverableError`). Integration: Redis in Testcontainers, a real Queue + Worker, and `waitUntilFinished` to verify retries. In HTTP e2e, mock the queue and assert on `add`.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('الـ e2e tests بتاعتك flaky. بتعمل إيه؟', 'Your e2e tests are flaky. What do you do?'),
        a: t('أدوّر على الأسباب المعتادة: sleeps ثابتة بدل انتظار events، state مشترك بين tests (DB مش بتتنضف، ترتيب)، ports ثابتة، وقت حقيقي (`Date.now`)، و connections مش بتتقفل (`app.close()`، sockets). الحل: انتظار صريح، isolation (transaction rollback أو truncate لكل test)، `listen(0)`، Clock injectable، و `--detectOpenHandles`.', 'Look for the usual causes: fixed sleeps instead of awaiting events, shared state between tests (uncleaned DB, ordering), fixed ports, real time (`Date.now`), and unclosed connections (`app.close()`, sockets). Fixes: explicit waits, isolation (transaction rollback or truncate per test), `listen(0)`, an injectable Clock, and `--detectOpenHandles`.'),
        level: 'advanced',
        kind: 'debugging',
      },
    ],
    related: ['nestjs-testing-unit', 'nestjs-testing-e2e', 'nestjs-realtime-gateways', 'nestjs-queues-bullmq', 'nestjs-microservices-transports', 'testing'],
    realWorld: [
      t('Chat و notifications بتتكسر في الـ edge cases (reconnect، room leave) — الـ socket e2e tests هي اللي بتمسكها.', 'Chat and notifications break on edge cases (reconnect, leaving rooms) — socket e2e tests catch them.'),
      t('Pact بيستخدم بكثرة في فرق الـ microservices عشان يقلل الحاجة لـ staging environment كامل.', 'Pact is widely used by microservice teams to reduce the need for a full staging environment.'),
    ],
  },
];

export default lessons;
