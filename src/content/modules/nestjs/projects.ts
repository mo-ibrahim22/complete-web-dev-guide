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
    related: ['nestjs-project-auth-api', 'nestjs-guards', 'nestjs-typeorm', 'nestjs-project-rbac', 'databases'],
    realWorld: [
      t('Linear و Jira بيستخدموا fractional indexing للـ drag-and-drop في الـ boards.', 'Linear and Jira use fractional indexing for board drag-and-drop.'),
      t('الـ 409 Conflict مع version هو نفس فكرة الـ `ETag` / `If-Match` في HTTP.', 'A 409 with a version is the same idea as HTTP `ETag` / `If-Match`.'),
    ],
  },
];

export default lessons;
