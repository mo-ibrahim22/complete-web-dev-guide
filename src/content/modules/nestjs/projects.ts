import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('مشاريع عملية', 'Projects');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. Auth REST API
  {
    id: 'nestjs-project-auth-api',
    title: t('مشروع: Authentication REST API كامل', 'Project: A Complete Authentication REST API'),
    summary: t(
      'هنبني auth API production-grade: register، login، JWT access tokens، refresh tokens بـ rotation و reuse detection، logout، و protected routes — بـ TypeORM و PostgreSQL و tests.',
      'Build a production-grade auth API: register, login, JWT access tokens, rotating refresh tokens with reuse detection, logout and protected routes — with TypeORM, PostgreSQL and tests.',
    ),
    difficulty: 'intermediate',
    minutes: 25,
    group: G,
    prerequisites: ['nestjs-auth-jwt-refresh', 'nestjs-typeorm', 'nestjs-dtos-validationpipe'],
    objectives: [
      t('تحوّل requirements لـ modules و endpoints و DB schema', 'Turn requirements into modules, endpoints and a DB schema'),
      t('تطبّق refresh token rotation مع reuse detection بـ token families', 'Implement refresh-token rotation with reuse detection via token families'),
      t('تحمي الـ routes بـ global guard و `@Public()` decorator', 'Protect routes with a global guard and a `@Public()` decorator'),
      t('تكتب unit و e2e tests للـ flow كله', 'Write unit and e2e tests for the whole flow'),
    ],
    sections: [
      sec('requirements', t('الـ Requirements', 'Requirements'), [
        p(
          "بص، أغلب الـ backends بتبدأ بـ auth، وأغلب ثغرات الـ backends برضه بتيجي منه. عشان كده المشروع ده مش \"login بيرجع token\" وخلاص — ده API ممكن تحطه قدام mobile app و SPA بجد.",
          "Most backends start with auth, and most backend vulnerabilities come from it too. So this project is not just \"login returns a token\" — it is an API you could genuinely put in front of a mobile app and an SPA.",
        ),
        table(
          [t('Endpoint', 'Endpoint'), t('الوظيفة', 'Purpose'), t('محمي؟', 'Protected?')],
          ['POST /auth/register', t('إنشاء user + أول token pair', 'Create a user + first token pair'), t('لأ', 'No')],
          ['POST /auth/login', t('email + password ← tokens', 'email + password → tokens'), t('لأ (rate limited)', 'No (rate limited)')],
          ['POST /auth/refresh', t('refresh token ← pair جديد (rotation)', 'refresh token → new pair (rotation)'), t('بالـ refresh token', 'By refresh token')],
          ['POST /auth/logout', t('إلغاء الـ session الحالية', 'Revoke the current session'), t('أيوه', 'Yes')],
          ['POST /auth/logout-all', t('إلغاء كل الـ sessions', 'Revoke all sessions'), t('أيوه', 'Yes')],
          ['GET /users/me', t('بيانات الـ user الحالي', 'Current user profile'), t('أيوه', 'Yes')],
        ),
        h('Non-functional', 'Non-functional requirements'),
        ul(
          ["الباسوردات بـ argon2id، ومفيش plaintext في أي log.", "Passwords hashed with argon2id; no plaintext in any log."],
          ["الـ access token عمره 15 دقيقة، والـ refresh token 30 يوم ومتخزن hashed في الـ DB.", "Access token lives 15 minutes; refresh token 30 days and stored hashed in the DB."],
          ["لو refresh token قديم اتستخدم تاني (reuse) — نلغي الـ family كلها.", "If an old refresh token is replayed (reuse), revoke the whole family."],
          ["رسالة خطأ واحدة للـ login الغلط عشان مفيش user enumeration.", "One error message for bad logins to prevent user enumeration."],
          ["Rate limiting على `/auth/login` و `/auth/register`.", "Rate limiting on `/auth/login` and `/auth/register`."],
        ),
      ]),
      sec('architecture', t('الـ Architecture والـ Folder structure', 'Architecture and folder structure'), [
        diagram(`
          flowchart LR
            C["Client SPA / Mobile"] -->|"Bearer access"| G["Global JwtAuthGuard"]
            G --> UC["UsersController"]
            C -->|"refresh token"| AC["AuthController"]
            AC --> AS["AuthService"]
            AS --> US["UsersService"]
            AS --> TS["TokenService"]
            TS --> RT[("refresh_tokens")]
            US --> U[("users")]
            TS --> JWT["JwtService"]
        `, t('الـ AuthService بيعمل orchestration، والـ TokenService مسؤول عن الـ tokens بس', 'AuthService orchestrates; TokenService owns tokens only')),
        code('text', `
          src/
            main.ts
            app.module.ts
            config/
              auth.config.ts          # registerAs('auth', ...)
            common/
              decorators/public.decorator.ts
              decorators/current-user.decorator.ts
            users/
              users.module.ts
              user.entity.ts
              users.service.ts
              users.controller.ts
            auth/
              auth.module.ts
              auth.controller.ts
              auth.service.ts
              token.service.ts
              refresh-token.entity.ts
              password-hasher.ts
              guards/jwt-auth.guard.ts
              strategies/jwt.strategy.ts
              dto/register.dto.ts
              dto/login.dto.ts
              dto/refresh.dto.ts
          test/
            auth.e2e-spec.ts
        `, { title: t('Feature-based structure', 'Feature-based structure') }),
        p(
          "لاحظ إن `UsersModule` مش عارف حاجة عن الـ tokens، و `AuthModule` بيستورد `UsersModule` (مش العكس). كده مفيش circular dependency، و `UsersService` ممكن يتستخدم من admin module بعدين من غير ما يجر الـ auth معاه.",
          "Notice `UsersModule` knows nothing about tokens, and `AuthModule` imports `UsersModule` (not the other way round). That avoids circular dependencies, and `UsersService` can later be reused by an admin module without dragging auth along.",
        ),
      ]),
      sec('db', t('الـ DB design والـ Entities', 'DB design and entities'), [
        code('typescript', `
          @Entity('users')
          export class User {
            @PrimaryGeneratedColumn('uuid') id: string;

            @Index({ unique: true })
            @Column({ type: 'citext' })
            email: string;

            @Column({ select: false })
            passwordHash: string;

            @Column({ type: 'varchar', default: 'user' })
            role: 'user' | 'admin';

            @CreateDateColumn() createdAt: Date;
          }

          @Entity('refresh_tokens')
          @Index(['familyId'])
          export class RefreshToken {
            @PrimaryGeneratedColumn('uuid') id: string;          // = jti claim

            @ManyToOne(() => User, { onDelete: 'CASCADE' })
            user: User;
            @Column() userId: string;

            @Column('uuid') familyId: string;                    // one login = one family
            @Column() tokenHash: string;                         // sha256 of the raw token
            @Column({ type: 'timestamptz' }) expiresAt: Date;
            @Column({ type: 'timestamptz', nullable: true }) revokedAt: Date | null;
            @Column({ type: 'uuid', nullable: true }) replacedById: string | null;
            @Column({ nullable: true }) userAgent: string | null;
          }
        `, {
          notes: [
            [6, 'الـ `citext` في Postgres بيخلي الـ unique index case-insensitive، فـ `A@x.com` و `a@x.com` نفس الـ user.', '`citext` in Postgres makes the unique index case-insensitive, so `A@x.com` and `a@x.com` are the same user.'],
            [9, '`select: false` يعني الـ hash مش بيرجع في أي query إلا لو طلبته صراحة — حماية من leak بالغلط.', '`select: false` means the hash is never returned unless explicitly selected — protection against accidental leaks.'],
            [24, 'كل login بيبدأ family؛ كل refresh بيعمل token جديد في نفس الـ family.', 'Each login starts a family; each refresh creates a new token in the same family.'],
            [25, 'بنخزن hash بس: لو الـ DB اتسربت، الـ tokens مش قابلة للاستخدام.', 'Only a hash is stored: if the DB leaks, the tokens are unusable.'],
          ],
        }),
        tip(
          "الـ refresh token نفسه ممكن يبقى JWT فيه `sub` و `jti` و `fam`، أو random opaque string. الـ opaque أبسط وأأمن (مفيش حاجة تتفك)، بس هنا هنستخدم JWT عشان نقدر نرفض الـ tokens المنتهية من غير ما نلمس الـ DB.",
          "The refresh token itself can be a JWT carrying `sub`, `jti` and `fam`, or a random opaque string. Opaque is simpler and safer (nothing to decode), but here we use a JWT so expired tokens can be rejected without touching the DB.",
        ),
      ]),
      sec('dtos', t('الـ DTOs والـ Validation', 'DTOs and validation'), [
        code('typescript', `
          export class RegisterDto {
            @IsEmail()
            @Transform(({ value }) => String(value).trim().toLowerCase())
            email: string;

            @IsString()
            @MinLength(12)
            @MaxLength(128)
            password: string;
          }

          export class LoginDto extends PickType(RegisterDto, ['email'] as const) {
            @IsString() @MaxLength(128)
            password: string;               // no MinLength: old accounts may predate the rule
          }

          export class RefreshDto {
            @IsJWT()
            refreshToken: string;
          }

          // main.ts
          app.useGlobalPipes(new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
          }));
        `, {
          notes: [
            [8, 'الـ `MaxLength` مهم: argon2 على باسورد 1MB = DoS سهل.', '`MaxLength` matters: argon2 on a 1MB password is an easy DoS.'],
            [12, '`PickType` بيورث الـ validators والـ transform بتاعة `email`.', '`PickType` inherits the validators and transform of `email`.'],
            [26, '`whitelist` بيشيل أي field زي `role: \"admin\"` حد بعته في الـ register.', '`whitelist` strips a field like `role: \"admin\"` sent to register.'],
          ],
        }),
        mistake(
          "إنك تعمل `this.repo.save(dto)` مباشرة في الـ register. لو مفيش whitelist، حد يبعت `role: 'admin'` ويبقى admin. دايماً map الـ DTO لـ entity بإيدك.",
          "Calling `this.repo.save(dto)` directly in register. Without whitelisting, someone sends `role: 'admin'` and becomes an admin. Always map the DTO to an entity explicitly.",
        ),
      ]),
      sec('tokens', t('الـ TokenService: issue و rotate و reuse detection', 'TokenService: issue, rotate and reuse detection'), [
        diagram(`
          sequenceDiagram
            participant C as Client
            participant A as AuthController
            participant T as TokenService
            participant D as DB
            C->>A: POST /auth/refresh RT1
            A->>T: rotate RT1
            T->>D: find jti1
            alt revoked already
              T->>D: revoke whole family
              T-->>A: 401 reuse detected
            else valid
              T->>D: revoke jti1, insert jti2, replacedBy=jti2
              T-->>A: access2 + RT2
            end
            A-->>C: tokens
        `, t('الـ rotation: كل refresh token بيتستخدم مرة واحدة بس', 'Rotation: each refresh token is single-use')),
        code('typescript', `
          @Injectable()
          export class TokenService {
            constructor(
              private readonly jwt: JwtService,
              @InjectRepository(RefreshToken) private readonly repo: Repository<RefreshToken>,
              @Inject(authConfig.KEY) private readonly cfg: ConfigType<typeof authConfig>,
              private readonly dataSource: DataSource,
            ) {}

            async issuePair(user: Pick<User, 'id' | 'role'>, familyId = randomUUID(), ua?: string) {
              const jti = randomUUID();
              const refreshToken = await this.jwt.signAsync(
                { sub: user.id, fam: familyId },
                { jwtid: jti, secret: this.cfg.refreshSecret, expiresIn: '30d' },
              );
              await this.repo.insert({
                id: jti, userId: user.id, familyId, userAgent: ua ?? null,
                tokenHash: sha256(refreshToken),
                expiresAt: new Date(Date.now() + 30 * 864e5),
              });
              const accessToken = await this.jwt.signAsync(
                { sub: user.id, role: user.role },
                { secret: this.cfg.accessSecret, expiresIn: '15m' },
              );
              return { accessToken, refreshToken, jti };
            }

            async rotate(raw: string, ua?: string) {
              let payload: { sub: string; fam: string; jti: string };
              try {
                payload = await this.jwt.verifyAsync(raw, { secret: this.cfg.refreshSecret });
              } catch {
                throw new UnauthorizedException('Invalid refresh token');
              }

              return this.dataSource.transaction(async (em) => {
                const row = await em.findOne(RefreshToken, {
                  where: { id: payload.jti },
                  lock: { mode: 'pessimistic_write' },
                });
                if (!row || row.tokenHash !== sha256(raw)) throw new UnauthorizedException('Invalid refresh token');

                if (row.revokedAt) {
                  await em.update(RefreshToken, { familyId: row.familyId, revokedAt: IsNull() }, { revokedAt: new Date() });
                  throw new UnauthorizedException('Refresh token reuse detected');
                }

                const user = await em.findOneByOrFail(User, { id: row.userId });
                const next = await this.issuePair(user, row.familyId, ua);
                await em.update(RefreshToken, row.id, { revokedAt: new Date(), replacedById: next.jti });
                return next;
              });
            }

            revokeFamily(familyId: string) {
              return this.repo.update({ familyId, revokedAt: IsNull() }, { revokedAt: new Date() });
            }

            revokeAllForUser(userId: string) {
              return this.repo.update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
            }
          }

          const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
        `, {
          notes: [
            [6, 'الـ config typed بـ `registerAs` — شوف [[nestjs-config-module]].', 'Typed config via `registerAs` — see [[nestjs-config-module]].'],
            [11, 'الـ `jti` هو الـ primary key في الجدول، فالـ lookup بالـ index.', 'The `jti` is the table primary key, so lookup is an index hit.'],
            [38, 'الـ row lock بيمنع race: لو طلبين refresh وصلوا مع بعض، واحد بس يعدي.', 'The row lock prevents a race: if two refresh requests arrive together, only one wins.'],
            [43, 'token متلغي اتستخدم تاني = اتسرق غالباً. نلغي الـ family كلها فالحرامي والـ user الاتنين يتطردوا.', 'A revoked token used again = likely stolen. Revoke the whole family so both attacker and user are logged out.'],
          ],
        }),
        warn(
          "في `issuePair` جوه الـ transaction احنا بنستخدم `this.repo` مش `em` — في كود حقيقي مرّر الـ `EntityManager` للـ insert عشان يبقى جوه نفس الـ transaction. سيبناها هنا للتبسيط، وده بالظبط نوع الـ bug اللي الـ integration test على Postgres حقيقي بيمسكه.",
          "Inside the transaction, `issuePair` uses `this.repo`, not `em` — in real code pass the `EntityManager` through so the insert joins the same transaction. We kept it simple here, and it is exactly the kind of bug an integration test on real Postgres catches.",
        ),
      ]),
      sec('service-controller', t('الـ AuthService والـ Controller والـ Guards', 'AuthService, controller and guards'), [
        code('typescript', `
          @Injectable()
          export class AuthService {
            constructor(
              private readonly users: UsersService,
              private readonly hasher: PasswordHasher,
              private readonly tokens: TokenService,
            ) {}

            async register(dto: RegisterDto, ua?: string) {
              const user = await this.users.create(dto.email, await this.hasher.hash(dto.password));
              return this.tokens.issuePair(user, undefined, ua);
            }

            async login(dto: LoginDto, ua?: string) {
              const user = await this.users.findByEmailWithHash(dto.email);
              const ok = await this.hasher.verify(user?.passwordHash ?? DUMMY_HASH, dto.password);
              if (!user || !ok) throw new UnauthorizedException('Invalid credentials');
              return this.tokens.issuePair(user, undefined, ua);
            }
          }

          @Controller('auth')
          export class AuthController {
            constructor(private readonly auth: AuthService, private readonly tokens: TokenService) {}

            @Public() @Throttle({ default: { limit: 5, ttl: 60_000 } })
            @Post('login') @HttpCode(200)
            async login(@Body() dto: LoginDto, @Headers('user-agent') ua?: string) {
              const { accessToken, refreshToken } = await this.auth.login(dto, ua);
              return { accessToken, refreshToken };
            }

            @Public() @Post('refresh') @HttpCode(200)
            async refresh(@Body() dto: RefreshDto, @Headers('user-agent') ua?: string) {
              const { accessToken, refreshToken } = await this.tokens.rotate(dto.refreshToken, ua);
              return { accessToken, refreshToken };
            }

            @Post('logout-all') @HttpCode(204)
            logoutAll(@CurrentUser('id') userId: string) {
              return this.tokens.revokeAllForUser(userId);
            }
          }

          // app.module.ts — every route is protected unless marked @Public()
          providers: [
            { provide: APP_GUARD, useClass: ThrottlerGuard },
            { provide: APP_GUARD, useClass: JwtAuthGuard },
          ]
        `, {
          notes: [
            [16, 'بنعمل verify حتى لو الـ user مش موجود (على dummy hash) عشان وقت الـ response يبقى واحد — مفيش timing leak.', 'We verify even when the user is missing (against a dummy hash) so response time is constant — no timing leak.'],
            [26, '`@Throttle` بيـ override الـ default limit للـ route دي بس.', '`@Throttle` overrides the default limit for this route only.'],
            [46, 'ترتيب الـ APP_GUARDs بيمشي بترتيب التسجيل: الـ throttler الأول، فالـ brute force بيتوقف قبل الـ JWT verify.', 'APP_GUARDs run in registration order: throttler first, so brute force is stopped before JWT verification.'],
          ],
        }),
        code('typescript', `
          export const IS_PUBLIC = 'isPublic';
          export const Public = () => SetMetadata(IS_PUBLIC, true);

          @Injectable()
          export class JwtAuthGuard extends AuthGuard('jwt') {
            constructor(private readonly reflector: Reflector) { super(); }

            canActivate(ctx: ExecutionContext) {
              const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
                ctx.getHandler(), ctx.getClass(),
              ]);
              return isPublic ? true : super.canActivate(ctx);
            }
          }
        `, { title: t('Secure-by-default guard', 'Secure-by-default guard') }),
        best(
          "خلي الـ default إن كل حاجة محمية، والـ public هو الاستثناء اللي بتكتبه صراحة. العكس (تفتكر تحط `@UseGuards` على كل route) بيخلي route جديدة تتنسي وتطلع مفتوحة.",
          "Make protection the default and public the explicit exception. The opposite (remembering `@UseGuards` on every route) means a new route eventually ships unprotected.",
        ),
      ]),
      sec('errors-testing', t('الـ Error handling والـ Testing', 'Error handling and testing'), [
        p(
          "الـ unique violation على الإيميل بييجي من Postgres كـ error code `23505`. بدل ما نعمل check-then-insert (فيه race)، بنعمل insert ونترجم الـ error في الـ `UsersService` لـ `ConflictException`.",
          "A unique violation on email comes from Postgres as error code `23505`. Instead of check-then-insert (which races), insert and translate the error to a `ConflictException` in `UsersService`.",
        ),
        code('typescript', `
          async create(email: string, passwordHash: string) {
            try {
              return await this.repo.save(this.repo.create({ email, passwordHash }));
            } catch (e) {
              if (e instanceof QueryFailedError && (e as any).driverError?.code === '23505') {
                throw new ConflictException('Email already registered');
              }
              throw e;
            }
          }
        `),
        code('typescript', `
          // test/auth.e2e-spec.ts (Postgres via Testcontainers, see nestjs-testing-e2e)
          it('rotates refresh tokens and detects reuse', async () => {
            const reg = await request(app.getHttpServer())
              .post('/auth/register').send({ email: 'a@x.com', password: 'correct-horse-battery' })
              .expect(201);
            const rt1 = reg.body.refreshToken;

            const r2 = await request(app.getHttpServer()).post('/auth/refresh').send({ refreshToken: rt1 }).expect(200);
            const rt2 = r2.body.refreshToken;

            // replay the old token -> family revoked
            await request(app.getHttpServer()).post('/auth/refresh').send({ refreshToken: rt1 }).expect(401);
            // and the new one is dead too
            await request(app.getHttpServer()).post('/auth/refresh').send({ refreshToken: rt2 }).expect(401);
          });

          it('does not reveal whether the email exists', async () => {
            const a = await request(app.getHttpServer()).post('/auth/login').send({ email: 'nobody@x.com', password: 'x' });
            const b = await request(app.getHttpServer()).post('/auth/login').send({ email: 'a@x.com', password: 'wrong' });
            expect(a.status).toBe(401);
            expect(a.body.message).toBe(b.body.message);
          });
        `, {
          output: `
            PASS test/auth.e2e-spec.ts
              ✓ rotates refresh tokens and detects reuse (412 ms)
              ✓ does not reveal whether the email exists (188 ms)
          `,
        }),
      ]),
      sec('security-deploy', t('الـ Security checklist والـ Deployment', 'Security checklist and deployment'), [
        ol(
          ["secrets منفصلة للـ access والـ refresh، جاية من env ومتحققة بـ Joi/zod وقت الـ boot.", "Separate secrets for access and refresh, from env and validated with Joi/zod at boot."],
          ["`helmet()` و CORS بـ allow-list، مش `*`.", "`helmet()` and CORS with an allow-list, not `*`."],
          ["لو الـ client متصفح: الـ refresh token في cookie `HttpOnly; Secure; SameSite=Strict; Path=/auth/refresh` بدل الـ body.", "For browser clients: refresh token in an `HttpOnly; Secure; SameSite=Strict; Path=/auth/refresh` cookie instead of the body."],
          ["cron يومي يمسح الـ refresh tokens المنتهية (`@nestjs/schedule`).", "A daily cron deletes expired refresh tokens (`@nestjs/schedule`)."],
          ["log لكل reuse detection كـ security event مع الـ userId والـ IP.", "Log every reuse detection as a security event with userId and IP."],
          ["الـ throttler storage في Redis لو عندك أكتر من instance، وإلا كل instance ليها عداد منفصل.", "Throttler storage in Redis when running more than one instance, otherwise each instance counts separately."],
        ),
        p(
          "الـ deployment نفسه: Docker multi-stage image، migrations بتتشغل كـ step منفصل قبل الـ rollout (مش `synchronize: true`)، و health check على `/health` — التفاصيل في [[nestjs-deploy-docker]].",
          "Deployment itself: a multi-stage Docker image, migrations run as a separate step before rollout (never `synchronize: true`), and a health check on `/health` — details in [[nestjs-deploy-docker]].",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنلغي الـ token family كلها لما refresh token متلغي يتستخدم تاني؟', 'Why revoke the whole token family when a revoked refresh token is reused?'),
        options: [
          t('عشان نوفر مساحة في الـ DB', 'To save DB space'),
          t('لأن مش عارفين مين الحرامي ومين الـ user، فنطرد الاتنين', 'Because we cannot tell attacker from user, so we log both out'),
          t('عشان الـ JWT انتهى', 'Because the JWT expired'),
          t('ده مطلوب في الـ JWT spec', 'The JWT spec requires it'),
        ],
        answer: 1,
        explanation: t('الـ reuse معناه إن نسختين من الـ token موجودين. إلغاء الـ family بيجبر الـ user الحقيقي يعمل login تاني والحرامي يخسر الـ session.', 'Reuse means two copies of the token exist. Revoking the family forces the real user to log in again and the attacker loses the session.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه بنعمل password verify على dummy hash لما الإيميل مش موجود؟', 'Why verify against a dummy hash when the email does not exist?'),
        options: [t('للـ caching', 'Caching'), t('عشان وقت الـ response يبقى ثابت ومفيش timing-based enumeration', 'So response time is constant and there is no timing-based enumeration'), t('عشان argon2 يسخن', 'To warm up argon2'), t('مش ضروري', 'It is unnecessary')],
        answer: 1,
        explanation: t('من غيرها، الإيميل الغلط بيرجع في 2ms والصح في 80ms — وده بيكشف الإيميلات المسجلة.', 'Without it, an unknown email returns in 2ms and a known one in 80ms — revealing registered emails.'),
        difficulty: 'advanced',
      },
      {
        q: t('إيه فايدة `@Column({ select: false })` على الـ passwordHash؟', 'What does `@Column({ select: false })` on passwordHash give you?'),
        options: [t('بيشفّر العمود', 'It encrypts the column'), t('مش بيرجع في الـ queries إلا لو اتطلب صراحة', 'It is omitted from queries unless explicitly selected'), t('بيمنع الـ update', 'It prevents updates'), t('بيعمل index', 'It creates an index')],
        answer: 1,
        explanation: t('حماية defense-in-depth ضد إنك ترجع الـ hash في response بالغلط.', 'Defense-in-depth against accidentally returning the hash in a response.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Sessions list endpoint', 'Sessions list endpoint'),
        difficulty: 'intermediate',
        requirements: [
          t('`GET /auth/sessions` يرجع الـ families النشطة للـ user (userAgent، آخر استخدام)', '`GET /auth/sessions` returns the user\'s active families (userAgent, last used)'),
          t('`DELETE /auth/sessions/:familyId` يلغي family — بشرط تكون بتاعة الـ user', '`DELETE /auth/sessions/:familyId` revokes a family — only if it belongs to the user'),
        ],
        hints: [t('الـ token النشط في كل family هو اللي `revokedAt IS NULL`', 'The active token in each family is the one with `revokedAt IS NULL`')],
        solution: {
          lang: 'typescript',
          code: `@Get('sessions')
listSessions(@CurrentUser('id') userId: string) {
  return this.repo.find({
    where: { userId, revokedAt: IsNull(), expiresAt: MoreThan(new Date()) },
    select: { familyId: true, userAgent: true, expiresAt: true },
  });
}

@Delete('sessions/:familyId') @HttpCode(204)
async revokeSession(@CurrentUser('id') userId: string, @Param('familyId', ParseUUIDPipe) familyId: string) {
  const res = await this.repo.update({ userId, familyId, revokedAt: IsNull() }, { revokedAt: new Date() });
  if (!res.affected) throw new NotFoundException();
}`,
        },
        explanation: t('الـ `userId` في الـ where clause هو الـ authorization check — من غيره أي user يقدر يلغي sessions غيره (IDOR).', 'Having `userId` in the where clause is the authorization check — without it any user could revoke others\' sessions (IDOR).'),
      },
    ],
    interview: [
      {
        q: t('اشرح refresh token rotation وليه أحسن من refresh token ثابت.', 'Explain refresh-token rotation and why it beats a static refresh token.'),
        a: t('كل refresh بيرجع refresh token جديد والقديم بيتلغي. لو token اتسرق واستخدمه الحرامي، الـ user الحقيقي لما يعمل refresh بالقديم هيبقى reuse، فنكشف السرقة ونلغي الـ family. الـ token الثابت المسروق بيفضل شغال 30 يوم من غير ما حد يحس.', 'Each refresh returns a new refresh token and revokes the old one. If a token is stolen and used, the real user\'s next refresh with the old one is a reuse, so theft is detected and the family revoked. A stolen static token keeps working for 30 days unnoticed.'),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه اللي يحصل لو الـ client عمل طلبين refresh مع بعض بالغلط؟', 'What happens if a client accidentally fires two refreshes at once?')],
      },
      {
        q: t('Access token اتسرق. تعمل إيه؟', 'An access token was stolen. What do you do?'),
        a: t('الـ JWT stateless فمش هقدر ألغيه قبل ما يخلص — عشان كده عمره قصير (15 دقيقة). أقدر ألغي الـ refresh families عشان ميتجددش، ولو محتاج إلغاء فوري أضيف `tokenVersion` على الـ user وأتحقق منه في الـ JwtStrategy (بـ cache)، أو denylist بالـ jti في Redis لحد ما يخلص.', 'A JWT is stateless, so it cannot be revoked before expiry — hence the short 15-minute lifetime. Revoke the refresh families so it cannot be renewed; for immediate revocation add a `tokenVersion` on the user checked in JwtStrategy (cached), or a Redis jti denylist until expiry.'),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-auth-jwt-refresh', 'nestjs-auth-rbac', 'nestjs-testing-e2e', 'nestjs-project-rbac', 'security'],
    realWorld: [
      t('ده نفس الـ pattern اللي Auth0 و Okta بيطبقوه تحت اسم "refresh token rotation with reuse detection".', 'This is the same pattern Auth0 and Okta ship as "refresh token rotation with reuse detection".'),
      t('شاشة "الأجهزة المتصلة" في أي app بنكي بتتبني على جدول refresh tokens زي ده.', 'The "logged-in devices" screen in banking apps is built on a refresh-token table like this.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 2. Task Management API
  {
    id: 'nestjs-project-tasks',
    title: t('مشروع: Task Management API (زي Trello/Jira مصغّر)', 'Project: Task Management API (a mini Trello/Jira)'),
    summary: t(
      'API لإدارة workspaces و projects و tasks: صلاحيات على مستوى الـ resource، cursor pagination و filtering، optimistic locking، soft delete، و activity log بالـ events.',
      'An API for workspaces, projects and tasks: resource-level authorization, cursor pagination and filtering, optimistic locking, soft delete and an event-driven activity log.',
    ),
    difficulty: 'intermediate',
    minutes: 24,
    group: G,
    prerequisites: ['nestjs-project-auth-api', 'nestjs-typeorm', 'nestjs-validation-advanced'],
    objectives: [
      t('تصمم DB schema لـ multi-tenant workspaces', 'Design a DB schema for multi-tenant workspaces'),
      t('تطبّق resource-based authorization بـ guard يقرأ الـ membership', 'Implement resource-based authorization with a membership-reading guard'),
      t('تبني cursor pagination و filters مع DTOs متحققة', 'Build cursor pagination and validated filter DTOs'),
      t('تمنع lost updates بـ optimistic locking', 'Prevent lost updates with optimistic locking'),
    ],
    sections: [
      sec('requirements', t('الـ Requirements', 'Requirements'), [
        p(
          "تخيل شركة صغيرة في المعادي فيها 3 فرق، كل فريق عنده workspace، وجواه projects، وجوه كل project tasks بتتنقل بين `todo` و `in_progress` و `done`. الـ user ممكن يبقى member في أكتر من workspace بـ role مختلف في كل واحد.",
          "Picture a small company with three teams; each team has a workspace, containing projects, each with tasks moving between `todo`, `in_progress` and `done`. A user can belong to several workspaces with a different role in each.",
        ),
        ul(
          ["Roles لكل workspace: `owner` و `admin` و `member` و `viewer`.", "Per-workspace roles: `owner`, `admin`, `member`, `viewer`."],
          ["الـ viewer يقرا بس؛ الـ member يعمل ويعدّل tasks؛ الـ admin يدير projects؛ الـ owner يدير الأعضاء.", "Viewers read only; members create and edit tasks; admins manage projects; owners manage members."],
          ["`GET /projects/:id/tasks?status=todo&assignee=me&cursor=...&limit=20` مع sort بالـ position.", "`GET /projects/:id/tasks?status=todo&assignee=me&cursor=...&limit=20` sorted by position."],
          ["لو اتنين عدّلوا نفس الـ task في نفس الوقت — التاني ياخد `409 Conflict` مش يمسح شغل الأول.", "If two people edit the same task concurrently, the second gets `409 Conflict` instead of overwriting the first."],
          ["كل تغيير يتسجل في activity log، والـ delete يبقى soft مع restore.", "Every change goes to an activity log; delete is soft with restore."],
        ),
      ]),
      sec('schema', t('الـ DB schema', 'DB schema'), [
        diagram(`
          erDiagram
            USER ||--o{ MEMBERSHIP : has
            WORKSPACE ||--o{ MEMBERSHIP : has
            WORKSPACE ||--o{ PROJECT : contains
            PROJECT ||--o{ TASK : contains
            USER ||--o{ TASK : "assigned to"
            TASK ||--o{ ACTIVITY : logs
            MEMBERSHIP {
              uuid userId
              uuid workspaceId
              string role
            }
            TASK {
              uuid id
              uuid projectId
              string status
              float position
              int version
              timestamptz deletedAt
            }
        `),
        code('typescript', `
          @Entity('tasks')
          @Index(['projectId', 'status', 'position'])
          export class Task {
            @PrimaryGeneratedColumn('uuid') id: string;
            @Column('uuid') projectId: string;
            @ManyToOne(() => Project, { onDelete: 'CASCADE' }) project: Project;

            @Column({ length: 200 }) title: string;
            @Column({ type: 'text', nullable: true }) description: string | null;

            @Column({ type: 'enum', enum: TaskStatus, default: TaskStatus.Todo })
            status: TaskStatus;

            @Column('double precision') position: number;
            @Column({ type: 'uuid', nullable: true }) assigneeId: string | null;
            @Column({ type: 'date', nullable: true }) dueDate: string | null;

            @VersionColumn() version: number;
            @CreateDateColumn() createdAt: Date;
            @UpdateDateColumn() updatedAt: Date;
            @DeleteDateColumn() deletedAt: Date | null;
          }
        `, {
          notes: [
            [2, 'الـ composite index مطابق للـ query الأساسية: tasks في project بـ status مترتبة بالـ position.', 'The composite index matches the main query: tasks in a project by status ordered by position.'],
            [14, 'الـ position رقم عشري: عشان تحط task بين 1 و 2 تديها 1.5 من غير ما تعدّل باقي الـ rows (fractional indexing).', 'Position is a float: to drop a task between 1 and 2, give it 1.5 without renumbering other rows (fractional indexing).'],
            [18, '`@VersionColumn` بيزيد مع كل `save` — أساس الـ optimistic locking.', '`@VersionColumn` increments on every `save` — the basis for optimistic locking.'],
            [21, '`@DeleteDateColumn` بيخلي `softDelete()` و `restore()` يشتغلوا، والـ `find` العادي بيستبعد المحذوف تلقائياً.', '`@DeleteDateColumn` enables `softDelete()` and `restore()`, and normal `find` excludes deleted rows automatically.'],
          ],
        }),
      ]),
      sec('authz', t('Resource-based authorization', 'Resource-based authorization'), [
        p(
          "الـ RBAC العادي (`@Roles('admin')`) مش كفاية هنا، لأن الـ role بتاعك بيعتمد على الـ workspace. فالـ guard لازم: يجيب الـ resource من الـ URL، يعرف هو تبع أنهي workspace، يجيب الـ membership، ويقارن الـ role بالـ minimum المطلوب.",
          "Plain RBAC (`@Roles('admin')`) is not enough here because your role depends on the workspace. So the guard must: read the resource from the URL, find its workspace, load the membership, and compare the role to the required minimum.",
        ),
        code('typescript', `
          const RANK = { viewer: 0, member: 1, admin: 2, owner: 3 } as const;
          export type WsRole = keyof typeof RANK;

          export const RequireWsRole = (role: WsRole, from: 'project' | 'task' | 'workspace') =>
            applyDecorators(SetMetadata('wsRole', { role, from }), UseGuards(WorkspaceRoleGuard));

          @Injectable()
          export class WorkspaceRoleGuard implements CanActivate {
            constructor(private readonly reflector: Reflector, private readonly access: AccessService) {}

            async canActivate(ctx: ExecutionContext) {
              const meta = this.reflector.get<{ role: WsRole; from: string }>('wsRole', ctx.getHandler());
              const req = ctx.switchToHttp().getRequest();
              const id = req.params.id;

              const workspaceId = await this.access.workspaceIdOf(meta.from, id);
              if (!workspaceId) throw new NotFoundException();

              const role = await this.access.roleOf(req.user.id, workspaceId);
              if (!role) throw new NotFoundException();
              if (RANK[role] < RANK[meta.role]) throw new ForbiddenException();

              req.workspaceId = workspaceId;
              return true;
            }
          }

          // usage
          @Patch('tasks/:id')
          @RequireWsRole('member', 'task')
          update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTaskDto, @CurrentUser() u: AuthUser) {
            return this.tasks.update(id, dto, u.id);
          }
        `, {
          notes: [
            [4, '`applyDecorators` بيجمع الـ metadata والـ guard في decorator واحد — مستحيل تنسى واحد منهم.', '`applyDecorators` bundles metadata and guard into one decorator — you cannot forget either.'],
            [20, 'لو مش member نرجع 404 مش 403: منكشفش إن الـ resource موجود أصلاً.', 'Non-members get 404, not 403: do not reveal that the resource exists.'],
            [23, 'بنحط الـ workspaceId على الـ request فالـ service مش محتاجة تجيبه تاني.', 'Store workspaceId on the request so the service need not fetch it again.'],
          ],
        }),
        tip(
          "الـ `AccessService.roleOf` بيتنادى في كل request — اعمله cache قصير (30 ثانية) في Redis أو `CacheModule`، وامسح الـ cache key لما الـ membership تتغير.",
          "`AccessService.roleOf` is called on every request — cache it briefly (30 seconds) in Redis or `CacheModule`, and evict the key when membership changes.",
        ),
      ]),
      sec('pagination', t('Filtering و Cursor pagination', 'Filtering and cursor pagination'), [
        code('typescript', `
          export class ListTasksQuery {
            @IsOptional() @IsEnum(TaskStatus) status?: TaskStatus;

            @IsOptional() @Transform(({ value }) => (value === 'me' ? value : value))
            @Matches(/^(me|[0-9a-f-]{36})$/) assignee?: string;

            @IsOptional() @IsString() cursor?: string;

            @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
            limit: number = 20;
          }

          async list(projectId: string, q: ListTasksQuery, userId: string) {
            const qb = this.repo.createQueryBuilder('t')
              .where('t.projectId = :projectId', { projectId })
              .orderBy('t.position', 'ASC').addOrderBy('t.id', 'ASC')
              .take(q.limit + 1);

            if (q.status) qb.andWhere('t.status = :status', { status: q.status });
            if (q.assignee) qb.andWhere('t.assigneeId = :a', { a: q.assignee === 'me' ? userId : q.assignee });

            if (q.cursor) {
              const { pos, id } = JSON.parse(Buffer.from(q.cursor, 'base64url').toString());
              qb.andWhere('(t.position, t.id) > (:pos, :id)', { pos, id });
            }

            const rows = await qb.getMany();
            const hasMore = rows.length > q.limit;
            const items = hasMore ? rows.slice(0, -1) : rows;
            const last = items.at(-1);
            const nextCursor = hasMore && last
              ? Buffer.from(JSON.stringify({ pos: last.position, id: last.id })).toString('base64url')
              : null;
            return { items, nextCursor };
          }
        `, {
          notes: [
            [9, '`@Type(() => Number)` لازم لأن الـ query string دايماً string.', '`@Type(() => Number)` is needed because query strings are always strings.'],
            [17, 'بنجيب `limit + 1` عشان نعرف فيه صفحة كمان من غير `COUNT(*)`.', 'Fetch `limit + 1` to know whether another page exists without `COUNT(*)`.'],
            [24, 'الـ row comparison `(a, b) > (x, y)` بيستخدم الـ index ومستقر حتى لو فيه positions متساوية.', 'The row comparison `(a, b) > (x, y)` uses the index and stays stable even with equal positions.'],
          ],
          output: `
            GET /projects/9c1.../tasks?status=todo&limit=2
            { "items": [ { "id": "a1", "title": "Design login", "position": 1 },
                         { "id": "b7", "title": "API spec",     "position": 2 } ],
              "nextCursor": "eyJwb3MiOjIsImlkIjoiYjcifQ" }
          `,
        }),
        table(
          [t('الأسلوب', 'Approach'), t('الميزة', 'Pro'), t('العيب', 'Con')],
          ['OFFSET/LIMIT', t('بسيط، تقدر تقفز لصفحة 7', 'Simple, can jump to page 7'), t('بطيء مع offsets كبيرة، وبيكرر/يفوّت rows لو البيانات اتغيرت', 'Slow at large offsets; duplicates/skips rows when data changes')],
          ['Cursor (keyset)', t('سريع وثابت في أي صفحة، مناسب لـ infinite scroll', 'Fast and stable at any depth; fits infinite scroll'), t('مفيش قفز لصفحة معينة', 'No jumping to an arbitrary page')],
        ),
      ]),
      sec('locking', t('Optimistic locking و Activity log', 'Optimistic locking and activity log'), [
        code('typescript', `
          export class UpdateTaskDto extends PartialType(OmitType(CreateTaskDto, ['projectId'] as const)) {
            @IsInt() @Min(1)
            version: number;                 // the version the client last saw
          }

          async update(id: string, dto: UpdateTaskDto, actorId: string) {
            const { version, ...changes } = dto;
            const res = await this.repo.createQueryBuilder()
              .update(Task)
              .set({ ...changes, version: () => 'version + 1' })
              .where('id = :id AND version = :version', { id, version })
              .returning('*')
              .execute();

            if (res.affected === 0) {
              const exists = await this.repo.exist({ where: { id } });
              throw exists ? new ConflictException('Task was modified by someone else') : new NotFoundException();
            }
            const task = res.raw[0] as Task;
            this.events.emit('task.updated', { taskId: id, actorId, changes });
            return task;
          }
        `, {
          notes: [
            [11, 'الـ `WHERE version = :version` هو القفل: لو حد عدّل قبلك، الـ version اتغير والـ update مش هيلمس ولا row.', 'The `WHERE version = :version` is the lock: if someone saved first, the version changed and the update matches zero rows.'],
            [20, 'الـ event بيتبعت بعد النجاح بس، والـ listener بيكتب الـ activity log.', 'The event is emitted only on success; a listener writes the activity log.'],
          ],
          output: `
            PATCH /tasks/a1  { "title": "New", "version": 3 }   -> 200 { ..., "version": 4 }
            PATCH /tasks/a1  { "status": "done", "version": 3 } -> 409 Task was modified by someone else
          `,
        }),
        code('typescript', `
          @Injectable()
          export class ActivityListener {
            constructor(@InjectRepository(Activity) private readonly repo: Repository<Activity>) {}

            @OnEvent('task.*', { async: true })
            async record(payload: { taskId: string; actorId: string; changes?: object }, ) {
              await this.repo.insert({ taskId: payload.taskId, actorId: payload.actorId, data: payload.changes ?? {} });
            }
          }
        `, { title: t('Activity log بـ @nestjs/event-emitter', 'Activity log with @nestjs/event-emitter') }),
        warn(
          "الـ in-process events بتضيع لو الـ process وقع بعد الـ update وقبل الـ listener. لو الـ audit log ده قانوني (compliance)، اكتبه في نفس الـ transaction، أو استخدم outbox pattern + BullMQ زي ما في [[nestjs-queues-reliability]].",
          "In-process events are lost if the process dies after the update but before the listener runs. If the audit log is a compliance requirement, write it in the same transaction, or use the outbox pattern + BullMQ as in [[nestjs-queues-reliability]].",
        ),
      ]),
      sec('testing-deploy', t('الـ Testing والـ Security والـ Deployment', 'Testing, security and deployment'), [
        ul(
          ["Unit: `WorkspaceRoleGuard` بـ fake `ExecutionContext` لكل role × كل required role (16 حالة بـ `it.each`).", "Unit: `WorkspaceRoleGuard` with a fake `ExecutionContext` for every role × required role (16 cases via `it.each`)."],
          ["Integration: الـ cursor pagination على Postgres حقيقي — 55 task، 3 صفحات، مفيش تكرار.", "Integration: cursor pagination on real Postgres — 55 tasks, 3 pages, no duplicates."],
          ["E2E: viewer بيحاول `PATCH` ← 403؛ user من workspace تاني ← 404؛ تعديلين بنفس الـ version ← 200 ثم 409.", "E2E: a viewer trying `PATCH` → 403; a user from another workspace → 404; two edits with the same version → 200 then 409."],
        ),
        best(
          "أي query على tasks لازم تتفلتر بالـ projectId اللي اتحقق منه الـ guard. ابحث في الـ code review عن أي `findOneBy({ id })` لوحده — ده IDOR محتمل.",
          "Every task query must be filtered by the projectId the guard verified. In code review, look for any bare `findOneBy({ id })` — that is a potential IDOR.",
        ),
        p(
          "الـ deployment زي [[nestjs-project-auth-api]]: image واحدة، migrations قبل الـ rollout، و `GET /health` بـ Terminus بيتحقق من الـ DB.",
          "Deployment mirrors [[nestjs-project-auth-api]]: one image, migrations before rollout, and `GET /health` via Terminus checking the DB.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنرجع 404 مش 403 لـ user مش member في الـ workspace؟', 'Why return 404 rather than 403 to a non-member of the workspace?'),
        options: [t('أسرع', 'It is faster'), t('عشان منكشفش وجود الـ resource', 'To avoid revealing that the resource exists'), t('الـ HTTP spec بيمنع 403', 'HTTP forbids 403'), t('عشان الـ caching', 'For caching')],
        answer: 1,
        explanation: t('403 بيقول "موجود بس مش ليك" — معلومة ممكن تتستغل في enumeration.', '403 says "it exists but not for you" — information usable for enumeration.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ optimistic locking بيمنع إيه؟', 'What does optimistic locking prevent?'),
        options: [t('Deadlocks', 'Deadlocks'), t('Lost updates لما اتنين يعدّلوا نفس الـ row', 'Lost updates when two people edit the same row'), t('SQL injection', 'SQL injection'), t('Slow queries', 'Slow queries')],
        answer: 1,
        explanation: t('التعديل التاني بيفشل لأن الـ version اتغير، بدل ما يمسح التعديل الأول بصمت.', 'The second edit fails because the version changed, instead of silently overwriting the first.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه الـ cursor فيه `position` و `id` الاتنين؟', 'Why does the cursor contain both `position` and `id`?'),
        options: [t('للأمان', 'Security'), t('عشان الترتيب يبقى deterministic حتى لو فيه positions متساوية', 'To make ordering deterministic even when positions tie'), t('للـ caching', 'Caching'), t('مش لازم', 'It is not needed')],
        answer: 1,
        explanation: t('من غير tie-breaker فريد ممكن rows تتكرر أو تتفوّت بين الصفحات.', 'Without a unique tie-breaker, rows can repeat or be skipped across pages.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Move task endpoint', 'Move task endpoint'),
        difficulty: 'advanced',
        requirements: [
          t('`POST /tasks/:id/move` بياخد `status` و `beforeId?` و `afterId?`', '`POST /tasks/:id/move` takes `status`, `beforeId?` and `afterId?`'),
          t('احسب الـ position الجديدة كمتوسط الجيران (fractional indexing)', 'Compute the new position as the average of its neighbours (fractional indexing)'),
          t('اتحقق إن الجيران في نفس الـ project', 'Verify the neighbours belong to the same project'),
        ],
        solution: {
          lang: 'typescript',
          code: `async move(id: string, dto: MoveTaskDto) {
  const task = await this.repo.findOneByOrFail({ id });
  const near = async (nid?: string) =>
    nid ? this.repo.findOneByOrFail({ id: nid, projectId: task.projectId }) : null;
  const [before, after] = await Promise.all([near(dto.beforeId), near(dto.afterId)]);

  let position: number;
  if (before && after) position = (before.position + after.position) / 2;
  else if (before) position = before.position + 1;
  else if (after) position = after.position - 1;
  else position = 1;

  await this.repo.update(id, { status: dto.status, position });
  return { id, status: dto.status, position };
}`,
        },
        explanation: t('Update لـ row واحد بس بدل إعادة ترقيم العمود كله. لما الأرقام العشرية تقرب من بعض جداً، اعمل rebalance في background job.', 'Only one row is updated instead of renumbering the whole column. When floats get too close, rebalance in a background job.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تطبّق صلاحيات بتعتمد على الـ resource (مش role عام) في Nest؟', 'How do you implement authorization that depends on the resource (not a global role) in Nest?'),
        a: t('Guard بيقرا metadata (الـ role المطلوب ونوع الـ resource)، يجيب الـ resource من `req.params`، يحدد الـ tenant/owner بتاعه، ويجيب صلاحية الـ user على الـ tenant ده (مع cache). البديل CASL بـ abilities. المهم إن الـ service برضه تفلتر بالـ tenant كـ defense-in-depth.', 'A guard reads metadata (required role and resource type), loads the resource from `req.params`, determines its tenant/owner, and fetches the user\'s permission on that tenant (cached). An alternative is CASL abilities. Crucially, services also filter by tenant as defense-in-depth.'),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('Offset vs cursor pagination — امتى تختار إيه؟', 'Offset vs cursor pagination — when do you pick which?'),
        a: t('Offset لجداول admin صغيرة محتاجة "صفحة 7 من 20". Cursor للـ feeds والـ infinite scroll والجداول الكبيرة: أداء ثابت لأنه بيستخدم الـ index بـ `WHERE (k) > cursor` بدل ما يعدّي على N row، ومش بيكرر rows لما بيانات جديدة تتضاف.', 'Offset for small admin tables needing "page 7 of 20". Cursor for feeds, infinite scroll and large tables: constant performance because it uses the index with `WHERE (k) > cursor` instead of scanning N rows, and no duplicates when new rows arrive.'),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['nestjs-project-auth-api', 'nestjs-guards', 'nestjs-typeorm', 'nestjs-project-rbac', 'sql'],
    realWorld: [
      t('Linear و Jira بيستخدموا fractional indexing للـ drag-and-drop في الـ boards.', 'Linear and Jira use fractional indexing for board drag-and-drop.'),
      t('الـ 409 Conflict مع version هو نفس فكرة الـ `ETag` / `If-Match` في HTTP.', 'A 409 with a version is the same idea as HTTP `ETag` / `If-Match`.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 3. E-commerce backend
  {
    id: 'nestjs-project-ecommerce',
    title: t('مشروع: E-commerce Backend (catalog، cart، checkout، payments)', 'Project: E-commerce Backend (catalog, cart, checkout, payments)'),
    summary: t(
      'Backend لمتجر: catalog بـ variants و search، cart، checkout بـ transaction و row locking عشان الـ stock، idempotency keys، و payment webhooks موثّقة.',
      'A store backend: a catalog with variants and search, a cart, a transactional checkout with row locking for stock, idempotency keys and verified payment webhooks.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: G,
    prerequisites: ['nestjs-project-auth-api', 'nestjs-typeorm', 'nestjs-queues-bullmq'],
    objectives: [
      t('تصمم schema لـ products و variants و orders بـ price snapshots', 'Design a schema for products, variants and orders with price snapshots'),
      t('تعمل checkout آمن من الـ overselling بـ transaction و `SELECT ... FOR UPDATE`', 'Build an oversell-safe checkout with a transaction and `SELECT ... FOR UPDATE`'),
      t('تطبّق idempotency keys عشان الـ double-submit ميعملش order مرتين', 'Apply idempotency keys so a double submit never creates two orders'),
      t('تستقبل payment webhooks بـ signature verification و state machine', 'Handle payment webhooks with signature verification and a state machine'),
    ],
    sections: [
      sec('requirements', t('الـ Requirements', 'Requirements'), [
        p(
          "تخيل متجر هدوم أونلاين بيعمل sale الجمعة البيضا. 500 واحد بيدوسوا \"اشتري\" على آخر 20 تيشيرت مقاس M في نفس الثانية. لو الـ backend بيعمل `read stock → check → write` من غير قفل، هتبيع 60 تيشيرت وعندك 20. المشروع ده كله عن الحاجات اللي بتبوظ لما الفلوس والـ concurrency يتقابلوا.",
          "Picture an online clothing store running a Black Friday sale. 500 people press \"Buy\" on the last 20 size-M shirts in the same second. If the backend does `read stock → check → write` without locking, you sell 60 shirts while holding 20. This project is all about what breaks when money meets concurrency.",
        ),
        table(
          [t('Module', 'Module'), t('المسؤولية', 'Responsibility')],
          ['CatalogModule', t('products، variants (مقاس/لون)، categories، search و filters', 'Products, variants (size/colour), categories, search and filters')],
          ['CartModule', t('cart لكل user في Redis أو Postgres، بيتحسب سعره من الـ catalog وقت العرض', 'A per-user cart in Redis or Postgres, priced from the catalog at read time')],
          ['OrdersModule', t('checkout، order state machine، order history', 'Checkout, order state machine, order history')],
          ['PaymentsModule', t('payment intents مع provider (Stripe/Paymob) و webhooks', 'Payment intents with a provider (Stripe/Paymob) and webhooks')],
          ['InventoryModule', t('الـ stock والـ reservations والإرجاع', 'Stock, reservations and restocking')],
        ),
        ul(
          ["الأسعار integers بالقروش (`priceCents`) — مفيش floats في الفلوس أبداً.", "Prices are integers in minor units (`priceCents`) — never floats for money."],
          ["الـ order بيحفظ snapshot من السعر والاسم وقت الشراء، مش reference بس.", "An order stores a snapshot of price and name at purchase time, not only a reference."],
          ["مستحيل نبيع أكتر من الـ stock، ومستحيل double-click يعمل order مرتين.", "Overselling is impossible, and a double click can never create two orders."],
        ),
      ]),
      sec('schema', t('الـ DB schema', 'DB schema'), [
        diagram(`
          erDiagram
            PRODUCT ||--o{ VARIANT : has
            VARIANT ||--o{ ORDER_ITEM : "sold as"
            ORDER ||--|{ ORDER_ITEM : contains
            USER ||--o{ ORDER : places
            ORDER ||--o{ PAYMENT : "paid by"
            VARIANT {
              uuid id
              string sku
              int priceCents
              int stock
            }
            ORDER {
              uuid id
              string status
              int totalCents
              string idempotencyKey
            }
            ORDER_ITEM {
              uuid variantId
              string nameSnapshot
              int unitPriceCents
              int qty
            }
        `),
        code('typescript', `
          @Entity('variants')
          @Check('"stock" >= 0')
          export class Variant {
            @PrimaryGeneratedColumn('uuid') id: string;
            @Column({ unique: true }) sku: string;
            @ManyToOne(() => Product, (p) => p.variants) product: Product;
            @Column('int') priceCents: number;
            @Column('int') stock: number;
            @Column('jsonb', { default: {} }) attributes: Record<string, string>; // { size: 'M', color: 'black' }
          }

          @Entity('orders')
          @Unique(['userId', 'idempotencyKey'])
          export class Order {
            @PrimaryGeneratedColumn('uuid') id: string;
            @Column('uuid') userId: string;
            @Column() idempotencyKey: string;
            @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PendingPayment })
            status: OrderStatus;
            @Column('int') totalCents: number;
            @OneToMany(() => OrderItem, (i) => i.order, { cascade: ['insert'] }) items: OrderItem[];
            @CreateDateColumn() createdAt: Date;
          }
        `, {
          notes: [
            [2, 'الـ CHECK constraint هو خط الدفاع الأخير: حتى لو الـ code غلط، الـ DB هترفض stock سالب.', 'The CHECK constraint is the last line of defence: even buggy code cannot make stock negative.'],
            [13, 'unique على `(userId, idempotencyKey)` بيخلي الـ DB نفسها تمنع الـ order المكرر.', 'A unique `(userId, idempotencyKey)` makes the DB itself reject duplicate orders.'],
          ],
        }),
      ]),
      sec('checkout', t('الـ Checkout: transaction و row locks', 'Checkout: transactions and row locks'), [
        p(
          "الـ checkout لازم يبقى atomic: يا إما كل الـ items اتحجزت والـ order اتعمل، يا إما مفيش حاجة حصلت. وعشان الـ concurrency، بنقفل rows الـ variants بـ `pessimistic_write` (يعني `SELECT ... FOR UPDATE`) — أي checkout تاني على نفس المقاس هيستنى لحد ما الأول يخلص.",
          "Checkout must be atomic: either every item is reserved and the order created, or nothing happened. For concurrency we lock the variant rows with `pessimistic_write` (`SELECT ... FOR UPDATE`) — any other checkout on the same variant waits until the first finishes.",
        ),
        code('typescript', `
          @Injectable()
          export class CheckoutService {
            constructor(private readonly ds: DataSource, private readonly payments: PaymentsService) {}

            async checkout(userId: string, key: string, dto: CheckoutDto) {
              const existing = await this.ds.getRepository(Order).findOneBy({ userId, idempotencyKey: key });
              if (existing) return existing;                       // replayed request -> same result

              const order = await this.ds.transaction(async (em) => {
                const ids = [...dto.items.map((i) => i.variantId)].sort();   // stable lock order
                const variants = await em.getRepository(Variant).find({
                  where: { id: In(ids) },
                  relations: { product: true },
                  lock: { mode: 'pessimistic_write', tables: ['variants'] },
                  order: { id: 'ASC' },
                });
                if (variants.length !== ids.length) throw new NotFoundException('Variant not found');

                const byId = new Map(variants.map((v) => [v.id, v]));
                let total = 0;
                const items = dto.items.map(({ variantId, qty }) => {
                  const v = byId.get(variantId)!;
                  if (v.stock < qty) throw new ConflictException({ code: 'OUT_OF_STOCK', sku: v.sku });
                  v.stock -= qty;
                  total += v.priceCents * qty;
                  return em.create(OrderItem, { variantId, qty, unitPriceCents: v.priceCents, nameSnapshot: v.product.name });
                });

                await em.save(variants);
                return em.save(em.create(Order, { userId, idempotencyKey: key, totalCents: total, items }));
              });

              const intent = await this.payments.createIntent(order.id, order.totalCents);
              return { ...order, clientSecret: intent.clientSecret };
            }
          }
        `, {
          notes: [
            [6, 'Fast path: لو الـ key ده اتعمل قبل كده نرجّع نفس الـ order. الـ unique constraint بيغطي الـ race بين طلبين متزامنين.', 'Fast path: if the key was used before, return the same order. The unique constraint covers the race between two concurrent requests.'],
            [10, 'ترتيب الـ IDs قبل القفل بيمنع deadlock لما اتنين بيشتروا نفس الـ variants بترتيب مختلف.', 'Sorting IDs before locking prevents deadlocks when two buyers lock the same variants in a different order.'],
            [14, '`FOR UPDATE` على جدول variants بس، مش على products اللي جاية بالـ join.', '`FOR UPDATE` only on the variants table, not on the joined products.'],
            [23, 'أي exception جوه الـ callback بتعمل rollback لكل حاجة تلقائياً.', 'Any exception inside the callback rolls everything back automatically.'],
            [33, 'الـ payment intent بيتعمل برّه الـ transaction: منحطش HTTP call بطيء والـ rows مقفولة.', 'The payment intent is created outside the transaction: never hold row locks during a slow HTTP call.'],
          ],
          output: `
            POST /orders/checkout  Idempotency-Key: 7f3c...  -> 201 { id: "o_91", status: "pending_payment", totalCents: 49800 }
            POST /orders/checkout  Idempotency-Key: 7f3c...  -> 201 { id: "o_91", ... }   (same order, no new stock change)
            POST /orders/checkout  (stock exhausted)         -> 409 { code: "OUT_OF_STOCK", sku: "TS-BLK-M" }
          `,
        }),
        code('typescript', `
          export const IdempotencyKey = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
            const key = ctx.switchToHttp().getRequest().headers['idempotency-key'];
            if (typeof key !== 'string' || !/^[\\w-]{16,64}$/.test(key)) {
              throw new BadRequestException('Idempotency-Key header is required');
            }
            return key;
          });

          @Post('checkout')
          checkout(@CurrentUser() u: AuthUser, @IdempotencyKey() key: string, @Body() dto: CheckoutDto) {
            return this.checkoutService.checkout(u.id, key, dto);
          }
        `, { title: t('Custom param decorator للـ Idempotency-Key', 'A custom param decorator for Idempotency-Key') }),
        table(
          [t('الأسلوب', 'Approach'), t('امتى', 'When'), t('المشكلة', 'Caveat')],
          ['Pessimistic lock (FOR UPDATE)', t('contention عالية على rows قليلة (sale)', 'High contention on few rows (a sale)'), t('الطلبات بتستنى؛ لازم transactions قصيرة', 'Requests wait; transactions must be short')],
          ['Atomic UPDATE ... WHERE stock >= qty', t('item واحد في الطلب', 'Single-item orders'), t('صعب مع cart فيه items كتير', 'Awkward for multi-item carts')],
          ['Optimistic (version)', t('contention قليلة', 'Low contention'), t('retries كتير وقت الـ sale', 'Many retries during a sale')],
          ['Redis reservation', t('flash sales بحجم ضخم', 'Massive flash sales'), t('لازم reconcile مع الـ DB', 'Needs reconciliation with the DB')],
        ),
      ]),
      sec('payments', t('الـ Payments و Webhooks', 'Payments and webhooks'), [
        p(
          "عمرك ما تصدّق الـ frontend لما يقول \"الدفع نجح\". المصدر الوحيد للحقيقة هو الـ webhook اللي جاي من الـ payment provider وعليه signature. والـ webhook ممكن يوصل مرتين أو بترتيب غلط، فالـ handler لازم يبقى idempotent ويحترم الـ state machine.",
          "Never trust the frontend saying \"payment succeeded\". The only source of truth is the signed webhook from the payment provider. Webhooks may arrive twice or out of order, so the handler must be idempotent and respect the state machine.",
        ),
        diagram(`
          stateDiagram-v2
            [*] --> pending_payment
            pending_payment --> paid: "payment.succeeded"
            pending_payment --> cancelled: "payment.failed / timeout"
            paid --> shipped
            shipped --> delivered
            paid --> refunded
            cancelled --> [*]
        `),
        code('typescript', `
          // main.ts: keep the raw body for signature verification
          const app = await NestFactory.create(AppModule, { rawBody: true });

          @Controller('webhooks')
          export class PaymentWebhookController {
            constructor(private readonly payments: PaymentsService, private readonly orders: OrdersService) {}

            @Public()
            @Post('payments')
            @HttpCode(200)
            async handle(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') sig: string) {
              const event = this.payments.verify(req.rawBody!, sig);   // throws 400 on a bad signature
              if (event.type === 'payment_intent.succeeded') {
                await this.orders.markPaid(event.data.object.metadata.orderId, event.id);
              }
              return { received: true };
            }
          }

          async markPaid(orderId: string, eventId: string) {
            const res = await this.repo.update(
              { id: orderId, status: OrderStatus.PendingPayment },
              { status: OrderStatus.Paid, paymentEventId: eventId },
            );
            if (res.affected) await this.queue.add('order-paid', { orderId }, { jobId: \`paid:\${orderId}\` });
          }
        `, {
          notes: [
            [2, '`rawBody: true` لازم لأن الـ signature محسوبة على الـ bytes الأصلية، مش على الـ JSON بعد الـ parse.', '`rawBody: true` is required because the signature covers the original bytes, not the parsed JSON.'],
            [22, 'الـ WHERE فيه الـ status الحالي: الـ transition بيحصل مرة واحدة بس حتى لو الـ webhook اتكرر.', 'The WHERE includes the current status: the transition happens exactly once even if the webhook repeats.'],
            [26, 'الـ `jobId` الثابت بيمنع BullMQ من إضافة نفس الـ job مرتين (إيميل التأكيد، الفاتورة).', 'A fixed `jobId` prevents BullMQ from enqueuing the same job twice (confirmation email, invoice).'],
          ],
        }),
        warn(
          "الـ orders اللي فضلت `pending_payment` أكتر من 30 دقيقة لازم stock بتاعها يرجع. اعمل delayed job وقت الـ checkout (`delay: 30 * 60_000`) يلغي الـ order ويرجّع الـ stock لو لسه مش مدفوع.",
          "Orders left `pending_payment` for more than 30 minutes must release their stock. Enqueue a delayed job at checkout (`delay: 30 * 60_000`) that cancels the order and restocks if still unpaid.",
        ),
      ]),
      sec('catalog', t('الـ Catalog: search و caching', 'Catalog: search and caching'), [
        code('typescript', `
          export class SearchProductsQuery {
            @IsOptional() @IsString() @MaxLength(100) q?: string;
            @IsOptional() @IsUUID() categoryId?: string;
            @IsOptional() @Type(() => Number) @IsInt() @Min(0) minPrice?: number;
            @IsOptional() @Type(() => Number) @IsInt() maxPrice?: number;
            @IsOptional() @IsIn(['price_asc', 'price_desc', 'newest']) sort: string = 'newest';
          }

          @Get()
          @UseInterceptors(CacheInterceptor)
          @CacheTTL(30_000)
          search(@Query() q: SearchProductsQuery) {
            return this.catalog.search(q);   // Postgres full-text: to_tsvector(name || ' ' || description)
          }
        `, {
          notes: [
            [10, 'الـ catalog read-heavy جداً: cache لـ 30 ثانية بيشيل أغلب الحمل عن الـ DB.', 'The catalog is extremely read-heavy: a 30-second cache removes most of the DB load.'],
            [13, 'Postgres FTS كفاية لآلاف المنتجات؛ لما توصل لملايين أو محتاج typo tolerance روح لـ Meilisearch/Elasticsearch.', 'Postgres FTS is enough for thousands of products; at millions or when you need typo tolerance, move to Meilisearch/Elasticsearch.'],
          ],
        }),
        mistake(
          "إنك تعمل cache للـ stock أو للسعر اللي بيتحسب بيه الـ checkout. الـ cache للعرض بس؛ الـ checkout دايماً بيقرا من الـ DB جوه الـ transaction.",
          "Caching stock or the price used at checkout. Caching is for display only; checkout always reads from the DB inside the transaction.",
        ),
      ]),
      sec('testing-deploy', t('الـ Testing والـ Security', 'Testing and security'), [
        ul(
          ["Concurrency test: stock = 5، ابعت 20 checkout بـ `Promise.all` على Postgres حقيقي (Testcontainers) — لازم 5 ينجحوا بالظبط و 15 ياخدوا 409.", "Concurrency test: stock = 5, fire 20 checkouts with `Promise.all` against real Postgres (Testcontainers) — exactly 5 must succeed and 15 get 409."],
          ["Idempotency test: نفس الـ key مرتين ← نفس الـ order id والـ stock نقص مرة واحدة.", "Idempotency test: same key twice → same order id and stock decremented once."],
          ["Webhook test: signature غلط ← 400؛ نفس الـ event مرتين ← job واحدة بس.", "Webhook test: bad signature → 400; the same event twice → only one job."],
          ["Security: السعر عمره ما بييجي من الـ client؛ الـ admin endpoints ورا `@Roles('admin')`؛ rate limit على الـ checkout.", "Security: price never comes from the client; admin endpoints behind `@Roles('admin')`; rate limit the checkout."],
        ),
        best(
          "خلي كل transition في الـ order state machine في مكان واحد (`OrdersService`) بـ conditional UPDATE. أي code تاني يغيّر `status` مباشرة هو bug مستني يحصل.",
          "Keep every order state transition in one place (`OrdersService`) using conditional UPDATEs. Any other code changing `status` directly is a bug waiting to happen.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنرتّب الـ variant IDs قبل ما نقفلها؟', 'Why sort variant IDs before locking them?'),
        options: [t('للأداء', 'Performance'), t('عشان نمنع deadlocks بين transactions بتقفل نفس الـ rows', 'To prevent deadlocks between transactions locking the same rows'), t('الـ TypeORM بيطلب كده', 'TypeORM requires it'), t('عشان الـ cache', 'For caching')],
        answer: 1,
        explanation: t('لو A قفل X بعدين Y و B قفل Y بعدين X، كل واحد هيستنى التاني للأبد. ترتيب ثابت بيلغي الـ cycle.', 'If A locks X then Y and B locks Y then X, each waits on the other forever. A fixed order removes the cycle.'),
        difficulty: 'advanced',
      },
      {
        q: t('مين المصدر الموثوق إن الدفع نجح؟', 'What is the trusted source that payment succeeded?'),
        options: [t('الـ frontend redirect', 'The frontend redirect'), t('الـ webhook الموقّع من الـ provider', 'The provider\'s signed webhook'), t('الـ localStorage', 'localStorage'), t('الـ user', 'The user')],
        answer: 1,
        explanation: t('الـ redirect ممكن يتزوّر أو ميوصلش؛ الـ webhook بـ signature متحقق منها على الـ raw body هو الحقيقة.', 'A redirect can be forged or never arrive; the webhook with a signature verified over the raw body is the truth.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه الأسعار `int` بالقروش؟', 'Why are prices stored as `int` minor units?'),
        options: [t('أصغر في الـ DB', 'Smaller in the DB'), t('الـ floats فيها rounding errors (0.1 + 0.2)', 'Floats have rounding errors (0.1 + 0.2)'), t('أسرع في الـ JSON', 'Faster in JSON'), t('مفيش سبب', 'No reason')],
        answer: 1,
        explanation: t('`0.1 + 0.2 !== 0.3` في JS. الـ integers بالقروش دقيقة تماماً.', '`0.1 + 0.2 !== 0.3` in JS. Integer minor units are exact.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('إلغاء الـ orders المنتهية', 'Expire unpaid orders'),
        difficulty: 'advanced',
        requirements: [
          t('BullMQ processor لـ job `expire-order` بيتعمل بـ delay 30 دقيقة', 'A BullMQ processor for an `expire-order` job enqueued with a 30-minute delay'),
          t('لو الـ order لسه `pending_payment` ← `cancelled` وارجّع الـ stock في transaction', 'If the order is still `pending_payment` → `cancelled` and restock in one transaction'),
          t('لازم يبقى idempotent', 'It must be idempotent'),
        ],
        hints: [t('استخدم conditional UPDATE على الـ status وشوف `affected`', 'Use a conditional UPDATE on status and check `affected`')],
        solution: {
          lang: 'typescript',
          code: `@Processor('orders')
export class ExpireOrderProcessor extends WorkerHost {
  constructor(private readonly ds: DataSource) { super(); }

  async process(job: Job<{ orderId: string }>) {
    await this.ds.transaction(async (em) => {
      const res = await em.update(Order,
        { id: job.data.orderId, status: OrderStatus.PendingPayment },
        { status: OrderStatus.Cancelled });
      if (!res.affected) return;                 // already paid or cancelled
      const items = await em.findBy(OrderItem, { orderId: job.data.orderId });
      for (const i of items) {
        await em.increment(Variant, { id: i.variantId }, 'stock', i.qty);
      }
    });
  }
}`,
        },
        explanation: t('الـ conditional UPDATE هو اللي بيضمن إن الـ webhook والـ expiry مايتعارضوش: واحد بس هيكسب الـ transition.', 'The conditional UPDATE guarantees the webhook and the expiry never conflict: only one wins the transition.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تمنع الـ overselling في checkout عليه ضغط عالي؟', 'How do you prevent overselling under a high-load checkout?'),
        a: t('Transaction واحدة، `SELECT ... FOR UPDATE` على الـ variants بترتيب ثابت، check ثم decrement، و CHECK constraint `stock >= 0` كـ safety net. لـ item واحد ممكن `UPDATE variants SET stock = stock - :q WHERE id = :id AND stock >= :q` وتشوف affected rows. للـ flash sales الضخمة: reservation في Redis بـ `DECRBY` atomic ثم reconcile.', 'One transaction, `SELECT ... FOR UPDATE` on variants in a fixed order, check then decrement, plus a `stock >= 0` CHECK constraint as a safety net. For a single item, `UPDATE variants SET stock = stock - :q WHERE id = :id AND stock >= :q` and check affected rows. For huge flash sales: reserve in Redis with atomic `DECRBY` then reconcile.'),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('إيه اللي يحصل لو الـ payment provider بطيء جوه الـ transaction؟', 'What happens if the payment provider call is slow inside the transaction?')],
      },
      {
        q: t('يعني إيه idempotency key وإزاي تطبّقه؟', 'What is an idempotency key and how do you implement it?'),
        a: t('Header بيبعته الـ client (UUID لكل محاولة checkout). السيرفر بيخزّنه مع النتيجة؛ لو نفس الـ key جه تاني يرجّع نفس النتيجة من غير ما يعيد التنفيذ. الـ race بين طلبين متزامنين بيتحل بـ unique constraint في الـ DB.', 'A header the client sends (a UUID per checkout attempt). The server stores it with the result; a repeated key returns the same result without re-executing. The race between two concurrent requests is solved with a DB unique constraint.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-project-tasks', 'nestjs-typeorm', 'nestjs-queues-reliability', 'nestjs-project-microservices-shop', 'sql'],
    realWorld: [
      t('Stripe API نفسه بيدعم `Idempotency-Key` header على كل POST.', 'The Stripe API itself supports an `Idempotency-Key` header on every POST.'),
      t('متاجر كتير بتحجز الـ stock وقت الـ checkout وترجّعه بعد مدة لو الدفع مخلصش — نفس الـ delayed job هنا.', 'Many stores reserve stock at checkout and release it after a timeout if payment does not complete — the same delayed job used here.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 4. Role & Permission system
  {
    id: 'nestjs-project-rbac',
    title: t('مشروع: نظام Roles و Permissions كامل (admin panel)', 'Project: A Complete Role & Permission System (admin panel)'),
    summary: t(
      'نظام صلاحيات زي اللي في أي SaaS: permission catalog متعرّف في الـ code، roles بيعملها الـ admin من الـ UI، caching بـ Redis و invalidation، منع الـ privilege escalation، و audit log.',
      'A SaaS-grade permission system: a permission catalog defined in code, roles created by admins from the UI, Redis caching with invalidation, privilege-escalation prevention and an audit log.',
    ),
    difficulty: 'advanced',
    minutes: 24,
    group: G,
    prerequisites: ['nestjs-auth-rbac', 'nestjs-guards', 'nestjs-project-auth-api'],
    objectives: [
      t('تعرّف الـ permissions كـ code (single source of truth) وتعملها sync للـ DB', 'Define permissions as code (a single source of truth) and sync them to the DB'),
      t('تبني admin APIs لإدارة الـ roles وإسنادها للـ users', 'Build admin APIs to manage roles and assign them to users'),
      t('تعمل cache للـ effective permissions وتعمل invalidation صح', 'Cache effective permissions and invalidate them correctly'),
      t('تمنع إن admin يدي صلاحيات هو نفسه معندوش', 'Prevent admins from granting permissions they do not hold'),
    ],
    sections: [
      sec('requirements', t('الـ Requirements', 'Requirements'), [
        p(
          "في [[nestjs-auth-rbac]] اتعلمنا الـ guards والـ decorators. هنا هنبني المنتج نفسه: شاشة admin زي اللي في لوحة تحكم أي ERP، فيها \"Roles\" وكل role عليه checkboxes للـ permissions، والـ HR يقدر يعمل role اسمه \"محاسب فرع إسكندرية\" من غير ما يكلّم developer.",
          "In [[nestjs-auth-rbac]] we learned the guards and decorators. Here we build the product itself: an admin screen like any ERP dashboard, with \"Roles\" each carrying permission checkboxes, so HR can create a role called \"Alexandria branch accountant\" without calling a developer.",
        ),
        ul(
          ["الـ permissions ثابتة ومتعرّفة في الـ code (`invoice:read`, `invoice:approve`, ...) لأن كل واحدة مربوطة بـ endpoint.", "Permissions are fixed and defined in code (`invoice:read`, `invoice:approve`, ...) because each maps to an endpoint."],
          ["الـ roles dynamic: الـ admin يعمل/يعدّل/يمسح roles ويختار permissions ليها.", "Roles are dynamic: admins create/edit/delete roles and choose their permissions."],
          ["الـ user ممكن ياخد أكتر من role؛ الـ effective permissions = union.", "A user may hold several roles; effective permissions = the union."],
          ["التعديل في الصلاحيات يسري خلال ثواني من غير logout.", "Permission changes apply within seconds without logging out."],
          ["كل تغيير يتسجل: مين غيّر إيه وإمتى.", "Every change is audited: who changed what and when."],
        ),
      ]),
      sec('schema', t('الـ Schema و الـ Permission catalog', 'Schema and the permission catalog'), [
        diagram(`
          erDiagram
            USER ||--o{ USER_ROLE : has
            ROLE ||--o{ USER_ROLE : "assigned in"
            ROLE ||--o{ ROLE_PERMISSION : grants
            PERMISSION ||--o{ ROLE_PERMISSION : "granted by"
            ROLE {
              uuid id
              string name
              bool system
            }
            PERMISSION {
              string key
              string group
              string description
            }
        `),
        code('typescript', `
          // permissions.ts — the single source of truth
          export const PERMISSIONS = {
            'invoice:read':    { group: 'Invoices', description: 'View invoices' },
            'invoice:create':  { group: 'Invoices', description: 'Create invoices' },
            'invoice:approve': { group: 'Invoices', description: 'Approve invoices' },
            'user:manage':     { group: 'Admin',    description: 'Invite and disable users' },
            'role:manage':     { group: 'Admin',    description: 'Create and edit roles' },
          } as const;
          export type Permission = keyof typeof PERMISSIONS;

          @Injectable()
          export class PermissionSync implements OnApplicationBootstrap {
            constructor(@InjectRepository(PermissionEntity) private readonly repo: Repository<PermissionEntity>) {}

            async onApplicationBootstrap() {
              const rows = Object.entries(PERMISSIONS).map(([key, v]) => ({ key, ...v }));
              await this.repo.upsert(rows, ['key']);
              await this.repo.delete({ key: Not(In(Object.keys(PERMISSIONS))) });
            }
          }
        `, {
          notes: [
            [9, '`keyof typeof` بيدّيك union type: `@RequirePermissions(\'invoce:read\')` غلط إملائي = compile error.', '`keyof typeof` gives a union type: a typo like `@RequirePermissions(\'invoce:read\')` is a compile error.'],
            [15, 'وقت الـ boot بنعمل upsert للـ catalog في الـ DB عشان الـ admin UI تعرضه.', 'On boot we upsert the catalog into the DB so the admin UI can list it.'],
            [17, 'الـ permissions اللي اتشالت من الـ code بتتمسح (والـ FK cascade بيشيلها من الـ roles).', 'Permissions removed from code are deleted (and the FK cascade removes them from roles).'],
          ],
        }),
        info(
          "لو عندك أكتر من instance، الـ sync ده هيشتغل في كلهم مع بعض. الـ upsert آمن لأنه idempotent، بس الأنضف إنه يبقى migration أو step في الـ deploy pipeline.",
          "With multiple instances, this sync runs in all of them at once. The upsert is safe because it is idempotent, but it is cleaner as a migration or a deploy-pipeline step.",
        ),
      ]),
      sec('guard-cache', t('الـ Guard والـ Caching', 'The guard and caching'), [
        p(
          "مش هنحط الـ permissions جوه الـ JWT: الـ token عايش 15 دقيقة، ولو شلت صلاحية من حد هيفضل معاه 15 دقيقة. بدل كده الـ JWT فيه `sub` بس، والـ guard بيجيب الـ effective permissions من Redis (cache) أو الـ DB.",
          "We will not put permissions inside the JWT: the token lives 15 minutes, so a revoked permission would linger for 15 minutes. Instead the JWT carries only `sub`, and the guard loads effective permissions from Redis (cache) or the DB.",
        ),
        code('typescript', `
          @Injectable()
          export class PermissionService {
            constructor(private readonly ds: DataSource, @Inject(REDIS) private readonly redis: Redis) {}

            private key(userId: string) { return \`perms:\${userId}\`; }

            async of(userId: string): Promise<Set<string>> {
              const cached = await this.redis.smembers(this.key(userId));
              if (cached.length) return new Set(cached.filter((p) => p !== '__none__'));

              const rows: { key: string }[] = await this.ds.query(\`
                SELECT DISTINCT rp.permission_key AS key
                FROM user_roles ur JOIN role_permissions rp ON rp.role_id = ur.role_id
                WHERE ur.user_id = $1\`, [userId]);
              const perms = rows.length ? rows.map((r) => r.key) : ['__none__'];
              await this.redis.multi().sadd(this.key(userId), ...perms).expire(this.key(userId), 300).exec();
              return new Set(rows.map((r) => r.key));
            }

            async invalidateUsers(userIds: string[]) {
              if (userIds.length) await this.redis.del(...userIds.map((id) => this.key(id)));
            }
          }

          @Injectable()
          export class PermissionsGuard implements CanActivate {
            constructor(private readonly reflector: Reflector, private readonly perms: PermissionService) {}

            async canActivate(ctx: ExecutionContext) {
              const required = this.reflector.getAllAndOverride<Permission[]>(PERMS_KEY, [ctx.getHandler(), ctx.getClass()]);
              if (!required?.length) return true;
              const user = ctx.switchToHttp().getRequest().user;
              const granted = await this.perms.of(user.id);
              return required.every((p) => granted.has(p));
            }
          }
        `, {
          notes: [
            [9, 'الـ sentinel `__none__` بيخلينا نعمل cache لـ "معندوش أي صلاحية" كمان، بدل ما نضرب الـ DB كل request.', 'The `__none__` sentinel lets us cache "has no permissions" too, instead of hitting the DB every request.'],
            [17, 'TTL خمس دقايق كـ safety net، بس الـ invalidation الصريح هو اللي بيخلي التغيير يسري فوراً.', 'A 5-minute TTL is a safety net; explicit invalidation is what makes changes apply immediately.'],
            [30, '`getAllAndOverride`: الـ permission على الـ method بتغلب اللي على الـ controller.', '`getAllAndOverride`: a method-level permission overrides the controller-level one.'],
          ],
        }),
        diagram(`
          sequenceDiagram
            participant A as Admin
            participant API as RolesController
            participant DB as Postgres
            participant R as Redis
            A->>API: PUT /roles/:id permissions
            API->>DB: transaction: replace role_permissions + audit row
            API->>DB: SELECT user_id FROM user_roles WHERE role_id
            API->>R: DEL perms:u1 perms:u2 ...
            Note over R: next request reloads from DB
        `),
      ]),
      sec('admin-api', t('الـ Admin API ومنع الـ privilege escalation', 'The admin API and preventing privilege escalation'), [
        p(
          "أخطر bug في أي نظام صلاحيات: واحد عنده `role:manage` بس، يعمل role جديد فيه كل الصلاحيات ويديه لنفسه. فقاعدة ذهبية: **متقدرش تدّي صلاحية إنت نفسك معندكش**.",
          "The most dangerous bug in any permission system: someone with only `role:manage` creates a role containing every permission and assigns it to themselves. Golden rule: **you cannot grant a permission you do not hold yourself**.",
        ),
        code('typescript', `
          export class UpsertRoleDto {
            @IsString() @Length(2, 60) name: string;
            @IsArray() @ArrayUnique() @IsIn(Object.keys(PERMISSIONS), { each: true })
            permissions: Permission[];
          }

          @Controller('admin/roles')
          @RequirePermissions('role:manage')
          export class RolesController {
            constructor(private readonly roles: RolesService) {}

            @Put(':id')
            update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpsertRoleDto, @CurrentUser() actor: AuthUser) {
              return this.roles.update(id, dto, actor.id);
            }
          }

          async update(id: string, dto: UpsertRoleDto, actorId: string) {
            const mine = await this.perms.of(actorId);
            const escalation = dto.permissions.filter((p) => !mine.has(p));
            if (escalation.length) throw new ForbiddenException({ code: 'ESCALATION', permissions: escalation });

            const affected = await this.ds.transaction(async (em) => {
              const role = await em.findOneByOrFail(Role, { id });
              if (role.system) throw new ForbiddenException('System roles are read-only');
              const before = await em.find(RolePermission, { where: { roleId: id } });

              await em.delete(RolePermission, { roleId: id });
              await em.insert(RolePermission, dto.permissions.map((p) => ({ roleId: id, permissionKey: p })));
              await em.update(Role, id, { name: dto.name });
              await em.insert(AuditLog, {
                actorId, action: 'role.updated', targetId: id,
                data: { before: before.map((b) => b.permissionKey), after: dto.permissions },
              });
              return em.find(UserRole, { where: { roleId: id }, select: { userId: true } });
            });

            await this.perms.invalidateUsers(affected.map((u) => u.userId));
          }
        `, {
          notes: [
            [3, '`@IsIn(..., { each: true })` بيرفض أي permission مش في الـ catalog.', '`@IsIn(..., { each: true })` rejects any permission outside the catalog.'],
            [20, 'الـ escalation check: كل permission في الطلب لازم تكون عند الـ actor.', 'The escalation check: every requested permission must be held by the actor.'],
            [25, 'الـ system roles (زي `Owner`) مش قابلة للتعديل عشان محدش يقفل الكل برّه النظام.', 'System roles (like `Owner`) are immutable so nobody can lock everyone out.'],
            [37, 'الـ invalidation بعد الـ commit مش جواه: لو الـ transaction فشلت ميبقاش فيه داعي.', 'Invalidate after commit, not inside: if the transaction fails there is nothing to invalidate.'],
          ],
          output: `
            PUT /admin/roles/r_42 { "name": "Accountant", "permissions": ["invoice:read", "user:manage"] }
            -> 403 { "code": "ESCALATION", "permissions": ["user:manage"] }
          `,
        }),
        mistake(
          "إنك تسمح للـ user يشيل آخر Owner أو يشيل `role:manage` من نفسه لو هو آخر واحد عنده. لازم invariant: دايماً فيه على الأقل user واحد active بالـ role ده.",
          "Allowing a user to remove the last Owner or strip `role:manage` from themselves when they are the last holder. Enforce an invariant: at least one active user always holds that role.",
        ),
      ]),
      sec('frontend-contract', t('الـ Contract مع الـ Frontend', 'The contract with the frontend'), [
        code('typescript', `
          @Get('me/permissions')
          async myPermissions(@CurrentUser() u: AuthUser) {
            return { permissions: [...(await this.perms.of(u.id))].sort() };
          }
        `, {
          output: `{ "permissions": ["invoice:approve", "invoice:read"] }`,
        }),
        p(
          "الـ frontend بيستخدم الـ list دي عشان يخفي الأزرار بس — ده UX مش security. الـ guard على السيرفر هو اللي بيحمي فعلاً.",
          "The frontend uses this list only to hide buttons — that is UX, not security. The server-side guard is what actually protects.",
        ),
        table(
          [t('القرار', 'Decision'), t('اخترنا', 'We chose'), t('ليه', 'Why')],
          [t('مكان الـ permissions', 'Where permissions live'), t('Redis cache، مش JWT', 'Redis cache, not JWT'), t('revocation فوري', 'Instant revocation')],
          [t('تعريف الـ permissions', 'Defining permissions'), t('code + sync', 'Code + sync'), t('type safety وكل permission مربوطة بـ endpoint', 'Type safety; each permission maps to an endpoint')],
          [t('تعريف الـ roles', 'Defining roles'), t('DB، من الـ UI', 'DB, via the UI'), t('بيتغير من غير deploy', 'Changes without a deploy')],
          [t('Ownership rules', 'Ownership rules'), t('في الـ service أو CASL', 'In the service or CASL'), t('محتاجة الـ resource نفسه', 'They need the resource itself')],
        ),
      ]),
      sec('testing', t('الـ Testing', 'Testing'), [
        ul(
          ["Unit: `PermissionsGuard` بـ mocked `PermissionService` — required فاضي، موجود، ناقص واحدة.", "Unit: `PermissionsGuard` with a mocked `PermissionService` — no requirement, all present, one missing."],
          ["Unit: الـ escalation check بـ `it.each` على مجموعات permissions.", "Unit: the escalation check via `it.each` over permission sets."],
          ["E2E: شيل permission من role ← الـ request الجاي من user عنده الـ role ده ياخد 403 فوراً (بيثبت الـ invalidation).", "E2E: remove a permission from a role → the next request by a user holding it gets 403 immediately (proves invalidation)."],
          ["Contract test: كل route عليها `@RequirePermissions` أو `@Public` — اعمل test بيلف على الـ routes بـ `DiscoveryService` ويفشل لو route مش متعلّمة.", "Contract test: every route has `@RequirePermissions` or `@Public` — a test walks routes via `DiscoveryService` and fails on any unmarked route."],
        ),
        best(
          "خلي الـ guard global بـ deny-by-default: route من غير `@RequirePermissions` ولا `@Public` ترجع 403. كده نسيان decorator بيقفل مش بيفتح.",
          "Make the guard global and deny-by-default: a route with neither `@RequirePermissions` nor `@Public` returns 403. Forgetting a decorator then fails closed, not open.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه مش بنحط الـ permissions جوه الـ access token؟', 'Why not embed permissions in the access token?'),
        options: [t('الـ JWT مبيقبلش arrays', 'JWT cannot hold arrays'), t('عشان سحب الصلاحية يسري فوراً بدل ما يستنى انتهاء الـ token', 'So revocation applies instantly instead of waiting for the token to expire'), t('للأمان من XSS', 'XSS protection'), t('الـ Passport بيمنع ده', 'Passport forbids it')],
        answer: 1,
        explanation: t('الـ token self-contained؛ أي حاجة جواه بتفضل صالحة لحد ما يخلص.', 'A token is self-contained; anything inside it stays valid until it expires.'),
        difficulty: 'intermediate',
      },
      {
        q: t('Admin عنده `role:manage` بس وبيحاول يعمل role فيه `user:manage`. المفروض يحصل إيه؟', 'An admin holding only `role:manage` tries to create a role with `user:manage`. What should happen?'),
        options: [t('ينجح', 'It succeeds'), t('403 — privilege escalation', '403 — privilege escalation'), t('400 validation', '400 validation'), t('يتعمل بس من غير الـ permission دي بصمت', 'It is created silently without that permission')],
        answer: 1,
        explanation: t('ماينفعش تدّي حاجة معندكش، والرفض لازم يبقى واضح مش صامت.', 'You cannot grant what you do not have, and the refusal must be explicit, not silent.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إمتى بنعمل invalidate للـ cache بتاع الصلاحيات؟', 'When do we invalidate the permission cache?'),
        options: [t('قبل الـ transaction', 'Before the transaction'), t('بعد الـ commit، لكل users الـ role', 'After commit, for every user of the role'), t('مش لازم، الـ TTL كفاية', 'Never, TTL suffices'), t('وقت الـ logout بس', 'Only at logout')],
        answer: 1,
        explanation: t('بعد الـ commit عشان الـ reload يشوف الداتا الجديدة، ولكل الـ users المتأثرين.', 'After commit so the reload sees the new data, and for every affected user.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Assign roles لـ user', 'Assign roles to a user'),
        difficulty: 'intermediate',
        requirements: [
          t('`PUT /admin/users/:id/roles` بياخد `roleIds[]`', '`PUT /admin/users/:id/roles` takes `roleIds[]`'),
          t('امنع الـ escalation: union permissions الـ roles الجديدة لازم تبقى subset من صلاحيات الـ actor', 'Prevent escalation: the union of the new roles\' permissions must be a subset of the actor\'s'),
          t('سجّل audit و invalidate الـ cache للـ user ده', 'Write an audit row and invalidate that user\'s cache'),
        ],
        solution: {
          lang: 'typescript',
          code: `async assign(userId: string, roleIds: string[], actorId: string) {
  const mine = await this.perms.of(actorId);
  const rows = await this.ds.getRepository(RolePermission).findBy({ roleId: In(roleIds) });
  const missing = [...new Set(rows.map((r) => r.permissionKey))].filter((p) => !mine.has(p));
  if (missing.length) throw new ForbiddenException({ code: 'ESCALATION', permissions: missing });

  await this.ds.transaction(async (em) => {
    await em.delete(UserRole, { userId });
    await em.insert(UserRole, roleIds.map((roleId) => ({ userId, roleId })));
    await em.insert(AuditLog, { actorId, action: 'user.roles', targetId: userId, data: { roleIds } });
  });
  await this.perms.invalidateUsers([userId]);
}`,
        },
        explanation: t('نفس قاعدة الـ escalation بتتطبق على الإسناد مش بس على تعديل الـ role.', 'The same escalation rule applies to assignment, not only to role editing.'),
      },
    ],
    interview: [
      {
        q: t('صمم نظام صلاحيات لـ SaaS فيه roles قابلة للتخصيص.', 'Design a permission system for a SaaS with customizable roles.'),
        a: t('Permissions ثابتة في الـ code (typed) ومتعمل لها sync في الـ DB؛ roles = مجموعات permissions في الـ DB؛ user_roles many-to-many (ولو multi-tenant يبقى فيها tenantId). Global guard deny-by-default بيقرا `@RequirePermissions`، والـ effective permissions متخزنة في Redis بـ TTL و explicit invalidation. Escalation check، audit log، system roles محمية، وownership rules في الـ service أو CASL.', 'Permissions are fixed in code (typed) and synced to the DB; roles are permission sets in the DB; user_roles many-to-many (with tenantId if multi-tenant). A deny-by-default global guard reads `@RequirePermissions`, effective permissions cached in Redis with TTL and explicit invalidation. Escalation check, audit log, protected system roles, and ownership rules in the service or CASL.'),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('إزاي تدعم multi-tenancy (نفس الـ user بـ roles مختلفة في كل org)؟', 'How would you support multi-tenancy (one user with different roles per org)?')],
      },
      {
        q: t('Roles ولا permissions في الـ `@` decorator على الـ route؟', 'Roles or permissions in the route decorator?'),
        a: t('Permissions. الـ route بتعبّر عن "محتاج إيه" مش "مين". لما تعمل role جديد مش محتاج تعدّل أي controller.', 'Permissions. A route expresses "what is needed", not "who". Creating a new role then requires no controller changes.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-auth-rbac', 'nestjs-guards', 'nestjs-project-tasks', 'security'],
    realWorld: [
      t('GitHub و AWS IAM و Slack كلهم بيفصلوا بين permissions ثابتة و roles/policies يعملها الـ admin.', 'GitHub, AWS IAM and Slack all separate fixed permissions from admin-defined roles/policies.'),
      t('ERPs مصرية كتير بتبيع نفس السيستم لشركات مختلفة وكل شركة بتعمل roles بتاعتها — بالظبط التصميم ده.', 'Many ERPs sell the same system to different companies, each defining its own roles — exactly this design.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 5. File upload & processing
  {
    id: 'nestjs-project-file-processing',
    title: t('مشروع: File Upload و Processing Service', 'Project: File Upload & Processing Service'),
    summary: t(
      'Service لرفع الصور والـ CSV: presigned uploads مباشرة لـ S3، تحقق من نوع الملف الحقيقي، processing في BullMQ workers (thumbnails بـ sharp، import CSV بالـ streaming)، progress وحالة كل ملف.',
      'A service for uploading images and CSVs: presigned uploads straight to S3, real file-type verification, processing in BullMQ workers (sharp thumbnails, streaming CSV import), with progress and per-file status.',
    ),
    difficulty: 'advanced',
    minutes: 23,
    group: G,
    prerequisites: ['nestjs-versioning-uploads-streaming', 'nestjs-queues-bullmq', 'nestjs-advanced-email-files'],
    objectives: [
      t('تختار بين multipart عبر السيرفر و presigned URL', 'Choose between multipart-through-server and presigned URLs'),
      t('تتحقق من الملفات بالـ magic bytes مش بالـ extension', 'Verify files by magic bytes, not extension'),
      t('تعمل processing تقيل في workers منفصلة بـ retries و progress', 'Run heavy processing in separate workers with retries and progress'),
      t('تعمل import لـ CSV كبير بالـ streaming من غير ما الـ memory تنفجر', 'Import a large CSV with streaming without exhausting memory'),
    ],
    sections: [
      sec('requirements', t('الـ Requirements والقرار الأول', 'Requirements and the first decision'), [
        p(
          "تطبيق عقارات: السمسار بيرفع 30 صورة للشقة (كل واحدة 8MB من الموبايل)، ومحتاجين thumbnails بـ 3 مقاسات. والـ admin بيرفع CSV فيه 200 ألف وحدة من مطوّر عقاري. لو كل ده عدّى من خلال الـ Nest process، الـ event loop هيتخنق والـ memory هتتملي.",
          "A real-estate app: an agent uploads 30 photos of an apartment (8MB each from a phone), and we need thumbnails in 3 sizes. An admin uploads a CSV with 200k units from a developer. If all of that flows through the Nest process, the event loop chokes and memory fills up.",
        ),
        table(
          [t('الأسلوب', 'Approach'), t('إزاي', 'How'), t('امتى', 'When')],
          [t('Multipart عبر Nest', 'Multipart through Nest'), t('`FileInterceptor` + Multer بيستقبل الملف', '`FileInterceptor` + Multer receives the file'), t('ملفات صغيرة (avatars < 2MB)، أو لازم تفحص قبل التخزين', 'Small files (avatars < 2MB), or when you must inspect before storing')],
          [t('Presigned URL', 'Presigned URL'), t('السيرفر يدي URL موقّع، والـ client يرفع لـ S3 مباشرة', 'The server issues a signed URL; the client uploads straight to S3'), t('ملفات كبيرة/كتير — السيرفر مش بيشيل ولا byte', 'Large/many files — the server carries zero bytes')],
        ),
        diagram(`
          sequenceDiagram
            participant C as Client
            participant API as Nest API
            participant S3 as S3 / MinIO
            participant Q as BullMQ
            participant W as Worker
            C->>API: POST /uploads intent name, type, size
            API->>API: validate + create row status=pending
            API-->>C: uploadUrl presigned PUT + uploadId
            C->>S3: PUT file bytes
            C->>API: POST /uploads/:id/complete
            API->>S3: HEAD object size check
            API->>Q: add process-upload jobId=uploadId
            Q->>W: process
            W->>S3: GET original, PUT thumbnails
            W->>API: status=ready via DB
        `),
      ]),
      sec('presign', t('الـ Upload intent والـ Presigned URL', 'Upload intent and presigned URL'), [
        code('typescript', `
          const ALLOWED = { 'image/jpeg': 15_000_000, 'image/png': 15_000_000, 'image/webp': 15_000_000, 'text/csv': 200_000_000 } as const;

          export class CreateUploadDto {
            @IsString() @MaxLength(200) fileName: string;
            @IsIn(Object.keys(ALLOWED)) contentType: keyof typeof ALLOWED;
            @IsInt() @Min(1) size: number;
          }

          @Injectable()
          export class UploadsService {
            constructor(
              private readonly s3: S3Client,
              @InjectRepository(Upload) private readonly repo: Repository<Upload>,
              @InjectQueue('uploads') private readonly queue: Queue,
              private readonly config: ConfigService,
            ) {}

            async createIntent(ownerId: string, dto: CreateUploadDto) {
              if (dto.size > ALLOWED[dto.contentType]) throw new PayloadTooLargeException();
              const key = \`raw/\${ownerId}/\${randomUUID()}\`;
              const upload = await this.repo.save({ ownerId, key, contentType: dto.contentType, size: dto.size, status: 'pending' });

              const url = await getSignedUrl(this.s3, new PutObjectCommand({
                Bucket: this.config.getOrThrow('S3_BUCKET'), Key: key,
                ContentType: dto.contentType, ContentLength: dto.size,
              }), { expiresIn: 300 });

              return { uploadId: upload.id, url, headers: { 'Content-Type': dto.contentType } };
            }
          }
        `, {
          notes: [
            [21, 'الـ key بيتولّد على السيرفر بـ UUID — اسم الملف بتاع الـ user عمره ما يدخل في الـ path (path traversal و collisions).', 'The key is generated server-side with a UUID — the user\'s filename never enters the path (path traversal and collisions).'],
            [26, 'الـ `ContentLength` و `ContentType` جزء من الـ signature: الـ client مايقدرش يرفع ملف أكبر أو بنوع تاني.', '`ContentLength` and `ContentType` are part of the signature: the client cannot upload a larger file or a different type.'],
            [27, 'الـ URL صالح 5 دقايق بس.', 'The URL is valid for only 5 minutes.'],
          ],
          output: `
            POST /uploads { "fileName": "living-room.jpg", "contentType": "image/jpeg", "size": 8123456 }
            -> 201 { "uploadId": "u_17", "url": "https://bucket.s3...&X-Amz-Signature=...", "headers": {...} }
          `,
        }),
        code('typescript', `
          async complete(ownerId: string, id: string) {
            const up = await this.repo.findOneBy({ id, ownerId, status: 'pending' });
            if (!up) throw new NotFoundException();
            const head = await this.s3.send(new HeadObjectCommand({ Bucket: this.bucket, Key: up.key }))
              .catch(() => { throw new BadRequestException('File was not uploaded'); });
            if (head.ContentLength !== up.size) throw new BadRequestException('Size mismatch');

            await this.repo.update(id, { status: 'queued' });
            await this.queue.add('process', { uploadId: id }, {
              jobId: id, attempts: 4, backoff: { type: 'exponential', delay: 5_000 }, removeOnComplete: 1000,
            });
            return { status: 'queued' };
          }
        `, {
          notes: [
            [9, '`jobId: id` بيخلي الـ complete idempotent: لو الـ client بعته مرتين مش هتتعمل job تانية.', '`jobId: id` makes complete idempotent: a second call does not create another job.'],
          ],
        }),
      ]),
      sec('worker', t('الـ Worker: magic bytes و sharp', 'The worker: magic bytes and sharp'), [
        p(
          "الـ `Content-Type` اللي جاي من الـ client مجرد كلام. حد ممكن يرفع `.exe` ويسميه `photo.jpg`. فأول حاجة الـ worker بيعملها: يقرا أول bytes من الملف ويتأكد من الـ signature الحقيقية (JPEG بيبدأ بـ `FF D8 FF`، PNG بـ `89 50 4E 47`).",
          "The client's `Content-Type` is just a claim. Someone can upload an `.exe` named `photo.jpg`. So the worker first reads the leading bytes and checks the real signature (JPEG starts with `FF D8 FF`, PNG with `89 50 4E 47`).",
        ),
        code('typescript', `
          @Processor('uploads', { concurrency: 4 })
          export class UploadProcessor extends WorkerHost {
            private readonly log = new Logger(UploadProcessor.name);
            constructor(private readonly storage: StorageService, private readonly uploads: UploadsRepo, private readonly csv: CsvImporter) { super(); }

            async process(job: Job<{ uploadId: string }>) {
              const up = await this.uploads.get(job.data.uploadId);
              await this.uploads.setStatus(up.id, 'processing');

              const head = await this.storage.readRange(up.key, 0, 4100);
              const type = await fileTypeFromBuffer(head);              // 'file-type' package
              const isCsv = up.contentType === 'text/csv' && !type;     // text has no magic bytes
              if (!isCsv && type?.mime !== up.contentType) {
                await this.uploads.fail(up.id, 'File content does not match its type');
                throw new UnrecoverableError('type mismatch');
              }

              if (isCsv) return this.csv.import(up, (p) => job.updateProgress(p));

              const original = await this.storage.getBuffer(up.key);
              const sizes = [{ name: 'sm', w: 320 }, { name: 'md', w: 960 }, { name: 'lg', w: 1920 }];
              const variants = await Promise.all(sizes.map(async ({ name, w }) => {
                const out = await sharp(original).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
                const key = up.key.replace('raw/', \`img/\${name}/\`) + '.webp';
                await this.storage.put(key, out, 'image/webp');
                return { name, key };
              }));
              await this.uploads.ready(up.id, { variants });
            }

            @OnWorkerEvent('failed')
            onFailed(job: Job, err: Error) {
              if (job.attemptsMade >= (job.opts.attempts ?? 1)) this.uploads.fail(job.data.uploadId, err.message);
              this.log.warn(\`upload \${job.data.uploadId} failed: \${err.message}\`);
            }
          }
        `, {
          notes: [
            [1, '`concurrency: 4`: sharp بيستخدم libvips threads؛ زوّد العدد بحذر وراقب الـ CPU.', '`concurrency: 4`: sharp uses libvips threads; raise it cautiously while watching CPU.'],
            [14, '`UnrecoverableError` بيقول لـ BullMQ متعملش retry — ملف مزوّر مش هيتصلّح بالمحاولة تاني.', '`UnrecoverableError` tells BullMQ not to retry — a forged file will not fix itself.'],
            [21, '`.rotate()` من غير args بيطبّق الـ EXIF orientation، وبيشيل الـ EXIF (فيه GPS location!).', '`.rotate()` with no args applies EXIF orientation, and the output drops EXIF (which contains GPS location!).'],
          ],
        }),
        warn(
          "الـ worker في process منفصل (نفس الـ image، entrypoint تاني `node dist/worker.js` بـ `NestFactory.createApplicationContext`). كده الـ image processing التقيل مش بيأثر على latency الـ API.",
          "Run the worker as a separate process (same image, different entrypoint `node dist/worker.js` using `NestFactory.createApplicationContext`). Heavy image processing then never affects API latency.",
        ),
      ]),
      sec('csv', t('Import CSV كبير بالـ streaming', 'Streaming a large CSV import'), [
        code('typescript', `
          @Injectable()
          export class CsvImporter {
            constructor(private readonly storage: StorageService, private readonly ds: DataSource) {}

            async import(up: Upload, progress: (p: number) => Promise<void>) {
              const body = await this.storage.getStream(up.key);
              const parser = body.pipe(parse({ columns: true, skip_empty_lines: true, trim: true }));

              let batch: UnitRow[] = [];
              let line = 0, bytes = 0;
              const errors: { line: number; message: string }[] = [];
              body.on('data', (c: Buffer) => (bytes += c.length));

              for await (const record of parser) {
                line++;
                const row = plainToInstance(UnitRow, record);
                const errs = await validate(row);
                if (errs.length) { if (errors.length < 1000) errors.push({ line, message: Object.values(errs[0].constraints!)[0] }); continue; }
                batch.push(row);
                if (batch.length === 1000) {
                  await this.flush(batch);
                  batch = [];
                  await progress(Math.round((bytes / up.size) * 100));
                }
              }
              if (batch.length) await this.flush(batch);
              return { imported: line - errors.length, errors };
            }

            private flush(rows: UnitRow[]) {
              return this.ds.createQueryBuilder().insert().into(Unit).values(rows)
                .orUpdate(['price', 'status'], ['external_id']).execute();
            }
          }
        `, {
          notes: [
            [7, '`csv-parse` بيقرا الـ stream chunk بـ chunk — الـ memory ثابتة مهما كان حجم الملف.', '`csv-parse` reads the stream chunk by chunk — memory stays flat regardless of file size.'],
            [14, '`for await` بيحترم الـ backpressure: مش هيقرا أكتر لحد ما الـ flush يخلص.', '`for await` respects backpressure: it will not read more until the flush completes.'],
            [18, 'Row غلط مايوقفش الـ import كله؛ بنجمع أول 1000 error للـ report.', 'A bad row does not abort the import; we collect the first 1000 errors for a report.'],
            [33, 'Upsert بـ `external_id` بيخلي إعادة الـ import (بعد retry) آمنة — idempotent.', 'Upserting on `external_id` makes re-running the import (after a retry) safe — idempotent.'],
          ],
          output: `
            GET /uploads/u_88  -> { "status": "processing", "progress": 64 }
            GET /uploads/u_88  -> { "status": "ready", "result": { "imported": 199874, "errors": [ { "line": 1203, "message": "price must be a positive number" } ] } }
          `,
        }),
        mistake(
          "`fs.readFileSync` أو `getBuffer` لملف CSV حجمه 200MB، وبعدين `split('\\n')`. ده بيعمل 3-4 نسخ في الـ memory ويوقع الـ worker بـ OOM.",
          "`fs.readFileSync` or `getBuffer` on a 200MB CSV, then `split('\\n')`. That creates 3-4 copies in memory and crashes the worker with OOM.",
        ),
      ]),
      sec('security-testing', t('الـ Security والـ Testing والـ Deployment', 'Security, testing and deployment'), [
        ul(
          ["الـ bucket private؛ القراءة بـ presigned GET قصير أو CDN بـ signed cookies.", "The bucket is private; reads use short presigned GETs or a CDN with signed cookies."],
          ["Rate limit على `POST /uploads` وحد أقصى لعدد الـ pending uploads لكل user.", "Rate limit `POST /uploads` and cap pending uploads per user."],
          ["Lifecycle rule في S3 تمسح `raw/` اللي `pending` أكتر من يوم (uploads متسابة).", "An S3 lifecycle rule deletes stale `raw/` objects older than a day (abandoned uploads)."],
          ["SVG ممنوع كـ image (ممكن يكون فيه JavaScript ← stored XSS).", "SVG is not accepted as an image (it can contain JavaScript → stored XSS)."],
          ["Tests: MinIO في Testcontainers؛ processor test بـ JPEG حقيقي صغير وبـ ملف نصي متسمّي `.jpg` (لازم يفشل من غير retry).", "Tests: MinIO in Testcontainers; a processor test with a tiny real JPEG and with a text file named `.jpg` (must fail without retries)."],
          ["Deploy: deployment للـ API و deployment للـ workers، والـ workers بيعملوا autoscale على طول الـ queue.", "Deploy: one deployment for the API and one for workers; workers autoscale on queue length."],
        ),
        best(
          "الـ status لكل upload في الـ DB (`pending → queued → processing → ready/failed`) هو الـ contract مع الـ frontend. ممكن تضيف WebSocket event أو SSE لما يتغير بدل الـ polling.",
          "Each upload's status in the DB (`pending → queued → processing → ready/failed`) is the contract with the frontend. You can push a WebSocket event or SSE on change instead of polling.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ميزة الـ presigned URL الأساسية؟', 'The main advantage of presigned URLs?'),
        options: [t('أأمن من HTTPS', 'Safer than HTTPS'), t('الـ bytes مش بتعدّي على السيرفر بتاعك', 'Bytes never pass through your server'), t('مفيش حاجة لـ validation', 'No validation needed'), t('أرخص في الـ DB', 'Cheaper DB')],
        answer: 1,
        explanation: t('الـ client بيرفع لـ S3 مباشرة؛ الـ API بيوقّع بس ويتحقق بعدين.', 'The client uploads directly to S3; the API only signs and verifies afterwards.'),
        difficulty: 'beginner',
      },
      {
        q: t('إزاي تعرف نوع الملف الحقيقي؟', 'How do you determine a file\'s real type?'),
        options: [t('الـ extension', 'The extension'), t('الـ Content-Type header', 'The Content-Type header'), t('الـ magic bytes في أول الملف', 'The magic bytes at the start of the file'), t('حجم الملف', 'The file size')],
        answer: 2,
        explanation: t('الـ extension والـ header بيتحكم فيهم الـ client؛ الـ magic bytes جزء من المحتوى نفسه.', 'The extension and header are client-controlled; magic bytes are part of the content itself.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `UnrecoverableError` في حالة type mismatch؟', 'Why `UnrecoverableError` on a type mismatch?'),
        options: [t('أسرع', 'Faster'), t('عشان مفيش فايدة من الـ retry', 'Because retrying cannot help'), t('عشان يمسح الملف', 'To delete the file'), t('الـ BullMQ بيطلبها', 'BullMQ requires it')],
        answer: 1,
        explanation: t('الـ retries للأخطاء المؤقتة (network)، مش للأخطاء الـ deterministic.', 'Retries are for transient errors (network), not deterministic ones.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Error report للـ CSV', 'CSV error report'),
        difficulty: 'intermediate',
        requirements: [
          t('لو فيه errors، اكتبها في CSV جديد (line, message) على S3', 'If there are errors, write them to a new CSV (line, message) on S3'),
          t('رجّع presigned GET URL صالح ساعة في `GET /uploads/:id`', 'Return a one-hour presigned GET URL in `GET /uploads/:id`'),
        ],
        solution: {
          lang: 'typescript',
          code: `const csv = ['line,message', ...errors.map((e) => \`\${e.line},"\${e.message.replace(/"/g, '""')}"\`)].join('\\n');
const reportKey = up.key.replace('raw/', 'reports/') + '.csv';
await this.storage.put(reportKey, Buffer.from(csv), 'text/csv');
await this.uploads.ready(up.id, { imported, errorReportKey: reportKey });

// in GET /uploads/:id
const errorReportUrl = up.errorReportKey
  ? await getSignedUrl(this.s3, new GetObjectCommand({ Bucket: this.bucket, Key: up.errorReportKey }), { expiresIn: 3600 })
  : null;`,
        },
        explanation: t('خلي بالك من الـ escaping للـ quotes في CSV، والـ URL بيتولّد وقت الطلب مش بيتخزن.', 'Mind CSV quote escaping, and generate the URL at request time rather than storing it.'),
      },
    ],
    interview: [
      {
        q: t('صمم service لرفع ومعالجة ملفات كبيرة في Nest.', 'Design a service for uploading and processing large files in Nest.'),
        a: t('Presigned PUT لـ S3 بعد validation للنوع والحجم، row في الـ DB بـ status، endpoint `complete` بيعمل HEAD ويضيف BullMQ job بـ jobId ثابت. Worker منفصل بيتحقق من الـ magic bytes ويعمل processing (sharp / streaming parse) بـ retries و progress، والنتيجة في الـ DB. Bucket private، lifecycle للـ uploads المتسابة، وautoscale للـ workers على طول الـ queue.', 'Presigned PUT to S3 after type and size validation, a DB row with a status, a `complete` endpoint that HEADs the object and enqueues a BullMQ job with a fixed jobId. A separate worker checks magic bytes and processes (sharp / streaming parse) with retries and progress, storing results in the DB. Private bucket, lifecycle rules for abandoned uploads, and workers autoscaled on queue length.'),
        level: 'advanced',
        kind: 'scenario',
      },
      {
        q: t('إزاي تعالج CSV فيه مليون سطر من غير OOM؟', 'How do you process a million-line CSV without OOM?'),
        a: t('Stream من الـ storage لـ `csv-parse`، `for await` عشان الـ backpressure، batches من 1000 بـ bulk insert/upsert، والـ validation لكل row مع تجميع الـ errors بدل ما توقف.', 'Stream from storage into `csv-parse`, use `for await` for backpressure, batch 1000 rows into bulk insert/upsert, and validate per row while collecting errors instead of aborting.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-versioning-uploads-streaming', 'nestjs-queues-bullmq', 'nestjs-queues-reliability', 'nestjs-project-notifications'],
    realWorld: [
      t('Instagram و Airbnb بيرفعوا الصور مباشرة للـ storage وبيعملوا الـ resizing في pipelines منفصلة.', 'Instagram and Airbnb upload photos directly to storage and resize them in separate pipelines.'),
      t('أنظمة الـ HR والـ ERP بتعمل bulk import لـ Excel/CSV بنفس الطريقة: job، progress bar، و error report.', 'HR and ERP systems do bulk Excel/CSV imports the same way: a job, a progress bar and an error report.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 6. Notification system
  {
    id: 'nestjs-project-notifications',
    title: t('مشروع: Notification System بـ Background Jobs', 'Project: Notification System with Background Jobs'),
    summary: t(
      'نظام إشعارات multi-channel (in-app، email، SMS، push): domain events ← fan-out ← queue لكل channel، user preferences، templates، rate limiting و deduplication، outbox pattern، وتوصيل real-time.',
      'A multi-channel notification system (in-app, email, SMS, push): domain events → fan-out → one queue per channel, user preferences, templates, rate limiting and deduplication, the outbox pattern, and real-time delivery.',
    ),
    difficulty: 'advanced',
    minutes: 24,
    group: G,
    prerequisites: ['nestjs-queues-bullmq', 'nestjs-queues-reliability', 'nestjs-realtime-gateways'],
    objectives: [
      t('تفصل "حصل إيه" (event) عن "مين يتبلّغ وإزاي" (notification policy)', 'Separate "what happened" (event) from "who is told and how" (notification policy)'),
      t('تبني queue لكل channel بـ retries و rate limits مستقلة', 'Build one queue per channel with independent retries and rate limits'),
      t('تضمن إن مفيش event بيضيع بالـ outbox pattern', 'Guarantee no event is lost with the outbox pattern'),
      t('تحترم user preferences والـ quiet hours وتمنع التكرار', 'Respect user preferences and quiet hours and prevent duplicates'),
    ],
    sections: [
      sec('requirements', t('الـ Requirements', 'Requirements'), [
        p(
          "تطبيق توصيل أكل: لما الـ order يتأكد، العميل ياخد push و in-app؛ لما المندوب يقرب، SMS؛ والإيصال على الإيميل. ولو الـ SMS provider وقع، الـ push والإيميل لازم يكملوا عادي. ولو العميل قافل الـ marketing emails، مايوصلوش أبداً.",
          "A food-delivery app: when an order is confirmed, the customer gets push and in-app; when the courier is near, SMS; and the receipt by email. If the SMS provider is down, push and email must carry on. If the customer opted out of marketing emails, they must never receive them.",
        ),
        table(
          [t('Channel', 'Channel'), t('Provider', 'Provider'), t('Rate limit', 'Rate limit'), t('ملاحظات', 'Notes')],
          ['in-app', t('Postgres + WebSocket', 'Postgres + WebSocket'), t('مفيش', 'None'), t('مصدر الـ inbox وعدد الـ unread', 'Source of the inbox and unread count')],
          ['email', 'SES / SMTP', '14/s', t('templates بـ MJML/Handlebars', 'MJML/Handlebars templates')],
          ['sms', t('Twilio / provider محلي', 'Twilio / local provider'), '10/s', t('غالي — للحاجات المهمة بس', 'Expensive — critical only')],
          ['push', 'FCM / APNs', '500/s', t('tokens بتبوظ ولازم تتشال', 'Tokens go stale and must be pruned')],
        ),
      ]),
      sec('architecture', t('الـ Architecture', 'Architecture'), [
        diagram(`
          flowchart LR
            O["OrdersService"] -->|"same TX"| OB[("outbox")]
            OB --> RL["Outbox relay"]
            RL --> FQ["queue: notify.fanout"]
            FQ --> F["FanoutProcessor: prefs + templates"]
            F --> E["queue: notify.email"]
            F --> S["queue: notify.sms"]
            F --> P["queue: notify.push"]
            F --> I["in-app insert + WS emit"]
            E --> EW["EmailProcessor"]
            S --> SW["SmsProcessor"]
            P --> PW["PushProcessor"]
        `),
        p(
          "ليه queue لكل channel؟ عشان الـ isolation: لو الـ SMS provider بطيء أو واقع، الـ jobs بتاعته بتتراكم وتعمل retry في الـ queue بتاعتها لوحدها، والإيميلات بتخرج عادي. وكل queue ليها `limiter` و `concurrency` مناسبين للـ provider بتاعها.",
          "Why one queue per channel? Isolation: if the SMS provider is slow or down, its jobs pile up and retry in their own queue while emails keep flowing. Each queue gets a `limiter` and `concurrency` suited to its provider.",
        ),
      ]),
      sec('outbox', t('الـ Outbox: مفيش event بيضيع', 'The outbox: no event is lost'), [
        p(
          "لو عملت `await repo.save(order)` وبعدها `await queue.add(...)`، والـ process وقع بينهم — الـ order اتأكد والعميل ماخدش إشعار. ولو عكست الترتيب، ممكن الإشعار يروح والـ order يعمل rollback. الحل: تكتب الـ event في جدول `outbox` **في نفس الـ transaction**، و relay منفصل ينقله للـ queue.",
          "If you `await repo.save(order)` then `await queue.add(...)`, and the process dies in between — the order is confirmed and the customer never hears. Reverse the order and the notification may go out while the order rolls back. The fix: write the event into an `outbox` table **in the same transaction**, and a separate relay moves it to the queue.",
        ),
        code('typescript', `
          // inside OrdersService.confirm()
          await this.ds.transaction(async (em) => {
            await em.update(Order, { id, status: 'pending' }, { status: 'confirmed' });
            await em.insert(Outbox, {
              type: 'order.confirmed',
              payload: { orderId: id, userId: order.userId, total: order.totalCents },
            });
          });

          @Injectable()
          export class OutboxRelay {
            constructor(private readonly ds: DataSource, @InjectQueue('notify.fanout') private readonly fanout: Queue) {}

            @Interval(1000)
            async drain() {
              await this.ds.transaction(async (em) => {
                const rows = await em.query(\`
                  SELECT id, type, payload FROM outbox
                  WHERE published_at IS NULL ORDER BY id LIMIT 100
                  FOR UPDATE SKIP LOCKED\`);
                if (!rows.length) return;
                await this.fanout.addBulk(rows.map((r) => ({ name: r.type, data: r.payload, opts: { jobId: \`outbox:\${r.id}\` } })));
                await em.query('UPDATE outbox SET published_at = now() WHERE id = ANY($1)', [rows.map((r) => r.id)]);
              });
            }
          }
        `, {
          notes: [
            [5, 'الـ insert في الـ outbox جزء من نفس الـ transaction: يا الاتنين يحصلوا يا ولا واحد.', 'The outbox insert is part of the same transaction: both happen or neither does.'],
            [14, '`@Interval` من `@nestjs/schedule`. في production ممكن تستبدله بـ Postgres `LISTEN/NOTIFY` أو Debezium.', '`@Interval` comes from `@nestjs/schedule`. In production you could replace it with Postgres `LISTEN/NOTIFY` or Debezium.'],
            [20, '`SKIP LOCKED` بيخلي أكتر من instance يشتغلوا مع بعض من غير ما ياخدوا نفس الـ rows.', '`SKIP LOCKED` lets several instances run together without grabbing the same rows.'],
            [22, 'لو الـ process وقع بعد `addBulk` وقبل الـ UPDATE، الـ rows هتتبعت تاني — والـ `jobId` الثابت بيمنع التكرار في BullMQ. ده at-least-once + dedup.', 'If the process dies after `addBulk` but before the UPDATE, the rows are sent again — the fixed `jobId` prevents duplicates in BullMQ. That is at-least-once plus dedup.'],
          ],
        }),
      ]),
      sec('fanout', t('الـ Fan-out: preferences و templates', 'Fan-out: preferences and templates'), [
        code('typescript', `
          const POLICY: Record<string, { category: 'transactional' | 'marketing'; channels: Channel[] }> = {
            'order.confirmed':   { category: 'transactional', channels: ['in_app', 'push', 'email'] },
            'courier.nearby':    { category: 'transactional', channels: ['push', 'sms'] },
            'promo.weekend':     { category: 'marketing',     channels: ['email', 'push'] },
          };

          @Processor('notify.fanout')
          export class FanoutProcessor extends WorkerHost {
            constructor(
              private readonly prefs: PreferencesService,
              private readonly templates: TemplateService,
              private readonly inApp: InAppService,
              @InjectQueue('notify.email') private readonly email: Queue,
              @InjectQueue('notify.sms') private readonly sms: Queue,
              @InjectQueue('notify.push') private readonly push: Queue,
            ) { super(); }

            async process(job: Job) {
              const policy = POLICY[job.name];
              if (!policy) return;
              const user = await this.prefs.load(job.data.userId);
              const channels = policy.channels.filter((c) => user.allows(c, policy.category));
              const delay = policy.category === 'marketing' ? user.msUntilQuietHoursEnd() : 0;

              for (const ch of channels) {
                const msg = await this.templates.render(job.name, ch, user.locale, job.data);
                const opts = { jobId: \`\${job.id}:\${ch}\`, delay };
                if (ch === 'in_app') await this.inApp.create(user.id, msg);
                if (ch === 'email') await this.email.add('send', { to: user.email, ...msg }, opts);
                if (ch === 'sms' && user.phone) await this.sms.add('send', { to: user.phone, text: msg.text }, opts);
                if (ch === 'push') await this.push.add('send', { userId: user.id, ...msg }, opts);
              }
            }
          }
        `, {
          notes: [
            [1, 'الـ policy بتعرّف لكل event: الـ category والـ channels. ده الـ "مين يتبلّغ وإزاي".', 'The policy defines, per event, the category and channels — the "who is told and how".'],
            [22, 'الـ transactional بيعدّي دايماً؛ الـ marketing لازم opt-in صريح لكل channel.', 'Transactional always passes; marketing requires an explicit per-channel opt-in.'],
            [23, 'الـ marketing جوه quiet hours (مثلاً 11 بالليل لـ 9 الصبح) بيتأجل بـ delayed job.', 'Marketing within quiet hours (e.g. 11pm–9am) is postponed via a delayed job.'],
            [27, 'الـ `jobId` = event + channel: لو الـ fanout نفسه عمل retry، مفيش إيميل هيتبعت مرتين.', 'The `jobId` = event + channel: if fan-out itself retries, no email is sent twice.'],
            [26, 'الـ template حسب الـ locale: عميل عربي ياخد "طلبك اتأكد" وأجنبي ياخد "Your order is confirmed".', 'Templates are per locale: an Arabic user gets the Arabic text, others get "Your order is confirmed".'],
          ],
        }),
      ]),
      sec('channels', t('الـ Channel workers والـ real-time', 'Channel workers and real-time'), [
        code('typescript', `
          @Processor('notify.sms', { concurrency: 5, limiter: { max: 10, duration: 1000 } })
          export class SmsProcessor extends WorkerHost {
            constructor(private readonly provider: SmsProvider) { super(); }
            async process(job: Job<{ to: string; text: string }>) {
              try {
                await this.provider.send(job.data.to, job.data.text);
              } catch (e) {
                if (e instanceof InvalidNumberError) throw new UnrecoverableError(e.message);
                throw e;                                   // transient -> retry with backoff
              }
            }
          }

          @Injectable()
          export class InAppService {
            constructor(@InjectRepository(Notification) private readonly repo: Repository<Notification>, private readonly gw: NotificationsGateway) {}
            async create(userId: string, msg: RenderedMessage) {
              const n = await this.repo.save({ userId, title: msg.title, body: msg.text, readAt: null });
              this.gw.server.to(\`user:\${userId}\`).emit('notification', n);
            }
          }
        `, {
          notes: [
            [1, 'الـ `limiter` global على مستوى الـ queue كلها (عبر كل الـ workers) — بيحترم حد الـ provider.', 'The `limiter` is global across the whole queue (all workers) — it honours the provider\'s limit.'],
            [8, 'رقم غلط مش هيصح بالـ retry؛ timeout من الـ provider هيصح.', 'An invalid number will not fix itself on retry; a provider timeout might.'],
            [19, 'الـ room `user:<id>` بيوصل لكل tabs و devices الـ user، ومع Redis adapter بيشتغل عبر كل الـ instances.', 'The `user:<id>` room reaches all the user\'s tabs and devices, and with the Redis adapter works across instances.'],
          ],
        }),
        code('typescript', `
          @Get('notifications')
          list(@CurrentUser() u: AuthUser, @Query() q: CursorQuery) {
            return this.inbox.list(u.id, q);               // cursor pagination, newest first
          }

          @Get('notifications/unread-count')
          unread(@CurrentUser() u: AuthUser) {
            return this.inbox.unreadCount(u.id);           // partial index: WHERE read_at IS NULL
          }

          @Post('notifications/read')
          markRead(@CurrentUser() u: AuthUser, @Body() dto: MarkReadDto) {
            return this.inbox.markRead(u.id, dto.ids);     // always filter by userId
          }
        `, { title: t('الـ Inbox API', 'The inbox API') }),
        mistake(
          "إنك تبعت الإيميل جوه الـ HTTP request (`await mailer.send()` في الـ controller). أي بطء في الـ SMTP بيبقى latency للـ user، وأي فشل بيضيع الإيميل.",
          "Sending the email inside the HTTP request (`await mailer.send()` in the controller). Any SMTP slowness becomes user latency, and any failure loses the email.",
        ),
      ]),
      sec('ops-testing', t('الـ Testing والـ Operations', 'Testing and operations'), [
        ul(
          ["Unit: الـ fanout مع preferences مختلفة — marketing لـ user عامل opt-out ← ولا job.", "Unit: fan-out with varied preferences — marketing for an opted-out user → no jobs."],
          ["Integration: اقتل الـ process بعد الـ `addBulk` وقبل الـ UPDATE ← الـ relay التاني يعيد، ومفيش duplicate jobs.", "Integration: kill the process after `addBulk` and before the UPDATE → the next relay re-sends, with no duplicate jobs."],
          ["Metrics: طول كل queue، failed jobs، و latency من الـ event للتوصيل؛ alert لو `notify.sms` failed > 5%.", "Metrics: each queue's length, failed jobs, and event-to-delivery latency; alert if `notify.sms` failures exceed 5%."],
          ["Push tokens: لو FCM رجّع `UNREGISTERED` امسح الـ token فوراً.", "Push tokens: when FCM returns `UNREGISTERED`, delete the token immediately."],
          ["Bull Board ورا admin guard عشان تشوف وتعيد الـ failed jobs.", "Bull Board behind an admin guard to inspect and retry failed jobs."],
        ),
        best(
          "خلي الـ domain modules (Orders، Payments) ماتعرفش حاجة عن الإيميل والـ SMS. بيكتبوا event وخلاص. كده إضافة channel جديد (WhatsApp مثلاً) تغيير في NotificationsModule بس.",
          "Keep domain modules (Orders, Payments) unaware of email and SMS. They write an event and that is it. Adding a new channel (WhatsApp, say) then touches NotificationsModule only.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الـ outbox pattern بيحل مشكلة إيه؟', 'What problem does the outbox pattern solve?'),
        options: [t('بطء الـ DB', 'DB slowness'), t('الـ dual write: الـ DB والـ queue مش في transaction واحدة', 'The dual write: the DB and queue are not in one transaction'), t('الـ XSS', 'XSS'), t('الـ rate limiting', 'Rate limiting')],
        answer: 1,
        explanation: t('الـ event بيتكتب مع الـ data في نفس الـ transaction، وبعدين يتنقل للـ queue at-least-once.', 'The event is written with the data in the same transaction, then moved to the queue at-least-once.'),
        difficulty: 'advanced',
      },
      {
        q: t('ليه queue منفصلة لكل channel؟', 'Why a separate queue per channel?'),
        options: [t('BullMQ مايدعمش أكتر من job type', 'BullMQ does not support several job types'), t('isolation للأعطال و rate limits مستقلة', 'Failure isolation and independent rate limits'), t('أرخص في Redis', 'Cheaper in Redis'), t('مفيش سبب', 'No reason')],
        answer: 1,
        explanation: t('عطل الـ SMS مايأخرش الإيميل، وكل provider ليه حدوده.', 'An SMS outage does not delay email, and each provider has its own limits.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`FOR UPDATE SKIP LOCKED` في الـ relay بيعمل إيه؟', 'What does `FOR UPDATE SKIP LOCKED` do in the relay?'),
        options: [t('بيمسح الـ rows', 'Deletes rows'), t('كل instance بياخد rows مختلفة من غير ما يستنى', 'Each instance grabs different rows without waiting'), t('بيقفل الجدول كله', 'Locks the whole table'), t('بيعمل cache', 'Caches')],
        answer: 1,
        explanation: t('الـ rows المقفولة عند instance تاني بتتخطّى بدل ما تستناها.', 'Rows locked by another instance are skipped rather than waited on.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Digest emails', 'Digest emails'),
        difficulty: 'advanced',
        requirements: [
          t('الـ user يقدر يختار "digest يومي" بدل إيميل لكل event', 'A user can choose a "daily digest" instead of one email per event'),
          t('خزّن الـ notifications المؤجلة، وجمّعها في إيميل واحد الساعة 9 الصبح بتوقيت الـ user', 'Store deferred notifications and bundle them into one email at 9am in the user\'s timezone'),
        ],
        hints: [t('BullMQ repeatable job أو delayed job لكل user مع jobId فيه التاريخ', 'A BullMQ repeatable job or a per-user delayed job with the date in its jobId')],
        solution: {
          lang: 'typescript',
          code: `// in FanoutProcessor, email branch
if (user.emailMode === 'digest' && policy.category !== 'critical') {
  await this.pending.insert({ userId: user.id, title: msg.title, body: msg.text });
  const runAt = user.nextLocal(9, 0);                     // Date of next 9:00 in user tz
  await this.email.add('digest', { userId: user.id }, {
    jobId: \`digest:\${user.id}:\${runAt.toISOString().slice(0, 10)}\`,
    delay: runAt.getTime() - Date.now(),
  });
}

// EmailProcessor
if (job.name === 'digest') {
  const items = await this.pending.takeAll(job.data.userId);   // DELETE ... RETURNING
  if (items.length) await this.mailer.send(digestTemplate(items));
}`,
        },
        explanation: t('الـ jobId فيه اليوم، فأي عدد events في نفس اليوم بيعمل job digest واحدة بس.', 'The jobId includes the day, so any number of events that day yields a single digest job.'),
      },
    ],
    interview: [
      {
        q: t('صمم notification system بيدعم email و SMS و push و in-app.', 'Design a notification system supporting email, SMS, push and in-app.'),
        a: t('Domain events بتتكتب في outbox في نفس الـ transaction؛ relay بينقلها لـ fanout queue؛ الـ fanout بيطبّق policy + preferences + quiet hours + locale templates ويحط job لكل channel بـ jobId deterministic؛ queue لكل channel بـ limiter و retries و UnrecoverableError للأخطاء الدائمة؛ in-app في Postgres مع WebSocket rooms؛ metrics و DLQ و Bull Board.', 'Domain events go into an outbox in the same transaction; a relay moves them to a fan-out queue; fan-out applies policy + preferences + quiet hours + locale templates and enqueues one job per channel with a deterministic jobId; one queue per channel with a limiter, retries and UnrecoverableError for permanent failures; in-app stored in Postgres with WebSocket rooms; metrics, DLQ and Bull Board.'),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('إزاي تضمن exactly-once؟', 'How would you guarantee exactly-once?')],
      },
      {
        q: t('At-least-once delivery معناها إيه للـ consumer؟', 'What does at-least-once delivery imply for the consumer?'),
        a: t('إن نفس الرسالة ممكن توصل أكتر من مرة، فالـ consumer لازم يبقى idempotent: dedup بـ jobId/event id، أو عمليات طبيعتها idempotent زي upsert و conditional update.', 'The same message may arrive more than once, so the consumer must be idempotent: dedup via jobId/event id, or naturally idempotent operations like upserts and conditional updates.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-queues-reliability', 'nestjs-realtime-gateways', 'nestjs-project-chat', 'nestjs-project-ecommerce', 'caching-messaging'],
    realWorld: [
      t('تطبيقات التوصيل والبنوك بتفصل الـ transactional عن الـ marketing قانونياً — الـ OTP لازم يوصل حتى لو الـ user قافل كل الإعلانات.', 'Delivery and banking apps legally separate transactional from marketing — an OTP must arrive even if the user disabled all promotions.'),
      t('خدمات زي Novu و Knock مبنية على نفس فكرة fan-out + per-channel workers + preferences.', 'Services like Novu and Knock are built on the same idea of fan-out + per-channel workers + preferences.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 7. Real-time chat
  {
    id: 'nestjs-project-chat',
    title: t('مشروع: Real-time Chat Application', 'Project: Real-time Chat Application'),
    summary: t(
      'Chat زي WhatsApp مصغّر: conversations و members، Socket.IO gateway بـ JWT auth، رسائل مرتبة بـ sequence per conversation، client message IDs للـ dedup، typing و presence و read receipts، و scaling بـ Redis adapter.',
      'A mini WhatsApp: conversations and members, a Socket.IO gateway with JWT auth, per-conversation sequenced messages, client message IDs for dedup, typing, presence and read receipts, scaled with the Redis adapter.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: G,
    prerequisites: ['nestjs-realtime-gateways', 'nestjs-realtime-chat-scaling', 'nestjs-project-auth-api'],
    objectives: [
      t('تفصل الـ persistence (REST/DB) عن الـ delivery (WebSocket)', 'Separate persistence (REST/DB) from delivery (WebSocket)'),
      t('تضمن ترتيب الرسائل ومنع التكرار مع reconnects', 'Guarantee message ordering and prevent duplicates across reconnects'),
      t('تطبّق authz على كل event مش بس على الـ connection', 'Apply authorization on every event, not only on connect'),
      t('تعمل sync للرسائل الفايتة بعد انقطاع الشبكة', 'Sync missed messages after a network drop'),
    ],
    sections: [
      sec('requirements', t('الـ Requirements', 'Requirements'), [
        p(
          "Chat داخلي لشركة: محادثات 1:1 وجروبات لحد 500 عضو. الموبايل في المترو بيفصل ويرجع كل شوية — يعني reconnects كتير، ورسائل ممكن تتبعت مرتين، وأهم حاجة: محدش يشوف رسايل محادثة هو مش عضو فيها.",
          "An internal company chat: 1:1 conversations and groups up to 500 members. Phones on the metro disconnect and reconnect constantly — so many reconnects, messages that may be sent twice, and above all: nobody may see messages of a conversation they do not belong to.",
        ),
        ul(
          ["إرسال واستقبال لحظي، وترتيب ثابت للرسائل جوه كل محادثة.", "Instant send/receive with a stable message order within each conversation."],
          ["History بـ pagination، وsync للفايت بعد الـ reconnect.", "Paginated history and catch-up sync after reconnect."],
          ["Typing indicator، online/offline، و read receipts (آخر رسالة اتقرت).", "Typing indicator, online/offline, and read receipts (last read message)."],
          ["أكتر من instance ورا load balancer.", "Multiple instances behind a load balancer."],
        ),
      ]),
      sec('schema', t('الـ Schema والترتيب', 'Schema and ordering'), [
        diagram(`
          erDiagram
            CONVERSATION ||--o{ MEMBER : has
            USER ||--o{ MEMBER : joins
            CONVERSATION ||--o{ MESSAGE : contains
            CONVERSATION {
              uuid id
              string type
              bigint lastSeq
            }
            MEMBER {
              uuid conversationId
              uuid userId
              bigint lastReadSeq
            }
            MESSAGE {
              uuid id
              uuid conversationId
              bigint seq
              uuid senderId
              string clientMsgId
              text body
            }
        `),
        p(
          "الترتيب بالـ `createdAt` مش مضمون: ساعتين سيرفرين ممكن يختلفوا بـ milliseconds، ورسالتين في نفس الـ ms. فبنستخدم `seq` متزايد لكل محادثة، بيتولّد atomically بـ `UPDATE conversations SET last_seq = last_seq + 1 ... RETURNING last_seq`.",
          "Ordering by `createdAt` is not guaranteed: two servers' clocks can differ by milliseconds, and two messages can share the same ms. So we use a per-conversation increasing `seq`, generated atomically with `UPDATE conversations SET last_seq = last_seq + 1 ... RETURNING last_seq`.",
        ),
        code('typescript', `
          @Injectable()
          export class MessagesService {
            constructor(private readonly ds: DataSource) {}

            async send(conversationId: string, senderId: string, dto: SendMessageDto): Promise<Message> {
              return this.ds.transaction(async (em) => {
                const dup = await em.findOneBy(Message, { conversationId, senderId, clientMsgId: dto.clientMsgId });
                if (dup) return dup;

                const [{ last_seq }] = await em.query(
                  'UPDATE conversations SET last_seq = last_seq + 1 WHERE id = $1 RETURNING last_seq', [conversationId]);
                return em.save(em.create(Message, {
                  conversationId, senderId, seq: last_seq, clientMsgId: dto.clientMsgId, body: dto.body,
                }));
              });
            }

            history(conversationId: string, beforeSeq?: number, limit = 50) {
              return this.ds.getRepository(Message).find({
                where: { conversationId, ...(beforeSeq ? { seq: LessThan(beforeSeq) } : {}) },
                order: { seq: 'DESC' }, take: limit,
              });
            }

            since(conversationId: string, afterSeq: number) {
              return this.ds.getRepository(Message).find({
                where: { conversationId, seq: MoreThan(afterSeq) }, order: { seq: 'ASC' }, take: 500,
              });
            }
          }
        `, {
          notes: [
            [7, 'الـ `clientMsgId` (UUID من الـ client) بيخلي إعادة الإرسال بعد reconnect ترجّع نفس الرسالة بدل نسخة تانية. ومعاه unique index للـ race.', 'The `clientMsgId` (a client-generated UUID) makes a resend after reconnect return the same message instead of a copy. Pair it with a unique index for the race.'],
            [10, 'الـ UPDATE بيقفل row المحادثة لحد آخر الـ transaction — فالـ seq متسلسل من غير gaps بين الرسايل اللي نجحت.', 'The UPDATE locks the conversation row until the transaction ends — so seq is sequential without gaps among committed messages.'],
            [25, '`since(afterSeq)` هو الـ catch-up: الـ client بيقول "آخر حاجة عندي 1042" وياخد اللي بعدها.', '`since(afterSeq)` is the catch-up: the client says "the last I have is 1042" and receives everything after.'],
          ],
        }),
        info(
          "الـ row lock على المحادثة بيعمل serialization للرسايل جوه نفس المحادثة بس — محادثات مختلفة شغالة parallel. لجروب فيه آلاف الرسايل في الثانية محتاج حل تاني (Redis `INCR` أو Kafka partition per conversation).",
          "The conversation row lock serializes messages only within one conversation — different conversations run in parallel. A group with thousands of messages per second needs another approach (Redis `INCR` or a Kafka partition per conversation).",
        ),
      ]),
      sec('gateway', t('الـ Gateway: auth و authz لكل event', 'The gateway: auth and per-event authz'), [
        code('typescript', `
          @WebSocketGateway({ namespace: '/chat', cors: { origin: process.env.WEB_ORIGIN, credentials: true } })
          @UseFilters(WsExceptionsFilter)
          @UsePipes(new ValidationPipe({ whitelist: true, exceptionFactory: (e) => new WsException(e) }))
          export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
            @WebSocketServer() server: Namespace;

            constructor(
              private readonly jwt: JwtService,
              private readonly members: MembersService,
              private readonly messages: MessagesService,
              private readonly presence: PresenceService,
            ) {}

            async handleConnection(socket: Socket) {
              try {
                const token = socket.handshake.auth?.token as string;
                const { sub } = await this.jwt.verifyAsync(token);
                socket.data.userId = sub;
                await socket.join(\`user:\${sub}\`);
                const convIds = await this.members.conversationIdsOf(sub);
                await socket.join(convIds.map((id) => \`conv:\${id}\`));
                await this.presence.online(sub, socket.id);
              } catch {
                socket.disconnect(true);
              }
            }

            async handleDisconnect(socket: Socket) {
              if (socket.data.userId) await this.presence.offline(socket.data.userId, socket.id);
            }

            @SubscribeMessage('message:send')
            async send(@ConnectedSocket() socket: Socket, @MessageBody() dto: SendMessageDto) {
              const userId = socket.data.userId;
              if (!(await this.members.isMember(dto.conversationId, userId))) throw new WsException('Forbidden');

              const msg = await this.messages.send(dto.conversationId, userId, dto);
              socket.to(\`conv:\${dto.conversationId}\`).emit('message:new', msg);
              return { ok: true, id: msg.id, seq: msg.seq, clientMsgId: dto.clientMsgId };
            }

            @SubscribeMessage('typing')
            async typing(@ConnectedSocket() socket: Socket, @MessageBody() dto: TypingDto) {
              if (!socket.rooms.has(\`conv:\${dto.conversationId}\`)) return;
              socket.volatile.to(\`conv:\${dto.conversationId}\`).emit('typing', { userId: socket.data.userId, conversationId: dto.conversationId });
            }
          }
        `, {
          notes: [
            [17, 'الـ token بييجي في `handshake.auth` مش في الـ query string (الـ query بيتسجل في logs الـ proxy).', 'The token comes in `handshake.auth`, not the query string (query strings end up in proxy logs).'],
            [22, 'بنعمل join لكل محادثات الـ user وقت الاتصال، فالـ broadcast بقى `to(conv:id)` بسيط.', 'We join all of the user\'s conversations on connect, so broadcasting is a simple `to(conv:id)`.'],
            [36, 'الـ membership check في كل event: ممكن يكون اتشال من الجروب بعد ما اتصل.', 'Membership is checked on every event: the user may have been removed from the group after connecting.'],
            [39, 'الرسالة بتتحفظ الأول وبعدين تتبعت: الـ DB هي الحقيقة، والـ socket مجرد توصيل.', 'The message is persisted first, then broadcast: the DB is the truth; the socket is just delivery.'],
            [40, 'الـ return value بيروح كـ acknowledgement للـ sender — كده الـ client يعرف إن الرسالة اتسجلت ويعلّم عليها ✓.', 'The return value is sent as an acknowledgement to the sender — the client knows it is stored and shows a tick.'],
            [46, '`volatile`: لو الـ client مش جاهز، الـ typing event يضيع عادي — مش مهم.', '`volatile`: if the client is not ready, the typing event may be dropped — that is fine.'],
          ],
        }),
        warn(
          "الـ access token بيخلص بعد 15 دقيقة بس الـ socket ممكن يفضل مفتوح ساعات. إما تعمل `setTimeout` يفصل الـ socket وقت انتهاء الـ `exp` والـ client يعيد الاتصال بـ token جديد، أو event `auth:refresh` يحدّث الـ token على نفس الـ socket.",
          "The access token expires after 15 minutes but a socket can stay open for hours. Either schedule a disconnect at the token's `exp` so the client reconnects with a fresh token, or offer an `auth:refresh` event that updates the token on the same socket.",
        ),
      ]),
      sec('reconnect', t('الـ Reconnect والـ sync والـ read receipts', 'Reconnect, sync and read receipts'), [
        diagram(`
          sequenceDiagram
            participant C as Client
            participant G as Gateway
            participant DB as Postgres
            C--xG: connection lost at seq 1042
            Note over C: queue outgoing messages locally with clientMsgId
            C->>G: reconnect with token
            C->>G: sync conversationId lastSeq=1042
            G->>DB: SELECT seq > 1042
            G-->>C: messages 1043..1050
            C->>G: resend queued messages same clientMsgId
            G-->>C: ack existing ids if already stored
        `),
        code('typescript', `
          @SubscribeMessage('read')
          async read(@ConnectedSocket() s: Socket, @MessageBody() dto: ReadDto) {
            const userId = s.data.userId;
            const res = await this.members.repo.update(
              { conversationId: dto.conversationId, userId, lastReadSeq: LessThan(dto.seq) },
              { lastReadSeq: dto.seq },
            );
            if (res.affected) {
              s.to(\`conv:\${dto.conversationId}\`).emit('read', { userId, conversationId: dto.conversationId, seq: dto.seq });
            }
          }
        `, {
          notes: [
            [5, '`lastReadSeq < seq` في الـ WHERE: الـ read receipt مايرجعش لورا لو وصل event قديم متأخر.', '`lastReadSeq < seq` in the WHERE: a read receipt never moves backwards if an old event arrives late.'],
          ],
        }),
        p(
          "الـ unread count لأي محادثة = `conversation.lastSeq - member.lastReadSeq`. عملية طرح بسيطة من غير `COUNT(*)` على جدول الرسايل.",
          "The unread count for any conversation is `conversation.lastSeq - member.lastReadSeq`. Simple subtraction, no `COUNT(*)` over the messages table.",
        ),
      ]),
      sec('scale-test', t('الـ Scaling والـ Testing', 'Scaling and testing'), [
        code('typescript', `
          export class RedisIoAdapter extends IoAdapter {
            private ctor: ReturnType<typeof createAdapter>;
            async connect(url: string) {
              const pub = createClient({ url }); const sub = pub.duplicate();
              await Promise.all([pub.connect(), sub.connect()]);
              this.ctor = createAdapter(pub, sub);
            }
            createIOServer(port: number, options?: ServerOptions) {
              const server = super.createIOServer(port, options);
              server.adapter(this.ctor);
              return server;
            }
          }
        `, { title: t('Redis adapter (اتشرح بالتفصيل في [[nestjs-realtime-chat-scaling]])', 'Redis adapter (covered in depth in [[nestjs-realtime-chat-scaling]])') }),
        ul(
          ["Presence: Redis set لكل user فيه الـ socket ids؛ offline لما الـ set يفضى، مع TTL heartbeat للـ instances اللي ماتت فجأة.", "Presence: a Redis set of socket ids per user; offline when the set empties, with a TTL heartbeat for instances that crash."],
          ["Load balancer بـ sticky sessions لو فيه HTTP long-polling fallback، أو `transports: ['websocket']` بس.", "Load balancer with sticky sessions if the HTTP long-polling fallback is enabled, or `transports: ['websocket']` only."],
          ["لما member يتشال من جروب: `server.in('user:' + id).socketsLeave('conv:' + convId)` — بيشتغل عبر كل الـ instances مع الـ adapter.", "When a member is removed: `server.in('user:' + id).socketsLeave('conv:' + convId)` — works across instances with the adapter."],
          ["E2E: شغّل app على port عشوائي، اتنين `socket.io-client`، ابعت من واحد واستنى `message:new` في التاني؛ وtest إن non-member ياخد Forbidden.", "E2E: start the app on a random port, two `socket.io-client` instances, send from one and await `message:new` on the other; test that a non-member gets Forbidden."],
          ["Load test بـ Artillery: 10k connections، وراقب event-loop lag والـ memory لكل instance.", "Load test with Artillery: 10k connections, watching event-loop lag and memory per instance."],
        ),
        best(
          "الإرسال ممكن يبقى REST (`POST /conversations/:id/messages`) والـ socket للاستقبال بس. ده بيسهّل الـ rate limiting والـ auth والـ testing، وكتير من التطبيقات الكبيرة بتعمل كده.",
          "Sending can be REST (`POST /conversations/:id/messages`) with the socket used only for receiving. That simplifies rate limiting, auth and testing, and many large apps do exactly that.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنرتّب الرسايل بـ `seq` مش `createdAt`؟', 'Why order messages by `seq` rather than `createdAt`?'),
        options: [t('أصغر', 'Smaller'), t('الساعات بتختلف بين السيرفرات وممكن رسالتين في نفس الـ ms', 'Clocks differ between servers and two messages may share a ms'), t('الـ Postgres مبيرتبش بالتاريخ', 'Postgres cannot sort dates'), t('عشان الـ JSON', 'For JSON')],
        answer: 1,
        explanation: t('الـ seq atomic لكل محادثة بيدي ترتيب total ثابت ويسهّل الـ sync.', 'An atomic per-conversation seq gives a stable total order and simplifies sync.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ `clientMsgId` بيحل إيه؟', 'What does `clientMsgId` solve?'),
        options: [t('الـ encryption', 'Encryption'), t('تكرار الرسالة لما الـ client يعيد الإرسال بعد reconnect', 'Duplicate messages when the client resends after reconnect'), t('الـ typing indicator', 'Typing indicator'), t('الـ CORS', 'CORS')],
        answer: 1,
        explanation: t('السيرفر بيلاقي نفس الـ id ويرجّع الرسالة الموجودة بدل ما يعمل واحدة جديدة.', 'The server finds the same id and returns the existing message instead of creating a new one.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه بنتحقق من الـ membership في كل event مش في الـ connect بس؟', 'Why check membership on every event, not just on connect?'),
        options: [t('للأداء', 'Performance'), t('لأن الـ user ممكن يتشال من الجروب والـ socket لسه مفتوح', 'Because the user may be removed from a group while the socket is open'), t('Socket.IO بيطلب كده', 'Socket.IO requires it'), t('مش لازم', 'It is not needed')],
        answer: 1,
        explanation: t('الـ connection بيعيش ساعات؛ الصلاحيات بتتغير في النص.', 'A connection lives for hours; permissions change in between.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Sync event', 'Sync event'),
        difficulty: 'intermediate',
        requirements: [
          t('`sync` بياخد `[{ conversationId, lastSeq }]`', '`sync` takes `[{ conversationId, lastSeq }]`'),
          t('رجّع الرسايل الفايتة لكل محادثة الـ user عضو فيها بس', 'Return missed messages only for conversations the user belongs to'),
        ],
        solution: {
          lang: 'typescript',
          code: `@SubscribeMessage('sync')
async sync(@ConnectedSocket() s: Socket, @MessageBody() dto: SyncDto) {
  const allowed = new Set(await this.members.conversationIdsOf(s.data.userId));
  const result: Record<string, Message[]> = {};
  for (const { conversationId, lastSeq } of dto.items) {
    if (!allowed.has(conversationId)) continue;
    result[conversationId] = await this.messages.since(conversationId, lastSeq);
  }
  return result;   // sent back as the ack
}`,
        },
        explanation: t('الـ ack بيرجّع البيانات مباشرة للـ client اللي طلب، من غير broadcast.', 'The ack returns data directly to the requesting client, without a broadcast.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تعمل scale لـ chat مبني بـ Socket.IO على أكتر من instance؟', 'How do you scale a Socket.IO chat across multiple instances?'),
        a: t('Redis adapter عشان الـ emit لـ room يوصل للـ sockets على كل الـ instances؛ sticky sessions لو فيه polling؛ الـ presence في Redis؛ الرسايل في الـ DB والـ socket للتوصيل بس؛ وفي الحجم الكبير جداً sharding للمحادثات أو message broker (Kafka/NATS) بدل الـ Redis pub/sub.', 'The Redis adapter so a room emit reaches sockets on every instance; sticky sessions if polling is enabled; presence in Redis; messages in the DB with sockets only for delivery; at very large scale, shard conversations or use a broker (Kafka/NATS) instead of Redis pub/sub.'),
        level: 'advanced',
        kind: 'scenario',
      },
      {
        q: t('إيه اللي بيحصل للرسايل لما الـ client يفصل؟', 'What happens to messages while the client is disconnected?'),
        a: t('الـ emit للـ room بيضيع بالنسبة له — الـ Socket.IO مش message queue. عشان كده الـ client بيحتفظ بآخر seq ويطلب `sync` بعد الـ reconnect، والرسايل الطالعة بيعيد إرسالها بنفس الـ clientMsgId. والـ push notifications بتغطي الـ user الـ offline.', 'Room emits are lost for that client — Socket.IO is not a message queue. So the client keeps its last seq and requests `sync` after reconnect, and resends outgoing messages with the same clientMsgId. Push notifications cover offline users.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-realtime-gateways', 'nestjs-realtime-chat-scaling', 'nestjs-project-notifications', 'sd-interview'],
    realWorld: [
      t('Slack و Discord بيستخدموا ترتيب per-channel وsync بعد الـ reconnect بنفس الفكرة.', 'Slack and Discord use per-channel ordering and post-reconnect sync on the same idea.'),
      t('علامة الصح الواحدة والاتنين في WhatsApp = server ack و delivery/read receipts.', 'WhatsApp\'s single and double ticks = server ack and delivery/read receipts.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 8. Microservices e-commerce
  {
    id: 'nestjs-project-microservices-shop',
    title: t('مشروع: E-commerce مبني بـ Microservices', 'Project: Microservices-based E-commerce'),
    summary: t(
      'نفكك الـ e-commerce لـ services: API gateway، orders، inventory، payments، notifications — Nx monorepo، contracts مشتركة، RabbitMQ للـ events، saga بالـ choreography للـ checkout، database per service، و tracing.',
      'Split the e-commerce backend into services: API gateway, orders, inventory, payments, notifications — an Nx monorepo, shared contracts, RabbitMQ for events, a choreography saga for checkout, database per service, and tracing.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: G,
    prerequisites: ['nestjs-project-ecommerce', 'nestjs-microservices-transports', 'nestjs-microservices-gateway'],
    objectives: [
      t('تحدد حدود الـ services من الـ domain مش من الجداول', 'Draw service boundaries from the domain, not from tables'),
      t('تبني checkout موزّع بـ saga و compensating actions بدل distributed transaction', 'Build a distributed checkout with a saga and compensating actions instead of a distributed transaction'),
      t('تشارك contracts بين الـ services بـ type safety', 'Share contracts between services with type safety'),
      t('تراقب request ماشي في 5 services بـ correlation IDs و OpenTelemetry', 'Observe a request across 5 services with correlation IDs and OpenTelemetry'),
    ],
    sections: [
      sec('why', t('الأول: هل محتاج microservices أصلاً؟', 'First: do you even need microservices?'), [
        p(
          "بص بصراحة: الـ monolith اللي عملناه في [[nestjs-project-ecommerce]] هيخدم أغلب المتاجر سنين. الـ microservices بتحل مشاكل **تنظيمية وتشغيلية**: 5 فرق بتعمل deploy مستقل، الـ catalog محتاج 20 instance والـ payments 2، والـ payments محتاجة عزل عشان PCI. لو معندكش المشاكل دي، إنت بتشتري تعقيد من غير مقابل. المشروع ده بيفترض إننا وصلنا للمرحلة دي فعلاً.",
          "Honestly: the monolith from [[nestjs-project-ecommerce]] will serve most stores for years. Microservices solve **organizational and operational** problems: 5 teams deploying independently, the catalog needing 20 instances while payments needs 2, and payments needing isolation for PCI. Without those problems you are buying complexity for nothing. This project assumes we really have reached that stage.",
        ),
        table(
          [t('Service', 'Service'), t('بيملك', 'Owns'), t('DB', 'DB'), t('بيتكلم إزاي', 'Talks via')],
          ['gateway', t('auth، routing، rate limiting، aggregation', 'Auth, routing, rate limiting, aggregation'), t('مفيش', 'None'), t('HTTP من برّه، TCP/RMQ لجوه', 'HTTP outside, TCP/RMQ inside')],
          ['catalog', t('products، prices', 'Products, prices'), 'Postgres + Redis', t('request-response', 'Request-response')],
          ['orders', t('orders والـ saga state', 'Orders and saga state'), 'Postgres', t('events', 'Events')],
          ['inventory', t('stock و reservations', 'Stock and reservations'), 'Postgres', t('events', 'Events')],
          ['payments', t('charges، refunds، webhooks', 'Charges, refunds, webhooks'), t('Postgres منفصل', 'Separate Postgres'), t('events', 'Events')],
          ['notifications', t('email/SMS/push', 'Email/SMS/push'), 'Redis (BullMQ)', t('events بس', 'Events only')],
        ),
        warn(
          "Database per service مش اختيار شكلي: لو orders بيعمل JOIN على جدول inventory، إنت عندك distributed monolith — كل عيوب الاتنين ومفيش ميزة.",
          "Database per service is not cosmetic: if orders JOINs the inventory table, you have a distributed monolith — the drawbacks of both and the benefits of neither.",
        ),
      ]),
      sec('repo', t('الـ Monorepo والـ Contracts', 'The monorepo and contracts'), [
        code('text', `
          apps/
            gateway/        src/main.ts  -> NestFactory.create (HTTP)
            orders/         src/main.ts  -> createMicroservice (RMQ)
            inventory/
            payments/
            notifications/
          libs/
            contracts/      events.ts, commands.ts, patterns.ts   (pure types + constants)
            observability/  otel.ts, correlation.interceptor.ts
            testing/        rmq-test-harness.ts
        `),
        code('typescript', `
          // libs/contracts/src/events.ts
          export const Events = {
            OrderCreated: 'order.created.v1',
            StockReserved: 'inventory.reserved.v1',
            StockRejected: 'inventory.rejected.v1',
            PaymentSucceeded: 'payment.succeeded.v1',
            PaymentFailed: 'payment.failed.v1',
            OrderCancelled: 'order.cancelled.v1',
          } as const;

          export interface EventEnvelope<T> {
            eventId: string;          // uuid, used for dedup
            correlationId: string;    // same across the whole checkout
            occurredAt: string;
            data: T;
          }
          export interface OrderCreated { orderId: string; userId: string; items: { sku: string; qty: number }[]; totalCents: number; }
          export interface StockReserved { orderId: string; reservationId: string; }
        `, {
          notes: [
            [4, 'الـ `.v1` في اسم الـ event: لو احتجت تغيّر الـ shape بشكل breaking، تعمل v2 والـ consumers يهاجروا براحتهم.', 'The `.v1` suffix: for a breaking shape change, publish v2 and let consumers migrate at their own pace.'],
            [12, 'كل event في envelope موحّد: id للـ dedup و correlationId للـ tracing.', 'Every event uses a uniform envelope: an id for dedup and a correlationId for tracing.'],
          ],
        }),
        tip(
          "الـ `libs/contracts` تبقى types و constants بس — ممنوع business logic. لو بقت shared logic، الـ services بقت coupled تاني وكل تعديل محتاج deploy للكل.",
          "Keep `libs/contracts` to types and constants only — no business logic. Once it holds shared logic, services are coupled again and every change needs a deploy of all of them.",
        ),
      ]),
      sec('saga', t('الـ Checkout saga (choreography)', 'The checkout saga (choreography)'), [
        p(
          "في الـ monolith كان الـ checkout transaction واحدة. هنا الـ stock في DB والـ order في DB والدفع في DB تالتة — مفيش transaction واحدة تغطيهم (وبلاش 2PC). الحل: **saga** — سلسلة خطوات local، ولكل خطوة **compensating action** لو اللي بعدها فشل.",
          "In the monolith, checkout was one transaction. Here stock, orders and payments live in three databases — no single transaction spans them (and avoid 2PC). The solution: a **saga** — a chain of local steps, each with a **compensating action** if a later step fails.",
        ),
        diagram(`
          sequenceDiagram
            participant GW as Gateway
            participant O as Orders
            participant I as Inventory
            participant P as Payments
            participant N as Notifications
            GW->>O: create order (command)
            O->>O: order PENDING + outbox
            O-)I: order.created
            I->>I: reserve stock
            alt stock ok
              I-)P: inventory.reserved
              P->>P: charge
              alt payment ok
                P-)O: payment.succeeded
                O->>O: order CONFIRMED
                O-)N: order.confirmed
              else payment failed
                P-)I: payment.failed
                I->>I: release reservation (compensate)
                P-)O: payment.failed
                O->>O: order CANCELLED
              end
            else no stock
              I-)O: inventory.rejected
              O->>O: order CANCELLED
            end
        `),
        code('typescript', `
          // apps/inventory/src/inventory.controller.ts
          @Controller()
          export class InventoryController {
            constructor(private readonly inventory: InventoryService, private readonly inbox: InboxService) {}

            @EventPattern(Events.OrderCreated)
            async onOrderCreated(@Payload() evt: EventEnvelope<OrderCreated>, @Ctx() ctx: RmqContext) {
              const channel = ctx.getChannelRef();
              const msg = ctx.getMessage();
              try {
                await this.inbox.once(evt.eventId, () => this.inventory.reserve(evt));
                channel.ack(msg);
              } catch (e) {
                const retriable = !(e instanceof DomainError);
                channel.nack(msg, false, retriable && !msg.fields.redelivered);
              }
            }

            @EventPattern(Events.PaymentFailed)
            async onPaymentFailed(@Payload() evt: EventEnvelope<{ orderId: string }>, @Ctx() ctx: RmqContext) {
              await this.inbox.once(evt.eventId, () => this.inventory.release(evt.data.orderId));
              ctx.getChannelRef().ack(ctx.getMessage());
            }
          }

          // InventoryService.reserve (inside one local transaction)
          async reserve(evt: EventEnvelope<OrderCreated>) {
            await this.ds.transaction(async (em) => {
              const ok = await this.tryDecrementAll(em, evt.data.items);       // FOR UPDATE, sorted skus
              const event = ok
                ? { type: Events.StockReserved, data: { orderId: evt.data.orderId, reservationId: randomUUID() } }
                : { type: Events.StockRejected, data: { orderId: evt.data.orderId } };
              await em.insert(Outbox, { ...event, correlationId: evt.correlationId });
            });
          }
        `, {
          notes: [
            [7, 'الـ `noAck: false` في الـ RMQ options لازم عشان نعمل ack يدوي بعد ما الشغل يخلص.', '`noAck: false` in the RMQ options is required so we ack manually after the work is done.'],
            [11, 'الـ inbox table بيسجّل الـ eventIds اللي اتعالجت (في نفس الـ transaction) — RabbitMQ at-least-once، فالـ dedup إجباري.', 'The inbox table records processed eventIds (in the same transaction) — RabbitMQ is at-least-once, so dedup is mandatory.'],
            [15, 'Retry مرة واحدة للأخطاء المؤقتة؛ بعدها `requeue=false` يبعتها للـ dead-letter exchange.', 'Retry once for transient errors; after that `requeue=false` sends it to the dead-letter exchange.'],
            [20, 'ده الـ compensating action: رجّع الـ stock المحجوز لما الدفع يفشل.', 'This is the compensating action: release reserved stock when payment fails.'],
            [32, 'حتى الـ "رفض" event — الـ saga بتتقدم بالـ events في الحالتين، والـ outbox بيضمن إنها تتنشر.', 'Even rejection is an event — the saga advances by events either way, and the outbox guarantees publication.'],
          ],
        }),
        table(
          [t('', ''), t('Choreography', 'Choreography'), t('Orchestration', 'Orchestration')],
          [t('مين بيقرر الخطوة الجاية', 'Who decides the next step'), t('كل service بيسمع ويتصرف', 'Each service listens and reacts'), t('orchestrator مركزي (مثلاً في orders)', 'A central orchestrator (e.g. in orders)')],
          [t('مناسب لـ', 'Fits'), t('3-4 خطوات', '3-4 steps'), t('flows طويلة بشروط كتير', 'Long flows with many branches')],
          [t('العيب', 'Drawback'), t('الـ flow مش مكتوب في مكان واحد', 'The flow is not written in one place'), t('الـ orchestrator ممكن يبقى god service', 'The orchestrator can become a god service')],
          [t('أدوات', 'Tools'), 'RabbitMQ/Kafka events', t('Temporal، state machine في الـ DB', 'Temporal, a DB state machine')],
        ),
      ]),
      sec('gateway', t('الـ Gateway والـ queries عبر الـ services', 'The gateway and cross-service queries'), [
        code('typescript', `
          @Controller('orders')
          export class OrdersGatewayController {
            constructor(@Inject('ORDERS') private readonly orders: ClientProxy, @Inject('CATALOG') private readonly catalog: ClientProxy) {}

            @Post()
            @HttpCode(202)
            create(@CurrentUser() u: AuthUser, @Body() dto: CreateOrderDto, @Headers('idempotency-key') key: string) {
              return this.orders.send(Commands.CreateOrder, { userId: u.id, key, ...dto }).pipe(timeout(3000));
            }

            @Get(':id')
            async get(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() u: AuthUser) {
              const order = await firstValueFrom(this.orders.send(Commands.GetOrder, { id, userId: u.id }).pipe(timeout(2000)));
              const products = await firstValueFrom(
                this.catalog.send(Commands.GetProductsBySku, order.items.map((i) => i.sku)).pipe(
                  timeout(1000),
                  catchError(() => of([])),
                ),
              );
              return { ...order, items: order.items.map((i) => ({ ...i, product: products.find((p) => p.sku === i.sku) ?? null })) };
            }
          }
        `, {
          notes: [
            [6, '`202 Accepted`: الـ order اتعمل بس لسه مخلصش (الـ saga شغالة). الـ client يعمل polling أو يسمع WebSocket.', '`202 Accepted`: the order exists but is not final (the saga is running). The client polls or listens on a WebSocket.'],
            [8, 'أي call بين services لازم `timeout` — من غيره request واحد معلّق بيحجز resources للأبد.', 'Every inter-service call needs a `timeout` — without it a hung request holds resources forever.'],
            [17, 'Graceful degradation: لو الـ catalog واقع، نرجّع الـ order من غير تفاصيل المنتج بدل 500.', 'Graceful degradation: if the catalog is down, return the order without product details instead of a 500.'],
          ],
        }),
        info(
          "الـ order بيحفظ snapshot من اسم المنتج والسعر وقت الشراء — فأغلب الشاشات مش محتاجة الـ catalog أصلاً. ده بيقلل الـ coupling وقت الـ runtime.",
          "The order stores a snapshot of product name and price at purchase — so most screens do not need the catalog at all. That reduces runtime coupling.",
        ),
      ]),
      sec('observability', t('الـ Observability والـ Deployment', 'Observability and deployment'), [
        code('typescript', `
          // libs/observability/src/otel.ts — imported FIRST in every main.ts
          const sdk = new NodeSDK({
            serviceName: process.env.SERVICE_NAME,
            traceExporter: new OTLPTraceExporter({ url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT }),
            instrumentations: [getNodeAutoInstrumentations()],
          });
          sdk.start();
        `, {
          notes: [
            [6, 'الـ auto-instrumentation بيعمل spans لـ HTTP و pg و amqplib و ioredis، وبينقل الـ trace context في الـ headers.', 'Auto-instrumentation creates spans for HTTP, pg, amqplib and ioredis, and propagates trace context in headers.'],
          ],
        }),
        ul(
          ["كل log line فيها `correlationId` و `service` (pino) ← تقدر تفلتر checkout واحد في Loki/Elastic عبر الـ 5 services.", "Every log line carries `correlationId` and `service` (pino) → filter one checkout across all 5 services in Loki/Elastic."],
          ["Dashboard لكل queue: rate، consumer lag، و DLQ size؛ alert لو DLQ > 0.", "A dashboard per queue: rate, consumer lag and DLQ size; alert if DLQ > 0."],
          ["Docker image لكل app من نفس الـ Dockerfile بـ build arg `APP`؛ CI بيعمل build للـ apps المتأثرة بس (`nx affected`).", "One Docker image per app from the same Dockerfile with an `APP` build arg; CI builds only affected apps (`nx affected`)."],
          ["Kubernetes: deployment لكل service، HPA على CPU للـ gateway وعلى queue depth للـ consumers.", "Kubernetes: one deployment per service, HPA on CPU for the gateway and on queue depth for consumers."],
          ["Contract tests: الـ consumer بيكتب test على الـ event shape اللي متوقعه، والـ producer CI بيشغّله (Pact).", "Contract tests: the consumer writes a test of the event shape it expects, and the producer's CI runs it (Pact)."],
        ),
        mistake(
          "إنك تبدأ مشروع جديد بـ 8 microservices من أول يوم. ابدأ بـ modular monolith بحدود واضحة (زي [[nestjs-architecture-structure]])، وافصل service لما يبقى فيه سبب قابل للقياس.",
          "Starting a new project with 8 microservices on day one. Start with a modular monolith with clear boundaries (as in [[nestjs-architecture-structure]]), and extract a service when there is a measurable reason.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنستخدم saga بدل distributed transaction؟', 'Why use a saga instead of a distributed transaction?'),
        options: [t('أسرع في الكتابة', 'Faster to write'), t('2PC بيقفل resources عبر services وبيقلل الـ availability، والـ brokers أصلاً مش بتدعمه كويس', '2PC locks resources across services, hurts availability, and brokers barely support it'), t('الـ saga بتضمن isolation', 'Sagas guarantee isolation'), t('Nest مبيدعمش transactions', 'Nest has no transactions')],
        answer: 1,
        explanation: t('الـ saga بتدّيك eventual consistency بخطوات local و compensations، على حساب الـ isolation.', 'A saga gives eventual consistency with local steps and compensations, at the cost of isolation.'),
        difficulty: 'advanced',
      },
      {
        q: t('Inventory استقبل نفس `order.created` مرتين. المفروض؟', 'Inventory received the same `order.created` twice. What should happen?'),
        options: [t('يحجز مرتين', 'Reserve twice'), t('الـ inbox يكتشف الـ eventId ويتجاهل التانية', 'The inbox detects the eventId and ignores the second'), t('يرمي error', 'Throw an error'), t('يعمل nack', 'Nack it')],
        answer: 1,
        explanation: t('الـ at-least-once delivery مع consumer idempotent = effectively-once.', 'At-least-once delivery + an idempotent consumer = effectively-once.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه علامة الـ distributed monolith؟', 'What signals a distributed monolith?'),
        options: [t('كل service ليه Dockerfile', 'Each service has a Dockerfile'), t('services بتشارك نفس الـ DB ولازم تتعمل deploy مع بعض', 'Services share a DB and must deploy together'), t('استخدام RabbitMQ', 'Using RabbitMQ'), t('وجود gateway', 'Having a gateway')],
        answer: 1,
        explanation: t('الـ coupling في الـ data والـ deploy بيلغي كل فايدة الفصل.', 'Data and deploy coupling cancels every benefit of splitting.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Saga timeout', 'Saga timeout'),
        difficulty: 'advanced',
        requirements: [
          t('لو order فضل `PENDING` أكتر من 10 دقايق (event ضاع أو service واقف)، الغيه', 'If an order stays `PENDING` over 10 minutes (lost event or service down), cancel it'),
          t('انشر `order.cancelled.v1` عشان inventory يرجّع الحجز و payments يعمل refund لو اتخصم', 'Publish `order.cancelled.v1` so inventory releases stock and payments refunds if charged'),
        ],
        solution: {
          lang: 'typescript',
          code: `@Cron(CronExpression.EVERY_MINUTE)
async expireStuckOrders() {
  await this.ds.transaction(async (em) => {
    const stuck: { id: string; correlation_id: string }[] = await em.query(\`
      UPDATE orders SET status = 'CANCELLED', cancel_reason = 'saga_timeout'
      WHERE status = 'PENDING' AND created_at < now() - interval '10 minutes'
      RETURNING id, correlation_id\`);
    if (stuck.length) {
      await em.insert(Outbox, stuck.map((o) => ({
        type: Events.OrderCancelled, correlationId: o.correlation_id, data: { orderId: o.id },
      })));
    }
  });
}
// inventory: @EventPattern(Events.OrderCancelled) -> release (idempotent)
// payments:  @EventPattern(Events.OrderCancelled) -> refund if a charge exists (idempotent)`,
        },
        explanation: t('كل saga محتاجة timeout، لأن غياب الـ event نفسه نوع من الفشل.', 'Every saga needs a timeout, because a missing event is itself a failure mode.'),
      },
    ],
    interview: [
      {
        q: t('صمم checkout في microservices architecture.', 'Design checkout in a microservices architecture.'),
        a: t('Orders بيعمل order PENDING + outbox event. Inventory بيحجز (local TX + outbox) وينشر reserved/rejected. Payments بيخصم وينشر succeeded/failed. Compensations: release stock و cancel order. كل consumer idempotent بـ inbox، manual ack، DLQ، saga timeout، correlationId و OpenTelemetry. الـ gateway بيرجّع 202 والـ client بيتابع الحالة.', 'Orders creates a PENDING order + outbox event. Inventory reserves (local TX + outbox) and publishes reserved/rejected. Payments charges and publishes succeeded/failed. Compensations: release stock and cancel the order. Every consumer is idempotent via an inbox, with manual ack, DLQ, a saga timeout, correlationId and OpenTelemetry. The gateway returns 202 and the client tracks status.'),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('إمتى تختار orchestration بدل choreography؟', 'When would you choose orchestration over choreography?')],
      },
      {
        q: t('إزاي تعمل versioning للـ events؟', 'How do you version events?'),
        a: t('Additive changes (حقول اختيارية جديدة) مش breaking. للـ breaking: اسم جديد `.v2`، الـ producer ينشر الاتنين فترة، الـ consumers يهاجروا، وبعدين v1 يتشال. ومع contract tests عشان تكتشف الكسر في الـ CI.', 'Additive changes (new optional fields) are non-breaking. For breaking ones: a new `.v2` name, the producer publishes both for a while, consumers migrate, then v1 is removed. Add contract tests to catch breakage in CI.'),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['nestjs-microservices-intro', 'nestjs-microservices-transports', 'nestjs-microservices-gateway', 'nestjs-project-ecommerce', 'distributed'],
    realWorld: [
      t('Amazon و Uber بيستخدموا sagas للـ flows اللي بتعدّي على services كتير، وغالباً بـ orchestrators زي Temporal/Cadence.', 'Amazon and Uber use sagas for flows spanning many services, often with orchestrators like Temporal/Cadence.'),
      t('Shopify فضلت modular monolith كبير وبتفصل services بحذر — دليل إن الـ monolith مش عيب.', 'Shopify stayed a large modular monolith and extracts services carefully — proof that a monolith is not a flaw.'),
    ],
  },
];

export default lessons;
