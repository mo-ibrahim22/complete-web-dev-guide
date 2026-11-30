import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Authentication والـ Authorization', 'Authentication & Authorization');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. Full JWT flow
  {
    id: 'nestjs-auth-jwt-refresh',
    title: t('Authentication كامل: Hashing و Passport و JWT و Refresh Tokens', 'Complete Authentication: Hashing, Passport, JWT and Refresh Tokens'),
    summary: t(
      'نبني flow كامل: register بـ password hashing، login بـ Passport local strategy، access token قصير، refresh token بيتعمله rotation ومتخزن hashed، و logout و reuse detection.',
      'Build the full flow: register with password hashing, login with a Passport local strategy, a short-lived access token, a rotated and hashed refresh token, logout, and reuse detection.',
    ),
    difficulty: 'intermediate',
    minutes: 25,
    group: G,
    prerequisites: ['nestjs-guards', 'nestjs-dtos-validationpipe'],
    objectives: [
      t('تفرق بين authentication و authorization وبين session و token', 'Distinguish authentication from authorization and sessions from tokens'),
      t('تعمل hashing للـ passwords بـ argon2 أو bcrypt صح', 'Hash passwords correctly with argon2 or bcrypt'),
      t('تفهم إزاي `@nestjs/passport` بيلف الـ strategies جوه guards', 'Understand how `@nestjs/passport` wraps strategies inside guards'),
      t('تبني access + refresh tokens مع rotation و reuse detection', 'Build access + refresh tokens with rotation and reuse detection'),
      t('تخزن الـ refresh token في cookie آمنة', 'Store the refresh token in a secure cookie'),
    ],
    sections: [
      sec('authn-vs-authz', t('Authentication مقابل Authorization', 'Authentication vs authorization'), [
        p(
          "بص، الـ **authentication** (authn) سؤالها: \"إنت مين؟\" — بتثبت هويتك بـ password أو token أو OAuth. الـ **authorization** (authz) سؤالها: \"مسموحلك تعمل إيه؟\" — بعد ما عرفنا إنت مين. زي البنك: الموظف بيشوف البطاقة (authn)، وبعدين يشوف هل الحساب ده بتاعك وتقدر تسحب منه (authz). في Nest الاتنين بيتعملوا بـ **guards** زي ما شفنا في [[nestjs-guards]]، بس النهارده هنبني الجزء الأول بالكامل.",
          "**Authentication** (authn) answers \"who are you?\" — you prove identity with a password, token or OAuth. **Authorization** (authz) answers \"what may you do?\" — after we know who you are. Like a bank: the teller checks your ID (authn), then checks the account is yours and you may withdraw (authz). In Nest both are implemented with **guards** as we saw in [[nestjs-guards]]; today we build the first part end to end.",
        ),
        table(
          ['', t('Session (stateful)', 'Session (stateful)'), t('JWT (stateless)', 'JWT (stateless)')],
          [t('فين الـ state', 'Where state lives'), t('في الـ server (Redis/DB)، والـ client معاه session id', 'On the server (Redis/DB); client holds a session id'), t('جوه الـ token نفسه (signed claims)', 'Inside the token itself (signed claims)')],
          [t('الـ revoke', 'Revocation'), t('فوري: امسح الـ session', 'Instant: delete the session'), t('صعب: لازم تستنى expiry أو denylist', 'Hard: wait for expiry or keep a denylist')],
          [t('الـ scaling', 'Scaling'), t('محتاج store مشترك', 'Needs a shared store'), t('أي instance تقدر تعمل verify بالـ secret/public key', 'Any instance can verify with the secret/public key')],
          [t('مناسب لـ', 'Good for'), t('web apps تقليدية same-site', 'Classic same-site web apps'), t('SPAs + mobile + microservices', 'SPAs + mobile + microservices')],
        ),
        info(
          "الحل الشائع في الإنتاج هو hybrid: **access token** JWT عمره 5–15 دقيقة (stateless، سريع)، و**refresh token** عمره أيام بس متخزن في الـ DB (stateful، تقدر تعمله revoke). كده بتاخد مزايا الاتنين.",
          "The common production answer is a hybrid: a JWT **access token** living 5–15 minutes (stateless, fast) and a **refresh token** living days but stored in the DB (stateful, revocable). You get the benefits of both.",
        ),
      ]),
      sec('hashing', t('Password hashing صح', 'Hashing passwords correctly'), [
        p(
          "عمرك ما تخزن password كـ plain text ولا تعمله encrypt (الـ encryption بيتفك). الصح **hashing** بـ algorithm بطيء عن قصد ومعاه **salt** عشوائي لكل user: `argon2id` (الأفضل حالياً، OWASP recommended) أو `bcrypt` بـ cost 12 تقريباً. ليه بطيء؟ عشان لو الـ DB اتسربت، الـ attacker يحتاج سنين يجرب passwords. `sha256` لوحده غلط لأنه سريع جداً (مليارات في الثانية على GPU).",
          "Never store passwords in plain text, and never encrypt them (encryption is reversible). Use **hashing** with a deliberately slow algorithm and a random per-user **salt**: `argon2id` (current best, OWASP recommended) or `bcrypt` with cost around 12. Why slow? If the DB leaks, the attacker needs years to brute-force. Plain `sha256` is wrong because it is extremely fast (billions per second on a GPU).",
        ),
        code('typescript', `
          import * as argon2 from 'argon2';
          import { Injectable } from '@nestjs/common';

          @Injectable()
          export class PasswordService {
            hash(plain: string): Promise<string> {
              return argon2.hash(plain, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2 });
            }

            verify(hash: string, plain: string): Promise<boolean> {
              return argon2.verify(hash, plain); // constant-time comparison inside
            }
          }
        `, {
          title: t('password.service.ts', 'password.service.ts'),
          notes: [
            [7, 'الـ salt بيتولد أوتوماتيك ويتخزن جوه الـ hash string نفسها مع الـ parameters.', 'The salt is generated automatically and stored inside the hash string together with the parameters.'],
            [11, '`verify` بيقرا الـ salt والـ params من الـ hash ويقارن بوقت ثابت ضد timing attacks.', '`verify` reads salt and params from the hash and compares in constant time to resist timing attacks.'],
          ],
          output: '$argon2id$v=19$m=19456,t=2,p=1$Q2x...$4bJ...',
        }),
        mistake(
          "غلطة شائعة: ترجع رسالة \"الإيميل مش موجود\" مختلفة عن \"الباسورد غلط\". كده بتسمح بـ **user enumeration**. رجّع دايماً `Invalid credentials` بنفس الـ status ونفس الوقت تقريباً.",
          "Common mistake: returning \"email not found\" differently from \"wrong password\". That enables **user enumeration**. Always return `Invalid credentials` with the same status and roughly the same timing.",
        ),
      ]),
      sec('passport', t('Passport جوه Nest: الـ strategies والـ guards', 'Passport inside Nest: strategies and guards'), [
        p(
          "Passport مكتبة بتقسم الـ auth لـ **strategies** (local, jwt, google...). `@nestjs/passport` بيعمل حاجتين: `PassportStrategy(Strategy, 'name')` بيحول الـ strategy لـ provider بيتسجل في Passport وقت الـ instantiation، و `AuthGuard('name')` بيرجع guard class بينادي `passport.authenticate('name')` جوه `canActivate`. الـ `validate()` اللي إنت بتكتبه هو الـ verify callback، واللي بيرجعه بيتحط في `req.user`.",
          "Passport splits auth into **strategies** (local, jwt, google...). `@nestjs/passport` does two things: `PassportStrategy(Strategy, 'name')` turns a strategy into a provider that registers itself with Passport when instantiated, and `AuthGuard('name')` returns a guard class that calls `passport.authenticate('name')` inside `canActivate`. Your `validate()` is the verify callback, and whatever it returns is placed on `req.user`.",
        ),
        diagram(`
          sequenceDiagram
            participant C as Client
            participant G as AuthGuard local
            participant S as LocalStrategy.validate
            participant A as AuthService
            participant H as AuthController.login
            C->>G: POST /auth/login email+password
            G->>S: passport.authenticate local
            S->>A: validateUser email, password
            A-->>S: user or null
            S-->>G: user - else UnauthorizedException
            G->>H: req.user = user
            H-->>C: accessToken + Set-Cookie refresh
        `, t('الـ local strategy بتتنفذ جوه الـ guard قبل الـ handler', 'The local strategy runs inside the guard before the handler')),
        code('typescript', `
          // local.strategy.ts
          import { Strategy } from 'passport-local';
          import { PassportStrategy } from '@nestjs/passport';
          import { Injectable, UnauthorizedException } from '@nestjs/common';
          import { AuthService } from './auth.service';

          @Injectable()
          export class LocalStrategy extends PassportStrategy(Strategy, 'local') {
            constructor(private auth: AuthService) {
              super({ usernameField: 'email' });
            }

            async validate(email: string, password: string) {
              const user = await this.auth.validateUser(email, password);
              if (!user) throw new UnauthorizedException('Invalid credentials');
              return user; // -> req.user
            }
          }

          // jwt.strategy.ts
          import { ExtractJwt, Strategy as JwtStrategyBase } from 'passport-jwt';
          import { ConfigService } from '@nestjs/config';

          export interface JwtPayload { sub: string; role: string; }

          @Injectable()
          export class JwtStrategy extends PassportStrategy(JwtStrategyBase, 'jwt') {
            constructor(config: ConfigService) {
              super({
                jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
                secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
                ignoreExpiration: false,
              });
            }

            validate(payload: JwtPayload) {
              return { id: payload.sub, role: payload.role }; // no DB hit: stateless
            }
          }
        `, {
          title: t('الـ strategies', 'The strategies'),
          notes: [
            [10, 'Passport local بيدور على `username` افتراضياً، فبنقوله يستخدم `email`.', 'Passport local looks for `username` by default, so we tell it to use `email`.'],
            [31, '`getOrThrow` بيفشّل الـ boot لو الـ secret مش موجود بدل ما يشتغل بـ undefined.', '`getOrThrow` fails boot if the secret is missing instead of running with undefined.'],
            [37, 'الـ signature والـ expiry اتعمل لهم verify قبل ما `validate` يتنادى أصلاً.', 'Signature and expiry are already verified before `validate` is even called.'],
          ],
        }),
        tip(
          "مش لازم Passport. ممكن تكتب guard بنفسك بـ `JwtService.verifyAsync` زي ما عملنا في [[nestjs-guards]]. Passport مفيد لما يبقى عندك strategies كتير (Google, GitHub, SAML). لـ JWT بس، guard يدوي أبسط وأوضح.",
          "Passport is optional. You can write a guard yourself with `JwtService.verifyAsync` as in [[nestjs-guards]]. Passport shines when you have many strategies (Google, GitHub, SAML). For JWT only, a hand-written guard is simpler and clearer.",
        ),
      ]),
      sec('tokens', t('Access و Refresh tokens مع rotation', 'Access and refresh tokens with rotation'), [
        p(
          "الفكرة: الـ access token قصير (15 دقيقة) فلو اتسرق ضرره محدود. الـ refresh token طويل (7 أيام) وبيتبعت بس لـ endpoint واحد `/auth/refresh`. **Rotation** يعني كل مرة تعمل refresh بتاخد refresh token **جديد** والقديم بيتلغي. **Reuse detection**: لو حد استخدم refresh token اتلغى قبل كده، ده معناه إنه اتسرق — فبنلغي كل الـ tokens بتاعة الـ family دي ونجبر الـ user يعمل login.",
          "Idea: the access token is short (15 min) so theft has limited impact. The refresh token is long (7 days) and is only sent to one endpoint, `/auth/refresh`. **Rotation** means each refresh issues a **new** refresh token and invalidates the old one. **Reuse detection**: if someone presents an already-rotated refresh token, it was stolen — so we revoke the whole token family and force a re-login.",
        ),
        diagram(`
          flowchart TD
            A["POST /auth/refresh with cookie RT1"] --> B{"RT1 found in DB?"}
            B -- "no / expired" --> X["401"]
            B -- yes --> C{"RT1 already used?"}
            C -- yes --> D["REUSE: revoke whole family -> 401"]
            C -- no --> E["mark RT1 used"]
            E --> F["issue AT2 + RT2 same family"]
            F --> G["store hash of RT2, Set-Cookie RT2"]
        `, t('الـ rotation مع reuse detection', 'Rotation with reuse detection')),
        code('typescript', `
          @Injectable()
          export class AuthService {
            constructor(
              private users: UsersService,
              private passwords: PasswordService,
              private jwt: JwtService,
              private config: ConfigService,
              @InjectRepository(RefreshToken) private tokens: Repository<RefreshToken>,
            ) {}

            async register(dto: RegisterDto) {
              const exists = await this.users.findByEmail(dto.email);
              if (exists) throw new ConflictException('Email already registered');
              const passwordHash = await this.passwords.hash(dto.password);
              return this.users.create({ email: dto.email, passwordHash, role: 'user' });
            }

            async validateUser(email: string, password: string) {
              const user = await this.users.findByEmail(email);
              const ok = user && (await this.passwords.verify(user.passwordHash, password));
              return ok ? user : null;
            }

            async issueTokens(user: { id: string; role: string }, familyId = randomUUID()) {
              const accessToken = await this.jwt.signAsync(
                { sub: user.id, role: user.role },
                { secret: this.config.getOrThrow('JWT_ACCESS_SECRET'), expiresIn: '15m' },
              );
              const refreshToken = randomBytes(48).toString('base64url'); // opaque, not a JWT
              await this.tokens.insert({
                userId: user.id,
                familyId,
                tokenHash: createHash('sha256').update(refreshToken).digest('hex'),
                expiresAt: new Date(Date.now() + 7 * 24 * 3600_000),
              });
              return { accessToken, refreshToken };
            }

            async refresh(presented: string) {
              const tokenHash = createHash('sha256').update(presented).digest('hex');
              const row = await this.tokens.findOne({ where: { tokenHash }, relations: { user: true } });
              if (!row || row.expiresAt < new Date()) throw new UnauthorizedException();

              if (row.usedAt || row.revokedAt) {
                await this.tokens.update({ familyId: row.familyId }, { revokedAt: new Date() });
                throw new UnauthorizedException('Refresh token reuse detected');
              }

              await this.tokens.update(row.id, { usedAt: new Date() });
              return this.issueTokens(row.user, row.familyId);
            }

            logout(presented: string) {
              const tokenHash = createHash('sha256').update(presented).digest('hex');
              return this.tokens.update({ tokenHash }, { revokedAt: new Date() });
            }
          }
        `, {
          title: t('auth.service.ts', 'auth.service.ts'),
          notes: [
            [29, 'الـ refresh token random opaque string مش JWT: مفيش داعي يبقى self-contained لأننا هندور عليه في الـ DB كده كده.', 'The refresh token is a random opaque string, not a JWT: it need not be self-contained since we look it up in the DB anyway.'],
            [33, 'بنخزن **hash** بس. لو الـ DB اتسربت، الـ tokens مش قابلة للاستخدام. sha256 كفاية هنا لأن الـ token عشوائي بـ 384 bit مش password ضعيف.', 'We store only a **hash**. If the DB leaks, tokens are unusable. sha256 suffices here because the token has 384 random bits, unlike a weak password.'],
            ['44-47', 'Reuse detection: token مستخدم قبل كده = سرقة، فبنلغي الـ family كلها.', 'Reuse detection: an already-used token means theft, so we revoke the whole family.'],
          ],
        }),
        warn(
          "في race condition حقيقية: SPA بتبعت طلبين refresh في نفس اللحظة (تابين مفتوحين)، التاني هيتشاف reuse ويطرد الـ user. الحلول: grace period صغير (مثلاً 10 ثواني يقبل فيها الـ token القديم ويرجع نفس الـ pair)، أو الـ client يعمل single-flight للـ refresh.",
          "There is a real race: an SPA fires two refresh calls simultaneously (two tabs), and the second looks like reuse and logs the user out. Fixes: a small grace window (e.g. 10 seconds accepting the old token and returning the same pair), or a single-flight refresh on the client.",
        ),
      ]),
      sec('controller', t('الـ controller والـ cookies', 'The controller and cookies'), [
        p(
          "فين نحط الـ tokens على الـ client؟ الـ access token في memory (JS variable) ويتبعت في `Authorization: Bearer`. الـ refresh token في cookie `HttpOnly` (JS ميقدرش يقراها → XSS ميسرقهاش)، `Secure`، `SameSite=Strict` أو `Lax`، و `Path=/auth` عشان متتبعتش مع كل request.",
          "Where do tokens live on the client? The access token in memory (a JS variable), sent as `Authorization: Bearer`. The refresh token in an `HttpOnly` cookie (JS cannot read it, so XSS cannot steal it), `Secure`, `SameSite=Strict` or `Lax`, and `Path=/auth` so it is not sent with every request.",
        ),
        code('typescript', `
          const REFRESH_COOKIE = 'rt';
          const cookieOpts = {
            httpOnly: true,
            secure: true,
            sameSite: 'strict' as const,
            path: '/auth',
            maxAge: 7 * 24 * 3600_000,
          };

          @Controller('auth')
          export class AuthController {
            constructor(private auth: AuthService) {}

            @Public()
            @Post('register')
            register(@Body() dto: RegisterDto) {
              return this.auth.register(dto);
            }

            @Public()
            @UseGuards(AuthGuard('local'))
            @Throttle({ default: { limit: 5, ttl: 60_000 } })
            @HttpCode(200)
            @Post('login')
            async login(@CurrentUser() user: User, @Res({ passthrough: true }) res: Response) {
              const { accessToken, refreshToken } = await this.auth.issueTokens(user);
              res.cookie(REFRESH_COOKIE, refreshToken, cookieOpts);
              return { accessToken };
            }

            @Public()
            @HttpCode(200)
            @Post('refresh')
            async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
              const { accessToken, refreshToken } = await this.auth.refresh(req.cookies[REFRESH_COOKIE]);
              res.cookie(REFRESH_COOKIE, refreshToken, cookieOpts);
              return { accessToken };
            }

            @HttpCode(204)
            @Post('logout')
            async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
              await this.auth.logout(req.cookies[REFRESH_COOKIE]);
              res.clearCookie(REFRESH_COOKIE, { path: '/auth' });
            }

            @Get('me')
            me(@CurrentUser() user: { id: string; role: string }) {
              return user;
            }
          }
        `, {
          title: t('auth.controller.ts', 'auth.controller.ts'),
          notes: [
            [21, '`AuthGuard(\'local\')` بيشغّل `LocalStrategy.validate` قبل الـ handler.', '`AuthGuard(\'local\')` runs `LocalStrategy.validate` before the handler.'],
            [22, 'rate limit على الـ login ضد brute force (من `@nestjs/throttler`).', 'Rate-limit login against brute force (from `@nestjs/throttler`).'],
            [25, '`passthrough: true` بيخلي Nest يكمل يعمل serialize للـ return value رغم إننا لمسنا `res`.', '`passthrough: true` lets Nest keep serializing the return value even though we touched `res`.'],
          ],
          output: `
            POST /auth/login -> 200
            Set-Cookie: rt=Vt3...; Path=/auth; HttpOnly; Secure; SameSite=Strict
            { "accessToken": "eyJhbGciOiJIUzI1NiJ9..." }
          `,
        }),
        p(
          "ونخلي الـ JWT guard **global** بـ `APP_GUARD` ومعاه `@Public()` للاستثناءات، عشان أي route جديدة تبقى محمية by default (secure by default):",
          "Make the JWT guard **global** via `APP_GUARD` with `@Public()` for exceptions, so any new route is protected by default (secure by default):",
        ),
        code('typescript', `
          @Injectable()
          export class JwtAuthGuard extends AuthGuard('jwt') {
            constructor(private reflector: Reflector) { super(); }

            canActivate(ctx: ExecutionContext) {
              const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()]);
              return isPublic ? true : super.canActivate(ctx);
            }
          }

          @Module({
            imports: [UsersModule, PassportModule, JwtModule.register({}), TypeOrmModule.forFeature([RefreshToken])],
            providers: [AuthService, PasswordService, LocalStrategy, JwtStrategy,
              { provide: APP_GUARD, useClass: JwtAuthGuard }],
            controllers: [AuthController],
          })
          export class AuthModule {}
        `, {
          notes: [[12, '`JwtModule.register({})` فاضي لأننا بنمرر الـ secret في كل `signAsync` (access و refresh ممكن يبقوا secrets مختلفة).', '`JwtModule.register({})` is empty because we pass the secret on each `signAsync` (access and refresh may use different secrets).']],
        }),
        version(
          "NestJS 11 + Express 5: محتاج `cookie-parser` (`app.use(cookieParser())`) عشان `req.cookies` تشتغل. `@nestjs/jwt` 11 بيستخدم `jsonwebtoken` 9.",
          "NestJS 11 + Express 5: you need `cookie-parser` (`app.use(cookieParser())`) for `req.cookies` to work. `@nestjs/jwt` 11 uses `jsonwebtoken` 9.",
        ),
      ]),
      sec('practices', t('أخطاء شائعة و best practices', 'Common mistakes and best practices'), [
        mistake(
          "تحط بيانات حساسة في الـ JWT payload. الـ JWT **signed مش encrypted** — أي حد يقدر يعمل base64 decode ويقرا الـ payload. حط `sub` و `role` بس.",
          "Putting sensitive data in the JWT payload. A JWT is **signed, not encrypted** — anyone can base64-decode and read it. Put only `sub` and `role`.",
        ),
        mistake(
          "تخزن الـ access token في `localStorage`. أي XSS يسرقه. لو مضطر، خليه قصير جداً، وخلّي الـ refresh في HttpOnly cookie.",
          "Storing the access token in `localStorage`. Any XSS steals it. If you must, keep it very short-lived and keep the refresh token in an HttpOnly cookie.",
        ),
        ul(
          ['استخدم `argon2id` أو `bcrypt` (cost ≥ 12) — مش sha/md5.', 'Use `argon2id` or `bcrypt` (cost ≥ 12) — never sha/md5.'],
          ['access token ≤ 15 دقيقة، refresh token opaque و hashed في الـ DB مع rotation.', 'Access token ≤ 15 minutes; refresh token opaque, hashed in the DB, rotated.'],
          ['secrets من `ConfigService` مع validation، ومختلفة لكل environment.', 'Secrets come from `ConfigService` with validation, different per environment.'],
          ['rate limiting على login و register و forgot-password.', 'Rate limiting on login, register and forgot-password.'],
          ['لما الـ user يغير الـ password: الغي كل الـ refresh tokens بتاعته.', 'On password change, revoke all of that user\'s refresh tokens.'],
          ['لو عندك microservices كتير، استخدم RS256/EdDSA (private key للـ signing، public key للـ verify) بدل HS256.', 'With many microservices, prefer RS256/EdDSA (private key signs, public key verifies) over HS256.'],
        ),
        best(
          "خلي الـ auth module مسؤول عن الـ identity بس (مين إنت). الـ permissions في module/guard منفصل ([[nestjs-auth-rbac]]). وحط الـ global guard بحيث أي endpoint جديد يبقى محمي تلقائياً.",
          "Keep the auth module responsible only for identity (who you are). Put permissions in a separate module/guard ([[nestjs-auth-rbac]]). Register the guard globally so every new endpoint is protected automatically.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه `sha256(password)` مش كفاية لتخزين الـ passwords؟', 'Why is `sha256(password)` not enough for storing passwords?'),
        options: [
          t('لأنه بيتفك', 'Because it is reversible'),
          t('لأنه سريع جداً فالـ brute force رخيص، ومن غير salt الـ rainbow tables تشتغل', 'It is very fast so brute force is cheap, and without a salt rainbow tables work'),
          t('لأنه بيطلع output طويل', 'Because its output is long'),
          t('لأن Nest مش بيدعمه', 'Because Nest does not support it'),
        ],
        answer: 1,
        explanation: t('الـ password hashing محتاج algorithm بطيء عن قصد و salt: argon2id أو bcrypt.', 'Password hashing needs a deliberately slow algorithm with a salt: argon2id or bcrypt.'),
        difficulty: 'beginner',
      },
      {
        q: t('اللي بترجعه `validate()` في الـ Passport strategy بيروح فين؟', 'Where does the value returned by a Passport strategy\'s `validate()` go?'),
        options: [t('الـ response body', 'The response body'), t('`req.user`', '`req.user`'), t('الـ JWT payload', 'The JWT payload'), t('الـ session store', 'The session store')],
        answer: 1,
        explanation: t('Passport بيحط الـ return value في `req.user` وبعدين الـ handler يقراه بـ `@CurrentUser()`.', 'Passport places the return value on `req.user`, which the handler reads via `@CurrentUser()`.'),
        difficulty: 'beginner',
      },
      {
        q: t('عميل قدّم refresh token اتعمله rotation قبل كده. التصرف الصح؟', 'A client presents a refresh token that was already rotated. What is the correct response?'),
        options: [
          t('نرجع tokens جديدة عادي', 'Issue new tokens as normal'),
          t('نتجاهله ونرجع 200', 'Ignore it and return 200'),
          t('نعتبرها سرقة ونلغي الـ token family كلها ونرجع 401', 'Treat it as theft, revoke the whole token family, return 401'),
          t('نمد الـ expiry', 'Extend its expiry'),
        ],
        answer: 2,
        explanation: t('ده جوهر الـ reuse detection: واحد من الطرفين (الـ user أو الـ attacker) معاه token قديم.', 'That is the essence of reuse detection: one of the parties (user or attacker) holds a stale token.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنسب مكان للـ refresh token في الـ browser؟', 'Best place for the refresh token in a browser?'),
        options: [t('localStorage', 'localStorage'), t('sessionStorage', 'sessionStorage'), t('cookie HttpOnly + Secure + SameSite', 'An HttpOnly + Secure + SameSite cookie'), t('query string', 'Query string')],
        answer: 2,
        explanation: t('الـ HttpOnly بيمنع JS من قرايته فـ XSS ميسرقوش، و SameSite بيقلل CSRF.', 'HttpOnly prevents JS from reading it so XSS cannot steal it, and SameSite mitigates CSRF.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Logout من كل الأجهزة', 'Logout from all devices'),
        difficulty: 'intermediate',
        requirements: [
          t('endpoint `POST /auth/logout-all` محمي بالـ JWT', 'A JWT-protected `POST /auth/logout-all` endpoint'),
          t('يلغي كل الـ refresh tokens بتاعة الـ user', 'Revokes all refresh tokens of the user'),
          t('يلغي كمان الـ access tokens الحالية فوراً (من غير ما نستنى 15 دقيقة)', 'Also invalidates current access tokens immediately (without waiting 15 minutes)'),
        ],
        hints: [t('خزن `tokenVersion` على الـ user وحطه في الـ JWT payload، وقارنه في `JwtStrategy.validate`... أو استخدم Redis cache له.', 'Store a `tokenVersion` on the user, put it in the JWT payload and compare it in `JwtStrategy.validate`... or cache it in Redis.')],
        expected: t('بعد logout-all أي access أو refresh token قديم يرجع 401.', 'After logout-all, any old access or refresh token returns 401.'),
        solution: {
          lang: 'typescript',
          code: `// payload: { sub, role, ver }
async logoutAll(userId: string) {
  await this.tokens.update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  await this.users.increment({ id: userId }, 'tokenVersion', 1);
  await this.cache.del(\`tv:\${userId}\`);
}

// JwtStrategy
async validate(p: { sub: string; role: string; ver: number }) {
  const current = await this.cache.wrap(\`tv:\${p.sub}\`, () => this.users.getTokenVersion(p.sub), 60_000);
  if (p.ver !== current) throw new UnauthorizedException('Session revoked');
  return { id: p.sub, role: p.role };
}`,
        },
        explanation: t('ده بيضحي بشوية من الـ statelessness (cache lookup) مقابل revoke فوري — trade-off مقبول في معظم الأنظمة.', 'This trades a bit of statelessness (a cache lookup) for instant revocation — an acceptable trade-off for most systems.'),
      },
    ],
    interview: [
      {
        q: t('اشرح access/refresh token flow وليه محتاجين الاتنين.', 'Explain the access/refresh token flow and why we need both.'),
        a: t(
          'الـ access token قصير و stateless فالـ verify سريع ومن غير DB، بس مينفعش يتعمله revoke بسهولة، فبنقلل عمره. الـ refresh token طويل بس stateful في الـ DB فنقدر نلغيه، وبيتبعت لـ endpoint واحد بس. مع rotation و reuse detection أي سرقة بتنكشف.',
          'The access token is short and stateless, so verification is fast and DB-free, but it cannot easily be revoked, so we keep its lifetime short. The refresh token is long-lived but stateful in the DB, so it is revocable, and it is sent to a single endpoint. With rotation and reuse detection, theft gets detected.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تعمل revoke لـ access token فوراً؟', 'How do you revoke an access token immediately?'), t('HS256 ولا RS256؟', 'HS256 or RS256?')],
      },
      {
        q: t('إزاي `AuthGuard(\'jwt\')` بيشتغل جوه Nest؟', 'How does `AuthGuard(\'jwt\')` work inside Nest?'),
        a: t(
          '`AuthGuard` mixin بيرجع class فيها `canActivate` بتنادي `passport.authenticate(name)` على الـ req/res من الـ ExecutionContext. الـ strategy اتسجلت في Passport لما Nest عمل instantiate لـ `JwtStrategy` (الـ constructor بتاع `PassportStrategy` بيعمل `passport.use`). لو الـ validate رجع قيمة بتتحط في `req.user`، لو رمى أو رجع falsy الـ guard بيرمي `UnauthorizedException`.',
          'The `AuthGuard` mixin returns a class whose `canActivate` calls `passport.authenticate(name)` with req/res from the ExecutionContext. The strategy was registered with Passport when Nest instantiated `JwtStrategy` (the `PassportStrategy` constructor calls `passport.use`). If `validate` returns a value it lands on `req.user`; if it throws or returns falsy, the guard throws `UnauthorizedException`.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('ليه بنعمل hash للـ refresh token في الـ DB رغم إنه random؟', 'Why hash the refresh token in the DB even though it is random?'),
        a: t('عشان لو الـ DB أو backup اتسرب، الـ attacker ميقدرش يستخدم الـ tokens مباشرة. sha256 كفاية لأن الـ entropy عالية جداً فمفيش brute force عملي.', 'So that if the DB or a backup leaks, the attacker cannot use the tokens directly. sha256 suffices because the entropy is so high that brute force is impractical.'),
        level: 'mid',
        kind: 'concept',
        mistakes: [t('تخزين الـ token plain.', 'Storing the token in plain text.')],
      },
    ],
    related: ['nestjs-guards', 'nestjs-auth-rbac', 'nestjs-auth-sessions-oauth', 'nestjs-config-module', 'security'],
    realWorld: [
      t('أغلب الـ SPAs + mobile apps بتستخدم access token قصير + refresh token متعمله rotation.', 'Most SPAs and mobile apps use a short access token plus a rotated refresh token.'),
      t('Auth0 و Okta بيطبقوا refresh token rotation مع reuse detection بنفس الفكرة.', 'Auth0 and Okta implement refresh token rotation with reuse detection using the same idea.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 2. RBAC & permissions
  {
    id: 'nestjs-auth-rbac',
    title: t('Authorization: RBAC و Permissions و Policies', 'Authorization: RBAC, Permissions and Policies'),
    summary: t(
      'من `@Roles()` البسيط لـ permission-based access control وبعدين attribute/ownership policies بـ CASL — وإزاي تصمم جداول roles و permissions وتعملها cache.',
      'From a simple `@Roles()` to permission-based access control and then attribute/ownership policies with CASL — and how to model roles and permissions tables and cache them.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    group: G,
    prerequisites: ['nestjs-auth-jwt-refresh', 'nestjs-guards'],
    objectives: [
      t('تفرق بين RBAC و permission-based و ABAC', 'Distinguish RBAC, permission-based access and ABAC'),
      t('تكتب `@Roles()` و `@RequirePermissions()` decorators مع guards', 'Write `@Roles()` and `@RequirePermissions()` decorators with guards'),
      t('تصمم DB schema لـ users/roles/permissions', 'Design a DB schema for users/roles/permissions'),
      t('تطبق ownership و field-level rules بـ CASL', 'Apply ownership and field-level rules with CASL'),
    ],
    sections: [
      sec('models', t('تلات مستويات للـ authorization', 'Three levels of authorization'), [
        p(
          "بص، فيه تلات طرق مشهورة. **RBAC**: الـ user ليه role (`admin`, `editor`) والـ route بتقول مين يدخل. بسيطة بس بتتكسر لما تحتاج \"الـ editor يقدر يعمل publish بس مش delete\". **Permission-based**: الـ role عبارة عن مجموعة permissions (`post:create`, `post:publish`)، والـ route بتطلب permission مش role — كده تقدر تعمل roles جديدة من الـ admin panel من غير deploy. **ABAC/policies**: القرار بيعتمد على attributes: \"تقدر تعدل الـ post لو إنت صاحبه ولسه draft\".",
          "There are three well-known approaches. **RBAC**: the user has a role (`admin`, `editor`) and the route says who may enter. Simple, but it breaks once you need \"an editor can publish but not delete\". **Permission-based**: a role is a set of permissions (`post:create`, `post:publish`), and routes require permissions rather than roles — so new roles can be created from an admin panel without a deploy. **ABAC/policies**: the decision depends on attributes: \"you may edit the post if you own it and it is still a draft\".",
        ),
        table(
          [t('النموذج', 'Model'), t('السؤال', 'Question'), t('مثال', 'Example'), t('مناسب لـ', 'Fits')],
          ['RBAC', t('إنت role إيه؟', 'What role are you?'), "@Roles('admin')", t('admin panels صغيرة', 'Small admin panels')],
          [t('Permissions', 'Permissions'), t('معاك الـ permission دي؟', 'Do you hold this permission?'), "@RequirePermissions('post:publish')", t('SaaS بـ roles قابلة للتخصيص', 'SaaS with customizable roles')],
          ['ABAC / CASL', t('الـ attributes بتسمح؟', 'Do attributes allow it?'), 'can(update, post) if post.authorId == user.id', t('ownership، multi-tenant، field rules', 'Ownership, multi-tenancy, field rules')],
        ),
        diagram(`
          erDiagram
            USER ||--o{ USER_ROLE : has
            ROLE ||--o{ USER_ROLE : assigned
            ROLE ||--o{ ROLE_PERMISSION : grants
            PERMISSION ||--o{ ROLE_PERMISSION : included
            USER { uuid id string email }
            ROLE { int id string name }
            PERMISSION { int id string action string subject }
        `, t('schema كلاسيكي many-to-many', 'Classic many-to-many schema')),
      ]),
      sec('roles', t('@Roles و RolesGuard', '@Roles and RolesGuard'), [
        p(
          "بنستخدم `Reflector.createDecorator` (Nest 10+) اللي بيعمل decorator typed وبيقراه الـ guard من غير string keys:",
          "We use `Reflector.createDecorator` (Nest 10+), which creates a typed decorator the guard can read without string keys:",
        ),
        code('typescript', `
          export type Role = 'admin' | 'editor' | 'user';
          export const Roles = Reflector.createDecorator<Role[]>();

          @Injectable()
          export class RolesGuard implements CanActivate {
            constructor(private reflector: Reflector) {}

            canActivate(ctx: ExecutionContext): boolean {
              const required = this.reflector.getAllAndOverride(Roles, [ctx.getHandler(), ctx.getClass()]);
              if (!required?.length) return true;
              const { user } = ctx.switchToHttp().getRequest();
              if (!user) throw new UnauthorizedException();
              return required.includes(user.role);
            }
          }

          @Controller('admin/users')
          @Roles(['admin'])
          export class AdminUsersController {
            @Get() list() { /* ... */ }

            @Roles(['admin', 'editor'])
            @Get('stats') stats() { /* ... */ }
          }
        `, {
          notes: [
            [2, 'الـ decorator نفسه هو الـ key — مفيش `SetMetadata(\'roles\')` بـ string ممكن يتكتب غلط.', 'The decorator itself is the key — no `SetMetadata(\'roles\')` string that could be mistyped.'],
            [10, '`getAllAndOverride`: الـ method-level بيغلب الـ class-level.', '`getAllAndOverride`: method-level wins over class-level.'],
            [14, '`false` → Nest بيرمي `ForbiddenException` 403.', '`false` → Nest throws `ForbiddenException` 403.'],
          ],
        }),
        info(
          "ترتيب الـ global guards مهم: `JwtAuthGuard` الأول (يملا `req.user`)، وبعدين `RolesGuard`. لو سجلتهم كـ `APP_GUARD` في نفس الـ module، الترتيب هو ترتيب الـ providers array.",
          "Global guard order matters: `JwtAuthGuard` first (fills `req.user`), then `RolesGuard`. When registered as `APP_GUARD` in the same module, order follows the providers array.",
        ),
      ]),
      sec('permissions', t('Permission-based مع cache', 'Permission-based with caching'), [
        p(
          "هنا الـ role بتاع الـ user بيتحول لـ set من الـ permissions. مش هنحط الـ permissions في الـ JWT (هتبقى كبيرة وقديمة لو الـ admin غيّر الـ role)؛ هنجيبها من الـ DB ونعملها cache في Redis لمدة دقيقة، ونمسح الـ cache لما الـ role يتعدل.",
          "Here the user's roles resolve to a set of permissions. We do not put permissions in the JWT (it would be large and stale when an admin changes a role); we load them from the DB and cache them in Redis for a minute, invalidating the cache when the role changes.",
        ),
        code('typescript', `
          export type Permission = \`\${'post' | 'user' | 'invoice'}:\${'read' | 'create' | 'update' | 'delete' | 'publish'}\`;
          export const RequirePermissions = Reflector.createDecorator<Permission[]>();

          @Injectable()
          export class PermissionsService {
            constructor(
              @InjectRepository(User) private users: Repository<User>,
              @Inject(CACHE_MANAGER) private cache: Cache,
            ) {}

            async forUser(userId: string): Promise<Set<string>> {
              const cached = await this.cache.get<string[]>(\`perms:\${userId}\`);
              if (cached) return new Set(cached);
              const rows: { name: string }[] = await this.users.query(
                \`SELECT DISTINCT p.action || ':' || p.subject AS name
                   FROM user_roles ur
                   JOIN role_permissions rp ON rp.role_id = ur.role_id
                   JOIN permissions p ON p.id = rp.permission_id
                  WHERE ur.user_id = $1\`, [userId]);
              const names = rows.map((r) => r.name);
              await this.cache.set(\`perms:\${userId}\`, names, 60_000);
              return new Set(names);
            }
          }

          @Injectable()
          export class PermissionsGuard implements CanActivate {
            constructor(private reflector: Reflector, private perms: PermissionsService) {}

            async canActivate(ctx: ExecutionContext) {
              const required = this.reflector.getAllAndOverride(RequirePermissions, [ctx.getHandler(), ctx.getClass()]);
              if (!required?.length) return true;
              const user = ctx.switchToHttp().getRequest().user;
              const granted = await this.perms.forUser(user.id);
              const missing = required.filter((p) => !granted.has(p));
              if (missing.length) throw new ForbiddenException(\`Missing permission: \${missing.join(', ')}\`);
              return true;
            }
          }

          // usage
          @RequirePermissions(['post:publish'])
          @Post(':id/publish')
          publish(@Param('id', ParseUUIDPipe) id: string) { return this.posts.publish(id); }
        `, {
          notes: [
            [1, 'template literal type بيخلي TypeScript يمنع permission مكتوبة غلط زي `post:pubish`.', 'A template literal type makes TypeScript reject a mistyped permission like `post:pubish`.'],
            [21, 'cache لمدة 60 ثانية: trade-off بين سرعة الـ guard وسرعة تطبيق تغيير الـ role.', '60-second cache: a trade-off between guard speed and how fast role changes apply.'],
            [35, 'رسالة 403 واضحة بتسهّل الـ debugging للـ frontend.', 'A clear 403 message eases frontend debugging.'],
          ],
          output: `
            POST /posts/7c1.../publish  (user role: author)
            403 { "statusCode": 403, "message": "Missing permission: post:publish" }
          `,
        }),
      ]),
      sec('casl', t('Policies و Ownership بـ CASL', 'Policies and ownership with CASL'), [
        p(
          "الـ guard مبيعرفش الـ resource: الـ route بتقول `PATCH /posts/:id` بس الـ guard ميعرفش صاحب الـ post مين من غير ما يجيبه. CASL بتديك **ability** object تعرّف فيه rules بشروط، وبعدين تسأله `ability.can('update', post)`. أنضف مكان للـ check ده غالباً **جوه الـ service** بعد ما تجيب الـ entity، مش في الـ guard (عشان متجيبش الـ entity مرتين).",
          "A guard does not know the resource: the route says `PATCH /posts/:id`, but the guard cannot know the owner without loading the post. CASL gives you an **ability** object where you define conditional rules, then ask `ability.can('update', post)`. The cleanest place for that check is usually **inside the service** after loading the entity, not in the guard (to avoid loading it twice).",
        ),
        code('typescript', `
          import { AbilityBuilder, createMongoAbility, MongoAbility, subject } from '@casl/ability';

          type Actions = 'manage' | 'read' | 'create' | 'update' | 'delete' | 'publish';
          type Subjects = 'Post' | 'User' | 'all';
          export type AppAbility = MongoAbility<[Actions, Subjects]>;

          @Injectable()
          export class AbilityFactory {
            createFor(user: { id: string; role: string; tenantId: string }): AppAbility {
              const { can, cannot, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

              if (user.role === 'admin') {
                can('manage', 'all');
              } else {
                can('read', 'Post', { tenantId: user.tenantId, status: 'published' });
                can(['update', 'delete'], 'Post', { authorId: user.id, status: 'draft' });
                cannot('update', 'Post', ['authorId', 'tenantId']); // field-level rule
              }
              return build();
            }
          }

          @Injectable()
          export class PostsService {
            constructor(private repo: PostsRepository, private abilities: AbilityFactory) {}

            async update(user: AuthUser, id: string, dto: UpdatePostDto) {
              const post = await this.repo.findOneOrFail(id);
              const ability = this.abilities.createFor(user);
              if (ability.cannot('update', subject('Post', post))) {
                throw new ForbiddenException('You cannot edit this post');
              }
              return this.repo.save({ ...post, ...dto });
            }
          }
        `, {
          notes: [
            [16, 'الشروط مكتوبة بـ Mongo query syntax؛ CASL بيقيّمها على الـ object.', 'Conditions use Mongo query syntax; CASL evaluates them against the object.'],
            [17, 'field-level: حتى صاحب الـ post ميقدرش يغير `authorId`.', 'Field-level: even the owner cannot change `authorId`.'],
            [30, '`subject(\'Post\', post)` بيقول لـ CASL نوع الـ plain object.', '`subject(\'Post\', post)` tells CASL the type of a plain object.'],
          ],
        }),
        tip(
          "لقوائم (list endpoints) متجيبش كل حاجة وتفلتر في الـ memory. حوّل الـ rules لـ query: `@casl/prisma` بيدي `accessibleBy(ability).Post` كـ `where` جاهز، ولـ TypeORM ابني الـ where من `tenantId` و `authorId` يدوياً.",
          "For list endpoints, do not load everything and filter in memory. Turn the rules into a query: `@casl/prisma` provides `accessibleBy(ability).Post` as a ready `where`; for TypeORM build the where from `tenantId` and `authorId` yourself.",
        ),
      ]),
      sec('practices', t('أخطاء و best practices', 'Mistakes and best practices'), [
        mistake(
          "**IDOR** (Insecure Direct Object Reference): تتأكد إن الـ user عامل login بس متتأكدش إن `GET /invoices/42` بتاعته. ده أشهر bug أمني في الـ APIs (OWASP API1: BOLA). كل query لازم تتفلتر بالـ owner أو الـ tenant.",
          "**IDOR** (Insecure Direct Object Reference): checking that the user is logged in but not that `GET /invoices/42` belongs to them. It is the most common API security bug (OWASP API1: BOLA). Every query must be scoped by owner or tenant.",
        ),
        mistake(
          "تعمل check على الـ role في الـ frontend بس. الـ frontend بيخبي الزرار للـ UX؛ الـ backend هو اللي لازم يمنع.",
          "Checking roles only in the frontend. The frontend hides the button for UX; the backend must enforce.",
        ),
        ul(
          ['deny by default: route من غير metadata = محتاجة auth على الأقل.', 'Deny by default: a route with no metadata still requires authentication.'],
          ['permissions مش roles في الكود: `@RequirePermissions(\'invoice:refund\')` أوضح وأمرن من `@Roles(\'finance\')`.', 'Permissions, not roles, in code: `@RequirePermissions(\'invoice:refund\')` is clearer and more flexible than `@Roles(\'finance\')`.'],
          ['ownership checks جوه الـ service أو الـ repository (scoped queries).', 'Ownership checks inside the service or repository (scoped queries).'],
          ['audit log لأي تغيير في roles/permissions.', 'Audit-log every change to roles/permissions.'],
          ['اكتب tests لكل combination حساسة (مين يقدر يعمل refund).', 'Write tests for every sensitive combination (who can refund).'],
        ),
        best(
          "قسم المسؤوليات: guard للـ coarse-grained (معاك `post:update` أصلاً؟) والـ service للـ fine-grained (الـ post ده بتاعك؟). كده الـ guard ميحتاجش يجيب entities، والـ service مش بيكرر logic الـ roles.",
          "Split responsibilities: the guard handles coarse-grained checks (do you hold `post:update` at all?) and the service handles fine-grained ones (is this post yours?). The guard never loads entities and the service never duplicates role logic.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`Reflector.createDecorator<Role[]>()` بيحل مشكلة إيه مقارنة بـ `SetMetadata`؟', 'What does `Reflector.createDecorator<Role[]>()` solve compared to `SetMetadata`?'),
        options: [t('أسرع في الـ runtime', 'Faster at runtime'), t('typed ومن غير string key ممكن يتكتب غلط', 'Typed, with no string key that can be mistyped'), t('بيشتغل في الـ microservices بس', 'Works only in microservices'), t('بيعمل cache للـ roles', 'Caches roles')],
        answer: 1,
        explanation: t('الـ decorator نفسه بيبقى الـ key والـ type بيتنقل للـ `reflector.get`.', 'The decorator itself is the key and its type flows into `reflector.get`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('user عامل login وطلب `GET /invoices/99` وهي فاتورة user تاني فرجعت. اسم الثغرة؟', 'A logged-in user calls `GET /invoices/99`, which belongs to another user, and it is returned. Name the flaw.'),
        options: ['XSS', 'CSRF', t('IDOR / BOLA', 'IDOR / BOLA'), 'SQL injection'],
        answer: 2,
        explanation: t('الـ authentication اتعمل بس الـ object-level authorization لأ.', 'Authentication happened, but object-level authorization did not.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه مش بنحط الـ permissions جوه الـ JWT غالباً؟', 'Why usually not put permissions inside the JWT?'),
        options: [
          t('لأن JWT ميقبلش arrays', 'JWT cannot hold arrays'),
          t('بتكبّر الـ token وبتبقى قديمة لحد ما يخلص لو الـ admin غيّر الـ role', 'They bloat the token and stay stale until expiry if an admin changes the role'),
          t('لأنها لازم تبقى encrypted', 'They must be encrypted'),
          t('Passport بيمنع ده', 'Passport forbids it'),
        ],
        answer: 1,
        explanation: t('الحل: lookup من DB مع cache قصير و invalidation عند التغيير.', 'The fix: a DB lookup with a short cache and invalidation on change.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Multi-tenant scoping', 'Multi-tenant scoping'),
        difficulty: 'advanced',
        requirements: [
          t('كل user ليه `tenantId` في الـ JWT', 'Every user has a `tenantId` in the JWT'),
          t('أي query على `Project` لازم تتفلتر بالـ tenant أوتوماتيك', 'Every `Project` query must be scoped by tenant automatically'),
          t('admin الـ tenant يقدر يعمل كل حاجة جوه الـ tenant بتاعه بس', 'A tenant admin can do anything, but only within their tenant'),
        ],
        hints: [t('اعمل `TenantContext` request-scoped أو استخدم `AsyncLocalStorage` (nestjs-cls)، و repository wrapper بيضيف `where tenantId`.', 'Create a request-scoped `TenantContext` or use `AsyncLocalStorage` (nestjs-cls), plus a repository wrapper that adds `where tenantId`.')],
        solution: {
          lang: 'typescript',
          code: `@Injectable()
export class ProjectsRepository {
  constructor(@InjectRepository(Project) private repo: Repository<Project>, private cls: ClsService) {}

  private get tenantId(): string {
    const id = this.cls.get<string>('tenantId');
    if (!id) throw new ForbiddenException('No tenant context');
    return id;
  }

  findAll() { return this.repo.find({ where: { tenantId: this.tenantId } }); }

  findOne(id: string) {
    return this.repo.findOneOrFail({ where: { id, tenantId: this.tenantId } }); // 404, never another tenant's row
  }
}

// middleware/guard after JWT: this.cls.set('tenantId', req.user.tenantId)
// ability: if (user.role === 'tenant-admin') can('manage', 'Project', { tenantId: user.tenantId });`,
        },
        explanation: t('الـ scoping في الـ repository بيخلي نسيان الـ filter مستحيل تقريباً، والـ 404 بدل 403 بيخبي وجود الـ resource.', 'Scoping in the repository makes forgetting the filter nearly impossible, and returning 404 instead of 403 hides the resource\'s existence.'),
      },
    ],
    interview: [
      {
        q: t('صمم authorization لـ SaaS فيه roles بيعملها كل عميل بنفسه.', 'Design authorization for a SaaS where each customer defines its own roles.'),
        a: t(
          'permission-based: جدول permissions ثابت معرّف في الكود (`invoice:refund`)، roles لكل tenant بيختار منها، user_roles. الـ routes بتطلب permissions. الـ guard بيجيب الـ permissions من cache (Redis) مع invalidation عند التعديل. ownership و tenant scoping في الـ repositories. audit log للتغييرات.',
          'Permission-based: a fixed permissions catalogue defined in code (`invoice:refund`), per-tenant roles composed from it, and user_roles. Routes require permissions. The guard loads permissions from a Redis cache with invalidation on edit. Ownership and tenant scoping live in repositories. Audit-log changes.',
        ),
        level: 'advanced',
        kind: 'system-design',
      },
      {
        q: t('فين تعمل ownership check: guard ولا service؟', 'Where do you do ownership checks: guard or service?'),
        a: t('غالباً الـ service/repository لأنها اللي بتجيب الـ entity؛ الـ guard ممكن يعمله بس هيجيب الـ entity مرتين أو هيحتاج يحطها على الـ request. الـ guard للـ coarse checks.', 'Usually the service/repository, since it loads the entity; a guard can do it but would load the entity twice or need to stash it on the request. Guards are for coarse checks.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('401 ولا 403؟', '401 or 403?'),
        a: t('401: مش عارفين إنت مين (token ناقص/منتهي). 403: عارفين إنت مين ومش مسموحلك. ولو مش عايز تكشف وجود الـ resource رجّع 404.', '401: we do not know who you are (missing/expired token). 403: we know who you are and you are not allowed. To hide a resource\'s existence, return 404.'),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['nestjs-auth-jwt-refresh', 'nestjs-guards', 'nestjs-decorators-metadata', 'nestjs-project-rbac', 'security'],
    realWorld: [
      t('GitHub بيستخدم roles لكل org مع permissions دقيقة لكل repo.', 'GitHub uses per-org roles with fine-grained per-repo permissions.'),
      t('أنظمة الـ ERP بتسمح للعميل يعرّف roles من admin panel — permission-based بالظبط.', 'ERP systems let customers define roles from an admin panel — exactly permission-based access.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 3. Sessions, cookies, OAuth/OIDC
  {
    id: 'nestjs-auth-sessions-oauth',
    title: t('Sessions و Cookies و OAuth 2.0 / OIDC', 'Sessions, Cookies and OAuth 2.0 / OIDC'),
    summary: t(
      'إمتى الـ server-side sessions أحسن من JWT، إزاي تعمل `express-session` مع Redis صح، وإزاي "Login with Google" بيشتغل فعلاً (Authorization Code + PKCE + OIDC) وتطبقه في Nest.',
      'When server-side sessions beat JWTs, how to set up `express-session` with Redis correctly, and how "Login with Google" really works (Authorization Code + PKCE + OIDC) and how to implement it in Nest.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    group: G,
    prerequisites: ['nestjs-auth-jwt-refresh'],
    objectives: [
      t('تعمل session auth بـ Redis store وإعدادات cookies آمنة', 'Implement session auth with a Redis store and secure cookie settings'),
      t('تفهم CSRF وإمتى تحتاج حماية منه', 'Understand CSRF and when you need protection'),
      t('تشرح OAuth 2.0 Authorization Code + PKCE و OIDC ID token', 'Explain OAuth 2.0 Authorization Code + PKCE and the OIDC ID token'),
      t('تعمل Google login بـ Passport وتربطه بحسابات موجودة', 'Implement Google login with Passport and link it to existing accounts'),
    ],
    sections: [
      sec('sessions', t('Server-side sessions بـ Redis', 'Server-side sessions with Redis'), [
        p(
          "لو الـ frontend والـ API على نفس الـ site (مثلاً `app.example.com` و `api.example.com`)، الـ session cookie غالباً أبسط وأأمن من JWT: الـ browser بيبعتها لوحده، JS مش شايفها، والـ logout فوري. الـ session id عشوائي والـ data متخزنة في Redis، فأي instance من الـ API تقدر تقرأها (horizontal scaling).",
          "If the frontend and API share a site (e.g. `app.example.com` and `api.example.com`), a session cookie is often simpler and safer than a JWT: the browser sends it automatically, JS cannot see it, and logout is instant. The session id is random and the data lives in Redis, so any API instance can read it (horizontal scaling).",
        ),
        code('typescript', `
          // main.ts
          import session from 'express-session';
          import { RedisStore } from 'connect-redis';
          import { createClient } from 'redis';

          const redis = createClient({ url: process.env.REDIS_URL });
          await redis.connect();

          app.set('trust proxy', 1); // behind Nginx/ALB so "secure" cookies work
          app.use(
            session({
              store: new RedisStore({ client: redis, prefix: 'sess:' }),
              name: 'sid',
              secret: config.getOrThrow('SESSION_SECRET'),
              resave: false,
              saveUninitialized: false,
              rolling: true,
              cookie: { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 8 * 3600_000 },
            }),
          );

          // auth.controller.ts
          @Public()
          @UseGuards(AuthGuard('local'))
          @Post('login')
          login(@Req() req: Request, @CurrentUser() user: User) {
            return new Promise((resolve, reject) =>
              req.session.regenerate((err) => {
                if (err) return reject(err);
                req.session.userId = user.id;
                resolve({ id: user.id, email: user.email });
              }),
            );
          }
        `, {
          notes: [
            [9, 'من غير `trust proxy` الـ express هيشوف الـ request http فمش هيبعت cookie `secure`.', 'Without `trust proxy`, Express sees the request as http and will not send a `secure` cookie.'],
            [16, '`saveUninitialized: false` يمنع إنشاء sessions لكل زائر/bot.', '`saveUninitialized: false` avoids creating sessions for every visitor/bot.'],
            [17, '`rolling` بيجدد الـ expiry مع كل request (idle timeout).', '`rolling` renews the expiry on every request (idle timeout).'],
            [29, '`regenerate` بعد الـ login بيمنع **session fixation**.', '`regenerate` after login prevents **session fixation**.'],
          ],
        }),
        p(
          "وبعدين guard بسيط: `return !!req.session.userId`. مع Fastify استخدم `@fastify/secure-session` أو `@fastify/session`.",
          "Then a simple guard: `return !!req.session.userId`. With Fastify use `@fastify/secure-session` or `@fastify/session`.",
        ),
      ]),
      sec('csrf', t('الـ Cookies و CSRF', 'Cookies and CSRF'), [
        p(
          "أي auth بيعتمد على cookie بيتبعت أوتوماتيك معرّض لـ **CSRF**: موقع شرير يعمل form بيعمل POST على الـ API بتاعك والـ browser يبعت الـ cookie معاه. الدفاعات: `SameSite=Lax/Strict` (بتمنع معظم الحالات cross-site)، check على `Origin` header، و CSRF token (double-submit) للـ forms. الـ Bearer token في header مش معرّض لـ CSRF لأن الـ browser مش بيبعته لوحده.",
          "Any auth relying on an automatically sent cookie is exposed to **CSRF**: an evil site builds a form that POSTs to your API and the browser attaches the cookie. Defences: `SameSite=Lax/Strict` (blocks most cross-site cases), checking the `Origin` header, and a CSRF token (double-submit) for forms. A Bearer token in a header is not exposed to CSRF because the browser never sends it automatically.",
        ),
        table(
          [t('Attribute', 'Attribute'), t('بيعمل إيه', 'What it does')],
          ['HttpOnly', t('JS ميقدرش يقرا الـ cookie → حماية من سرقة بـ XSS', 'JS cannot read the cookie → protection from XSS theft')],
          ['Secure', t('بتتبعت على HTTPS بس', 'Sent over HTTPS only')],
          ['SameSite=Lax', t('مش بتتبعت مع cross-site POST/fetch، بتتبعت مع top-level GET navigation', 'Not sent on cross-site POST/fetch; sent on top-level GET navigation')],
          ['SameSite=None', t('لازم مع Secure، ومعناها مفيش حماية CSRF من المتصفح', 'Requires Secure and means no browser CSRF protection')],
          ['__Host- prefix', t('بتجبر Secure و Path=/ ومن غير Domain → مفيش subdomain يقدر يكتب فوقها', 'Forces Secure, Path=/ and no Domain → no subdomain can overwrite it')],
        ),
        code('typescript', `
          @Injectable()
          export class OriginGuard implements CanActivate {
            private allowed = new Set(['https://app.example.com']);
            canActivate(ctx: ExecutionContext) {
              const req = ctx.switchToHttp().getRequest<Request>();
              if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
              const origin = req.headers.origin;
              if (!origin || !this.allowed.has(origin)) throw new ForbiddenException('Bad origin');
              return true;
            }
          }
        `, { notes: [[6, 'الـ safe methods مفروض متعملش side effects أصلاً.', 'Safe methods should never have side effects anyway.']] }),
      ]),
      sec('oauth', t('OAuth 2.0 و OIDC: إزاي "Login with Google" بيشتغل', 'OAuth 2.0 and OIDC: how "Login with Google" works'), [
        p(
          "**OAuth 2.0** بروتوكول **authorization**: بيدي تطبيقك access token يقدر يكلم بيه API بالنيابة عن الـ user (مثلاً يقرا Google Calendar). **OIDC** (OpenID Connect) طبقة فوقيه للـ **authentication**: بيضيف `id_token` (JWT) فيه مين الـ user (`sub`, `email`). الـ flow الصح للـ web والـ mobile: **Authorization Code + PKCE**. الـ Implicit flow قديم ومش recommended.",
          "**OAuth 2.0** is an **authorization** protocol: it gives your app an access token to call an API on the user's behalf (e.g. read Google Calendar). **OIDC** (OpenID Connect) is a layer on top for **authentication**: it adds an `id_token` (JWT) stating who the user is (`sub`, `email`). The correct flow for web and mobile is **Authorization Code + PKCE**. The Implicit flow is legacy and not recommended.",
        ),
        diagram(`
          sequenceDiagram
            participant B as Browser
            participant API as Nest API
            participant G as Google
            B->>API: GET /auth/google
            API-->>B: 302 to Google with client_id, redirect_uri, state, code_challenge
            B->>G: user logs in and consents
            G-->>B: 302 to /auth/google/callback?code=XYZ&state=...
            B->>API: GET callback with code
            API->>G: POST /token code + code_verifier + client_secret
            G-->>API: access_token + id_token
            API->>API: verify id_token, find or create user
            API-->>B: Set-Cookie session or app tokens, redirect to app
        `, t('Authorization Code flow مع PKCE', 'Authorization Code flow with PKCE')),
        ul(
          ['`state`: قيمة عشوائية بتتحفظ وبتتأكد منها في الـ callback ضد CSRF في الـ login.', '`state`: a random value stored and checked in the callback to prevent login CSRF.'],
          ['`code_verifier/code_challenge` (PKCE): بيضمن إن اللي بدّل الـ code هو نفس اللي بدأ الـ flow.', '`code_verifier/code_challenge` (PKCE): ensures whoever exchanges the code started the flow.'],
          ['الـ code بيتبدل server-to-server، فالـ tokens عمرها ما بتعدي على الـ URL.', 'The code is exchanged server-to-server, so tokens never pass through the URL.'],
        ),
        code('typescript', `
          import { Strategy, Profile } from 'passport-google-oauth20';

          @Injectable()
          export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
            constructor(config: ConfigService, private auth: AuthService) {
              super({
                clientID: config.getOrThrow('GOOGLE_CLIENT_ID'),
                clientSecret: config.getOrThrow('GOOGLE_CLIENT_SECRET'),
                callbackURL: config.getOrThrow('GOOGLE_CALLBACK_URL'),
                scope: ['openid', 'email', 'profile'],
                state: true,
                pkce: true,
              });
            }

            async validate(_at: string, _rt: string, profile: Profile) {
              const email = profile.emails?.find((e) => e.verified)?.value;
              if (!email) throw new UnauthorizedException('Google email not verified');
              return this.auth.findOrCreateFromProvider('google', profile.id, email, profile.displayName);
            }
          }

          @Controller('auth/google')
          export class GoogleAuthController {
            constructor(private auth: AuthService) {}

            @Public() @UseGuards(AuthGuard('google')) @Get()
            start() { /* guard redirects to Google */ }

            @Public() @UseGuards(AuthGuard('google')) @Get('callback')
            async callback(@CurrentUser() user: User, @Res() res: Response) {
              const { refreshToken } = await this.auth.issueTokens(user);
              res.cookie('rt', refreshToken, { httpOnly: true, secure: true, sameSite: 'lax', path: '/auth' });
              res.redirect('https://app.example.com/after-login');
            }
          }
        `, {
          notes: [
            [11, '`state` و `pkce` محتاجين session store (passport بيحفظ الـ verifier فيه).', '`state` and `pkce` need a session store (passport saves the verifier there).'],
            [18, 'لازم الإيميل يكون verified قبل ما تربطه بحساب موجود — وإلا account takeover.', 'The email must be verified before linking to an existing account — otherwise account takeover.'],
            [19, 'جدول `user_identities(provider, provider_user_id, user_id)` بيسمح بأكتر من provider لنفس الـ user.', 'A `user_identities(provider, provider_user_id, user_id)` table allows several providers per user.'],
            [33, '`sameSite: lax` هنا لأن الـ callback جاي من redirect cross-site.', '`sameSite: lax` here because the callback arrives via a cross-site redirect.'],
          ],
        }),
        warn(
          "متربطش حساب Google بحساب موجود بالإيميل بس لو الـ provider مش بيضمن إن الإيميل verified. ده سبب حالات account takeover حقيقية.",
          "Do not link a Google identity to an existing account by email unless the provider guarantees the email is verified. This has caused real account takeovers.",
        ),
      ]),
      sec('choose', t('تختار إيه؟ و best practices', 'What to choose, and best practices'), [
        table(
          [t('السيناريو', 'Scenario'), t('الاختيار', 'Choice')],
          [t('Web app same-site (SSR أو SPA على نفس الـ domain)', 'Same-site web app (SSR or SPA on the same domain)'), t('Session cookie + Redis', 'Session cookie + Redis')],
          [t('Mobile app + SPA على domains مختلفة', 'Mobile app + SPA on different domains'), t('Access JWT + refresh rotation', 'Access JWT + refresh rotation')],
          [t('Social login', 'Social login'), t('OIDC Authorization Code + PKCE وبعدين session أو tokens بتوعك', 'OIDC Authorization Code + PKCE, then your own session or tokens')],
          [t('Enterprise SSO / كذا تطبيق', 'Enterprise SSO / many apps'), t('Identity provider (Keycloak, Auth0, Cognito) والـ API بيعمل verify لـ JWTs بالـ JWKS', 'An identity provider (Keycloak, Auth0, Cognito); the API verifies JWTs via JWKS')],
          [t('Service-to-service', 'Service-to-service'), t('Client credentials أو mTLS', 'Client credentials or mTLS')],
        ),
        best(
          "متبنيش identity provider كامل بنفسك لو مش ده الـ core business. Keycloak أو Auth0 بيدوك MFA و password reset و SSO جاهزين، والـ Nest API يعمل verify بس للـ JWT بـ `jwks-rsa`.",
          "Do not build a full identity provider yourself unless it is your core business. Keycloak or Auth0 give you MFA, password reset and SSO out of the box; the Nest API only verifies JWTs with `jwks-rsa`.",
        ),
        mistake(
          "`SameSite=None` من غير سبب. ده بيلغي حماية الـ browser ضد CSRF؛ استخدمه بس لو الـ frontend على site تاني فعلاً ومعاه CSRF token.",
          "Using `SameSite=None` without reason. It disables browser CSRF protection; use it only if the frontend truly lives on another site, together with a CSRF token.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الفرق الأساسي بين OAuth 2.0 و OIDC؟', 'The key difference between OAuth 2.0 and OIDC?'),
        options: [
          t('مفيش فرق', 'No difference'),
          t('OAuth للـ authorization (access لـ API)، و OIDC بيضيف authentication بـ id_token', 'OAuth is authorization (API access); OIDC adds authentication via an id_token'),
          t('OIDC أقدم', 'OIDC is older'),
          t('OAuth بيستخدم SAML', 'OAuth uses SAML'),
        ],
        answer: 1,
        explanation: t('الـ id_token هو اللي بيقولك مين الـ user؛ الـ access token مش مضمون إنه بيوصف هوية.', 'The id_token tells you who the user is; an access token is not guaranteed to describe identity.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه بنعمل `req.session.regenerate()` بعد الـ login؟', 'Why call `req.session.regenerate()` after login?'),
        options: [t('عشان الأداء', 'Performance'), t('ضد session fixation', 'To prevent session fixation'), t('عشان نمسح الـ cookie', 'To delete the cookie'), t('مطلوب من Redis', 'Redis requires it')],
        answer: 1,
        explanation: t('لو attacker زرع session id قبل الـ login، الـ regenerate بيديك id جديد.', 'If an attacker planted a session id before login, regenerate issues a new one.'),
        difficulty: 'intermediate',
      },
      {
        q: t('PKCE بيحمي من إيه؟', 'What does PKCE protect against?'),
        options: [t('XSS', 'XSS'), t('Authorization code interception', 'Authorization code interception'), t('SQL injection', 'SQL injection'), t('DDoS', 'DDoS')],
        answer: 1,
        explanation: t('من غير الـ code_verifier الأصلي، اللي اعترض الـ code ميقدرش يبدله بـ tokens.', 'Without the original code_verifier, whoever intercepted the code cannot exchange it for tokens.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('ربط أكتر من provider', 'Link multiple providers'),
        difficulty: 'intermediate',
        requirements: [
          t('جدول `user_identities` فيه unique على (provider, providerUserId)', 'A `user_identities` table with a unique (provider, providerUserId)'),
          t('`findOrCreateFromProvider` يدور بالـ identity الأول، وبعدين بالإيميل الـ verified، وبعدين ينشئ user', '`findOrCreateFromProvider` looks up by identity first, then by verified email, then creates a user'),
          t('كله في transaction', 'All inside a transaction'),
        ],
        solution: {
          lang: 'typescript',
          code: `async findOrCreateFromProvider(provider: string, providerUserId: string, email: string, name: string) {
  return this.dataSource.transaction(async (em) => {
    const identity = await em.findOne(UserIdentity, { where: { provider, providerUserId }, relations: { user: true } });
    if (identity) return identity.user;

    let user = await em.findOne(User, { where: { email } });
    if (!user) user = await em.save(em.create(User, { email, name, emailVerified: true, passwordHash: null }));

    await em.insert(UserIdentity, { provider, providerUserId, userId: user.id });
    return user;
  });
}`,
        },
        explanation: t('الـ identity هي المفتاح الثابت (الإيميل ممكن يتغير عند الـ provider)، والإيميل بيستخدم مرة واحدة بس للربط.', 'The identity is the stable key (the email can change at the provider); the email is used only once for linking.'),
      },
    ],
    interview: [
      {
        q: t('Sessions ولا JWT لـ SPA؟', 'Sessions or JWT for an SPA?'),
        a: t('لو same-site: session cookie (HttpOnly, SameSite) أبسط وأأمن وفيها logout فوري. لو cross-site أو mobile أو APIs كتير: access JWT قصير + refresh في HttpOnly cookie مع rotation. المهم مفيش tokens طويلة العمر في localStorage.', 'If same-site: a session cookie (HttpOnly, SameSite) is simpler, safer and supports instant logout. If cross-site, mobile or many APIs: a short access JWT plus a refresh token in an HttpOnly cookie with rotation. Crucially, no long-lived tokens in localStorage.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('اشرح Authorization Code flow خطوة بخطوة.', 'Walk through the Authorization Code flow.'),
        a: t('redirect للـ provider بـ client_id و redirect_uri و scope و state و code_challenge → الـ user يوافق → redirect بالـ code و state → الـ server يتأكد من الـ state ويبدل الـ code + code_verifier + secret بـ tokens عبر back channel → يعمل verify للـ id_token (signature, aud, iss, exp) → ينشئ session.', 'Redirect to the provider with client_id, redirect_uri, scope, state and code_challenge → user consents → redirect back with code and state → server checks state and exchanges code + code_verifier + secret for tokens over a back channel → verifies the id_token (signature, aud, iss, exp) → creates a session.'),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['nestjs-auth-jwt-refresh', 'nestjs-auth-rbac', 'nestjs-middleware', 'security', 'http'],
    realWorld: [
      t('Shopify و GitHub بيستخدموا session cookies للـ web و OAuth tokens للـ third-party apps.', 'Shopify and GitHub use session cookies for the web and OAuth tokens for third-party apps.'),
      t('شركات كتير بتحط Keycloak قدام كل الـ services وكل Nest service بيعمل verify بالـ JWKS.', 'Many companies put Keycloak in front of all services and each Nest service verifies via JWKS.'),
    ],
  },
];

export default lessons;
