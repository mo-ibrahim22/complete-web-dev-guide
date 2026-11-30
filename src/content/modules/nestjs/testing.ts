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
];

export default lessons;
