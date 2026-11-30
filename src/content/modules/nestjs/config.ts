import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Configuration', 'Configuration');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. ConfigModule
  {
    id: 'nestjs-config-module',
    title: t('الـ Configuration: ConfigModule و .env و Validation و Namespaces و Secrets', 'Configuration: ConfigModule, .env, Validation, Namespaces and Secrets'),
    summary: t(
      'إزاي تدير الـ config في Nest صح: `@nestjs/config` و ملفات `.env`، validation بـ Joi أو zod عشان الـ app يقع بدري لو فيه متغير ناقص، namespaces بـ `registerAs` مع types، `forRootAsync` للـ modules التانية، الـ secrets، والفرق بين dev و prod.',
      'How to manage config properly in Nest: `@nestjs/config` and `.env` files, validation with Joi or zod so the app fails fast on a missing variable, typed namespaces with `registerAs`, `forRootAsync` for other modules, secrets, and dev vs prod.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: G,
    prerequisites: ['nestjs-custom-providers-scopes', 'nestjs-dynamic-modules-circular-deps'],
    objectives: [
      t('تفهم مبدأ 12-factor config وليه الـ config بيتقري من الـ environment', 'Understand the 12-factor config principle and why config comes from the environment'),
      t('تعمل setup لـ `ConfigModule.forRoot` وتستخدم `ConfigService` بـ types', 'Set up `ConfigModule.forRoot` and use a typed `ConfigService`'),
      t('تعمل validation للـ env بـ Joi أو zod وتخلي الـ app يفشل عند الـ startup', 'Validate env with Joi or zod and make the app fail at startup'),
      t('تقسم الـ config لـ namespaces بـ `registerAs` وتحقنها بـ `ConfigType`', 'Split config into namespaces with `registerAs` and inject them with `ConfigType`'),
      t('تدير الـ secrets والبيئات المختلفة من غير ما تسرّب حاجة', 'Manage secrets and multiple environments without leaking anything'),
    ],
    sections: [
      sec('why', t('ليه config module أصلاً؟', 'Why a config module at all?'), [
        p(
          "بص، نفس الـ build (نفس الـ Docker image) لازم يشتغل في dev و staging و production. اللي بيتغير بين البيئات — الـ DB URL، الـ JWT secret، الـ port، الـ API keys — لازم ميبقاش جوه الكود. ده مبدأ **12-factor app**: الـ config في الـ environment variables. المشكلة إن `process.env` مجرد strings ممكن تبقى `undefined`، ومتفرّقة في كل الكود. `@nestjs/config` بيحل ده: بيحمّل `.env`، يعمل validation، ويديك `ConfigService` تحقنه زي أي provider.",
          "The same build (the same Docker image) must run in dev, staging and production. Whatever differs between environments — DB URL, JWT secret, port, API keys — must not live in code. That is the **12-factor app** principle: config lives in environment variables. The problem is that `process.env` is just strings that may be `undefined`, scattered across the code. `@nestjs/config` solves this: it loads `.env`, validates it, and gives you a `ConfigService` you inject like any provider.",
        ),
        diagram(t(`
          flowchart LR
            A["process.env من الـ OS أو Docker أو K8s"] --> M["ConfigModule.forRoot"]
            B[".env.local ثم .env"] --> M
            M --> V{"validate: Joi أو zod"}
            V -->|"غلط"| X["throw عند الـ bootstrap - الـ app مش بيقوم"]
            V -->|"صح"| S["ConfigService + namespaces"]
            S --> D["TypeOrmModule.forRootAsync و JwtModule.registerAsync و services"]
        `, `
          flowchart LR
            A["process.env from OS, Docker or K8s"] --> M["ConfigModule.forRoot"]
            B[".env.local then .env"] --> M
            M --> V{"validate: Joi or zod"}
            V -->|"invalid"| X["throw at bootstrap - app does not start"]
            V -->|"valid"| S["ConfigService + namespaces"]
            S --> D["TypeOrmModule.forRootAsync, JwtModule.registerAsync, services"]
        `)),
        mistake(
          "تقرا `process.env.JWT_SECRET` مباشرة جوه service. لو المتغير ناقص هتكتشفه لما أول user يعمل login في production، والـ token هيتوقّع بـ `undefined`. اقرا الـ config من مكان واحد ومتحقق منه.",
          "Reading `process.env.JWT_SECRET` directly inside a service. If the variable is missing you discover it when the first user logs in in production, and tokens get signed with `undefined`. Read config from one validated place.",
        ),
      ]),
      sec('basics', t('ConfigModule.forRoot و ConfigService', 'ConfigModule.forRoot and ConfigService'), [
        code('bash', `
          npm i @nestjs/config
        `),
        code('typescript', `
          // app.module.ts
          import { ConfigModule } from '@nestjs/config';

          @Module({
            imports: [
              ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: ['.env.local', '.env'],
                ignoreEnvFile: process.env.NODE_ENV === 'production',
                cache: true,
                expandVariables: true,
              }),
            ],
          })
          export class AppModule {}
        `, {
          notes: [
            [8, '`isGlobal` = مش محتاج تعمل import لـ `ConfigModule` في كل feature module.', '`isGlobal` = no need to import `ConfigModule` in every feature module.'],
            [9, 'لو المتغير موجود في أكتر من ملف، أول ملف في الـ array هو اللي بيكسب. والـ `process.env` الحقيقي بيكسب على الملفات كلها.', 'If a variable exists in several files, the first file in the array wins. Real `process.env` wins over all files.'],
            [10, 'في production الـ variables بتيجي من الـ platform (K8s، ECS، ...) مش من ملف.', 'In production variables come from the platform (K8s, ECS, ...), not from a file.'],
            [11, '`cache` بيخزن القيم بدل ما يقرا `process.env` كل مرة.', '`cache` stores values instead of reading `process.env` every time.'],
            [12, '`expandVariables` بيسمح بـ `DATABASE_URL=postgres://${DB_USER}@...` جوه الـ `.env`.', '`expandVariables` allows `DATABASE_URL=postgres://${DB_USER}@...` inside `.env`.'],
          ],
        }),
        code('ini', `
          # .env  (committed: NO — commit .env.example instead)
          NODE_ENV=development
          PORT=3000
          DATABASE_URL=postgres://app:app@localhost:5432/app
          REDIS_URL=redis://localhost:6379
          JWT_ACCESS_SECRET=change-me-to-32-plus-random-characters
          JWT_ACCESS_TTL=15m
          CORS_ORIGINS=http://localhost:4200,http://localhost:5173
        `),
        code('typescript', `
          @Injectable()
          export class MailService {
            constructor(private readonly config: ConfigService) {}

            sendWelcome(to: string) {
              const from = this.config.get<string>('MAIL_FROM', 'no-reply@example.com');
              const apiKey = this.config.getOrThrow<string>('MAIL_API_KEY');
              // ...
            }
          }
        `, {
          notes: [
            [6, '`get` مع default value للحاجات الاختيارية.', '`get` with a default value for optional settings.'],
            [7, '`getOrThrow` بيرمي لو القيمة ناقصة — أحسن من `undefined` صامت.', '`getOrThrow` throws when the value is missing — better than a silent `undefined`.'],
          ],
        }),
        info(
          "الـ generic في `get<string>` مجرد type assertion — مش بيحوّل حاجة. `PORT` هيفضل string `\"3000\"` إلا لو الـ validation عملت له transform لـ number (Joi و zod بيعملوا كده). عشان كده الـ validation مش رفاهية.",
          "The generic in `get<string>` is just a type assertion — it converts nothing. `PORT` stays the string `\"3000\"` unless validation transforms it to a number (Joi and zod do). That is why validation is not optional.",
        ),
      ]),
      sec('validation', t('Validation: افشل بدري', 'Validation: fail fast'), [
        p(
          "الفكرة: تعرّف schema لكل الـ env vars، والـ ConfigModule يشغلها **وقت الـ bootstrap**. أي متغير ناقص أو غلط = الـ app مش بيقوم أصلاً، والـ deploy بيفشل والـ health check بيمنع الـ rollout، بدل ما الـ bug يطلع بعد ساعات. فيه طريقتين: `validationSchema` (Joi) أو `validate` (أي function، زي zod).",
          "The idea: define a schema for all env vars, and ConfigModule runs it **at bootstrap**. Any missing or invalid variable = the app does not start, the deploy fails and the health check blocks the rollout, instead of a bug surfacing hours later. Two options: `validationSchema` (Joi) or `validate` (any function, e.g. zod).",
        ),
        h('بـ Joi', 'With Joi'),
        code('typescript', `
          import * as Joi from 'joi';

          ConfigModule.forRoot({
            isGlobal: true,
            validationSchema: Joi.object({
              NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
              PORT: Joi.number().port().default(3000),
              DATABASE_URL: Joi.string().uri({ scheme: ['postgres', 'postgresql'] }).required(),
              JWT_ACCESS_SECRET: Joi.string().min(32).required(),
              JWT_ACCESS_TTL: Joi.string().default('15m'),
              CORS_ORIGINS: Joi.string().default(''),
            }),
            validationOptions: { allowUnknown: true, abortEarly: false },
          });
        `, {
          notes: [
            [7, '`Joi.number()` بيحوّل `"3000"` لـ `3000` — و `get(\'PORT\')` هترجع number.', '`Joi.number()` converts `"3000"` to `3000` — and `get(\'PORT\')` returns a number.'],
            [9, 'secret قصير = سهل يتعمله brute force. الـ validation بتفرض حد أدنى.', 'A short secret is easy to brute force. Validation enforces a minimum.'],
            [13, '`allowUnknown` لازم يبقى true عشان `process.env` فيه مئات المتغيرات زي `PATH`. `abortEarly: false` بيطلع كل الأخطاء مرة واحدة.', '`allowUnknown` must be true because `process.env` holds hundreds of vars like `PATH`. `abortEarly: false` reports every error at once.'],
          ],
          output: `
            Error: Config validation error: "DATABASE_URL" is required. "JWT_ACCESS_SECRET" length must be at least 32 characters long
          `,
        }),
        h('بـ zod (مع type تلقائي)', 'With zod (with an inferred type)'),
        code('typescript', `
          // config/env.ts
          import { z } from 'zod';

          export const EnvSchema = z.object({
            NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
            PORT: z.coerce.number().int().min(1).max(65535).default(3000),
            DATABASE_URL: z.string().url(),
            REDIS_URL: z.string().url(),
            JWT_ACCESS_SECRET: z.string().min(32),
            JWT_ACCESS_TTL: z.string().default('15m'),
            CORS_ORIGINS: z
              .string()
              .default('')
              .transform((s) => s.split(',').map((o) => o.trim()).filter(Boolean)),
          });

          export type Env = z.infer<typeof EnvSchema>;

          export function validateEnv(raw: Record<string, unknown>): Env {
            const result = EnvSchema.safeParse(raw);
            if (!result.success) {
              const lines = result.error.issues.map((i) => \` - \${i.path.join('.')}: \${i.message}\`);
              throw new Error(\`Invalid environment variables:\\n\${lines.join('\\n')}\`);
            }
            return result.data;
          }

          // app.module.ts
          ConfigModule.forRoot({ isGlobal: true, validate: validateEnv });
        `, {
          notes: [
            [6, '`z.coerce.number()` بيحوّل الـ string لـ number قبل الـ checks.', '`z.coerce.number()` converts the string to a number before the checks.'],
            ['11-14', 'transform بيحوّل `"a,b"` لـ `string[]` — الـ service هتستلم array جاهزة.', 'The transform turns `"a,b"` into a `string[]` — services receive a ready array.'],
            [17, '`Env` type بيتولد من الـ schema — مصدر حقيقة واحد للـ validation والـ types.', 'The `Env` type is derived from the schema — one source of truth for validation and types.'],
            [25, 'اللي بترجعه `validate` هو اللي `ConfigService` بيقرا منه (بالقيم المحوّلة).', 'Whatever `validate` returns is what `ConfigService` reads from (with transformed values).'],
          ],
        }),
        h('ConfigService بـ types', 'A typed ConfigService'),
        code('typescript', `
          @Injectable()
          export class CorsConfigurer {
            constructor(private readonly config: ConfigService<Env, true>) {}

            origins() {
              const origins = this.config.get('CORS_ORIGINS', { infer: true }); // string[]
              const port = this.config.get('PORT', { infer: true });            // number
              // this.config.get('PROT')  -> compile error: not a key of Env
              return { origins, port };
            }
          }
        `, {
          notes: [
            [3, 'الـ generic التاني `true` معناه "القيم متحقق منها" فالـ return type مش هيبقى `| undefined`.', 'The second generic `true` means "values are validated", so the return type has no `| undefined`.'],
            [6, '`infer: true` بيخلي الـ type يتحسب من `Env` بدل ما تكتبه بإيدك.', '`infer: true` makes the type come from `Env` instead of writing it by hand.'],
          ],
        }),
      ]),
      sec('namespaces', t('Namespaces بـ registerAs', 'Namespaces with registerAs'), [
        p(
          "لما الـ config يكبر، بدل مفاتيح flat زي `DB_POOL_MAX` و `JWT_ACCESS_TTL` متفرّقة، بتعمل config factory لكل domain بـ `registerAs`. كل namespace بيبقى provider ليه token (`.KEY`) وتحقنه بـ type كامل عن طريق `ConfigType`. ده كمان بيخلي كل feature module يعتمد بس على الـ config بتاعه (dependency أوضح وtesting أسهل).",
          "As config grows, instead of flat keys like `DB_POOL_MAX` and `JWT_ACCESS_TTL` scattered around, you build a config factory per domain with `registerAs`. Each namespace becomes a provider with a token (`.KEY`) that you inject fully typed via `ConfigType`. It also makes each feature module depend only on its own config (clearer dependencies, easier testing).",
        ),
        code('typescript', `
          // config/database.config.ts
          import { registerAs } from '@nestjs/config';

          export default registerAs('database', () => ({
            url: process.env.DATABASE_URL!,
            poolMax: Number(process.env.DB_POOL_MAX ?? 20),
            logQueries: process.env.NODE_ENV === 'development',
          }));

          // config/auth.config.ts
          export default registerAs('auth', () => ({
            accessSecret: process.env.JWT_ACCESS_SECRET!,
            accessTtl: process.env.JWT_ACCESS_TTL ?? '15m',
            refreshTtlDays: Number(process.env.JWT_REFRESH_TTL_DAYS ?? 30),
          }));

          // app.module.ts
          ConfigModule.forRoot({
            isGlobal: true,
            validate: validateEnv,
            load: [databaseConfig, authConfig],
          });
        `, {
          notes: [
            [4, 'الـ factory بتتنفذ بعد ما الـ `.env` يتحمل والـ validation تعدي، فـ `process.env` جاهز.', 'The factory runs after `.env` is loaded and validation passes, so `process.env` is ready.'],
            [22, '`load` بيسجل الـ namespaces. ممكن كمان `ConfigModule.forFeature(authConfig)` جوه الـ module اللي محتاجه بس.', '`load` registers the namespaces. You can also use `ConfigModule.forFeature(authConfig)` only in the module that needs it.'],
          ],
        }),
        code('typescript', `
          import { ConfigType } from '@nestjs/config';
          import authConfig from '../config/auth.config';

          @Injectable()
          export class TokenService {
            constructor(
              @Inject(authConfig.KEY) private readonly auth: ConfigType<typeof authConfig>,
              private readonly jwt: JwtService,
            ) {}

            signAccess(userId: string) {
              return this.jwt.signAsync({ sub: userId }, { secret: this.auth.accessSecret, expiresIn: this.auth.accessTtl });
            }
          }

          // still reachable through ConfigService with dot notation:
          // config.get<number>('database.poolMax')
        `, {
          notes: [
            [7, '`authConfig.KEY` هو الـ injection token، و `ConfigType<typeof authConfig>` هو return type الـ factory بالظبط.', '`authConfig.KEY` is the injection token, and `ConfigType<typeof authConfig>` is exactly the factory return type.'],
          ],
        }),
        tip(
          "في الـ unit tests بتعمل override للـ namespace بسهولة: `{ provide: authConfig.KEY, useValue: { accessSecret: 'x'.repeat(32), accessTtl: '1m', refreshTtlDays: 1 } }` من غير ما تلمس `process.env`.",
          "In unit tests you override a namespace easily: `{ provide: authConfig.KEY, useValue: { accessSecret: 'x'.repeat(32), accessTtl: '1m', refreshTtlDays: 1 } }` without touching `process.env`.",
        ),
      ]),
      sec('async', t('forRootAsync: الـ config للـ modules التانية', 'forRootAsync: config for other modules'), [
        p(
          "معظم الـ modules (TypeORM، JWT، BullMQ، Cache، Throttler) بتقبل `forRootAsync` / `registerAsync` بـ `useFactory` + `inject`. ده الـ pattern اللي شفناه في [[nestjs-dynamic-modules-circular-deps]]: الـ module بيستنى لحد ما الـ `ConfigService` يبقى جاهز، وبعدين يبني الـ options. لو حطيت القيم مباشرة في `forRoot({...process.env})` هتتقري **قبل** ما الـ `.env` يتحمل وتبقى `undefined`.",
          "Most modules (TypeORM, JWT, BullMQ, Cache, Throttler) accept `forRootAsync` / `registerAsync` with `useFactory` + `inject`. It is the pattern from [[nestjs-dynamic-modules-circular-deps]]: the module waits until `ConfigService` is ready, then builds its options. If you put values directly in `forRoot({...process.env})` they are read **before** `.env` loads and end up `undefined`.",
        ),
        code('typescript', `
          @Module({
            imports: [
              ConfigModule.forRoot({ isGlobal: true, validate: validateEnv, load: [databaseConfig, authConfig] }),

              TypeOrmModule.forRootAsync({
                inject: [databaseConfig.KEY],
                useFactory: (db: ConfigType<typeof databaseConfig>) => ({
                  type: 'postgres',
                  url: db.url,
                  autoLoadEntities: true,
                  logging: db.logQueries,
                  extra: { max: db.poolMax },
                }),
              }),

              JwtModule.registerAsync({
                inject: [authConfig.KEY],
                useFactory: (auth: ConfigType<typeof authConfig>) => ({
                  secret: auth.accessSecret,
                  signOptions: { expiresIn: auth.accessTtl },
                }),
              }),

              BullModule.forRootAsync({
                inject: [ConfigService],
                useFactory: (config: ConfigService<Env, true>) => ({
                  connection: { url: config.get('REDIS_URL', { infer: true }) },
                }),
              }),
            ],
          })
          export class AppModule {}
        `, {
          notes: [
            [6, 'بنحقن الـ namespace مباشرة — الـ factory بتستلم object typed.', 'We inject the namespace directly — the factory receives a typed object.'],
            [26, 'مفيش `imports: [ConfigModule]` لأنه `isGlobal`. من غيره كنت لازم تضيفه.', 'No `imports: [ConfigModule]` because it is `isGlobal`. Without it you would have to add it.'],
          ],
        }),
        code('typescript', `
          // main.ts — reading config before/while bootstrapping
          async function bootstrap() {
            const app = await NestFactory.create(AppModule, { bufferLogs: true });
            const config = app.get(ConfigService<Env, true>);
            app.enableCors({ origin: config.get('CORS_ORIGINS', { infer: true }), credentials: true });
            await app.listen(config.get('PORT', { infer: true }));
          }
        `),
      ]),
      sec('secrets', t('Secrets و البيئات: dev ضد prod', 'Secrets and environments: dev vs prod'), [
        table(
          [t('النقطة', 'Aspect'), 'Development', 'Production'],
          [t('مصدر القيم', 'Source of values'), t('`.env` / `.env.local` على جهازك', '`.env` / `.env.local` on your machine'), t('الـ platform: K8s Secrets، AWS Secrets Manager، Vault، GCP Secret Manager', 'The platform: K8s Secrets, AWS Secrets Manager, Vault, GCP Secret Manager')],
          [t('في git؟', 'In git?'), t('`.env.example` بس (من غير قيم حقيقية)', 'Only `.env.example` (no real values)'), t('أبداً', 'Never')],
          [t('الـ logging', 'Logging'), t('queries و debug', 'Queries and debug'), t('`info`+ بـ JSON، من غير secrets', '`info`+ as JSON, no secrets')],
          ['Swagger / CORS', t('مفتوح', 'Open'), t('Swagger مقفول أو محمي، CORS على origins محددة', 'Swagger off or protected, CORS limited to known origins')],
          ['DB', t('`synchronize` ممكن في prototype', '`synchronize` allowed in a prototype'), t('migrations بس، SSL، pool مضبوط', 'Migrations only, SSL, tuned pool')],
        ),
        p(
          "الـ secrets (DB password، JWT secret، API keys) ليها قواعد زيادة: متتكتبش في الـ Docker image، متتطبعش في الـ logs، وتتغير (rotate) دورياً. Docker و Kubernetes بيقدروا يحطوا الـ secret كـ ملف (`/run/secrets/db_password`) بدل env var — ده أأمن لأن الـ env vars ممكن تظهر في `docker inspect` أو crash dumps. pattern شائع: `DB_PASSWORD_FILE` يشاور على الملف.",
          "Secrets (DB password, JWT secret, API keys) have extra rules: never baked into the Docker image, never printed in logs, and rotated periodically. Docker and Kubernetes can mount a secret as a file (`/run/secrets/db_password`) instead of an env var — safer because env vars can leak via `docker inspect` or crash dumps. A common pattern: `DB_PASSWORD_FILE` points to the file.",
        ),
        code('typescript', `
          // config/secret.ts — support both VAR and VAR_FILE
          import { readFileSync } from 'node:fs';

          export function secret(name: string): string | undefined {
            const file = process.env[\`\${name}_FILE\`];
            if (file) return readFileSync(file, 'utf8').trim();
            return process.env[name];
          }

          // config/database.config.ts
          export default registerAs('database', () => ({
            host: process.env.DB_HOST!,
            password: secret('DB_PASSWORD'),
            ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : false,
          }));
        `, {
          notes: [
            [5, 'لو `DB_PASSWORD_FILE` موجود نقرا من الملف، وإلا نرجع لـ `DB_PASSWORD` العادي.', 'If `DB_PASSWORD_FILE` exists we read the file, otherwise fall back to plain `DB_PASSWORD`.'],
          ],
        }),
        code('typescript', `
          // Async loading from a secret manager at startup (one-time, cached)
          ConfigModule.forRoot({
            isGlobal: true,
            load: [
              async () => {
                if (process.env.NODE_ENV !== 'production') return {};
                const client = new SecretsManagerClient({});
                const res = await client.send(new GetSecretValueCommand({ SecretId: 'prod/api' }));
                return JSON.parse(res.SecretString ?? '{}'); // { STRIPE_KEY: '...', ... }
              },
            ],
          });
        `, {
          notes: [
            [5, '`load` بيقبل async factories — Nest بيستنى قبل ما يكمل الـ bootstrap.', '`load` accepts async factories — Nest awaits them before finishing bootstrap.'],
          ],
        }),
        warn(
          "عمرك ما تعمل `console.log(config)` أو ترجع الـ config في endpoint زي `/debug`. ولو بتعمل log للـ startup config، اعمل mask لأي key فيه `SECRET` أو `PASSWORD` أو `KEY`.",
          "Never `console.log(config)` or expose config in an endpoint like `/debug`. If you log startup config, mask any key containing `SECRET`, `PASSWORD` or `KEY`.",
        ),
        ul(
          ['`.env` في `.gitignore`، و `.env.example` في git بكل المفاتيح وقيم وهمية.', '`.env` in `.gitignore`, and `.env.example` in git with every key and dummy values.'],
          ['`.env` في `.dockerignore` كمان — عشان `COPY . .` ميحطوش جوه الـ image.', '`.env` in `.dockerignore` too — so `COPY . .` does not bake it into the image.'],
          ['secret scanning في الـ CI (gitleaks أو GitHub secret scanning) عشان تمسك أي secret اتعمله commit بالغلط.', 'Secret scanning in CI (gitleaks or GitHub secret scanning) to catch accidentally committed secrets.'],
          ['لو secret اتسرّب: rotate فوراً — مسحه من git history مش كفاية.', 'If a secret leaks: rotate immediately — deleting it from git history is not enough.'],
        ),
        version(
          "`@nestjs/config` 4 (مع Nest 11) بيدعم `envFilePath` كـ array و `expandVariables`. الـ API الأساسي (`forRoot`، `registerAs`، `ConfigType`، `getOrThrow`) ثابت من الإصدارات اللي قبلها.",
          "`@nestjs/config` 4 (with Nest 11) supports `envFilePath` as an array and `expandVariables`. The core API (`forRoot`, `registerAs`, `ConfigType`, `getOrThrow`) is stable from earlier versions.",
        ),
        best(
          "خلي الـ config layer هي المكان **الوحيد** اللي بيقرا `process.env`. باقي الكود بيحقن `ConfigService` أو namespace. كده تقدر تعمل grep وتعرف كل متغير الـ app محتاجه، وتعمل testing من غير ما تعدّل global state.",
          "Make the config layer the **only** place that reads `process.env`. Everything else injects `ConfigService` or a namespace. You can then grep every variable the app needs and test without mutating global state.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنعمل validation للـ env vars وقت الـ bootstrap؟', 'Why validate env vars at bootstrap?'),
        options: [t('عشان الأداء', 'For performance'), t('عشان الـ app يفشل فوراً لو فيه متغير ناقص أو غلط بدل bug في production بعدين', 'So the app fails immediately on a missing/invalid variable instead of a later production bug'), t('Nest بيطلبها إجباري', 'Nest requires it'), t('عشان تشفّر القيم', 'To encrypt values')],
        answer: 1,
        explanation: t('Fail fast: الـ deploy بيفشل والـ rollout بيقف قبل ما users يتأثروا.', 'Fail fast: the deploy fails and the rollout stops before users are affected.'),
        difficulty: 'beginner',
      },
      {
        q: t('كتبت `JwtModule.register({ secret: process.env.JWT_SECRET })` والـ secret طلع `undefined` رغم إنه في `.env`. ليه؟', 'You wrote `JwtModule.register({ secret: process.env.JWT_SECRET })` and the secret is `undefined` though it is in `.env`. Why?'),
        options: [t('الـ `.env` غلط', 'The `.env` is wrong'), t('الـ object اتقيّم وقت الـ import قبل ما ConfigModule يحمّل الـ `.env` — استخدم `registerAsync`', 'The object was evaluated at import time before ConfigModule loaded `.env` — use `registerAsync`'), t('JWT مش بيقبل env', 'JWT does not accept env'), t('لازم `isGlobal: false`', 'You need `isGlobal: false`')],
        answer: 1,
        explanation: t('`registerAsync` + `inject: [ConfigService]` بيأخر بناء الـ options لحد ما الـ config يبقى جاهز.', '`registerAsync` + `inject: [ConfigService]` defers building options until config is ready.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي تحقن namespace اتعمل بـ `registerAs(\'auth\', ...)` بـ type كامل؟', 'How do you inject a namespace created with `registerAs(\'auth\', ...)` with full typing?'),
        options: ["`@Inject('auth') auth: any`", '`@Inject(authConfig.KEY) auth: ConfigType<typeof authConfig>`', '`@InjectConfig() auth`', '`constructor(auth: authConfig)`'],
        answer: 1,
        explanation: t('`.KEY` هو الـ token، و `ConfigType` بيستخرج الـ return type من الـ factory.', '`.KEY` is the token, and `ConfigType` extracts the factory return type.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي واحدة **غلط** في التعامل مع secrets؟', 'Which is **wrong** when handling secrets?'),
        options: [t('`.env.example` في git', '`.env.example` in git'), t('secret manager في production', 'A secret manager in production'), t('`COPY .env .` في الـ Dockerfile', '`COPY .env .` in the Dockerfile'), t('secret scanning في الـ CI', 'Secret scanning in CI')],
        answer: 2,
        explanation: t('أي حد عنده الـ image يقدر يقرا الـ secrets من الـ layers.', 'Anyone with the image can read the secrets from its layers.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Config layer كامل بـ zod و namespaces', 'A complete config layer with zod and namespaces'),
        difficulty: 'intermediate',
        requirements: [
          t('`EnvSchema` بـ zod فيه `NODE_ENV`، `PORT`، `DATABASE_URL`، `REDIS_URL`، `JWT_ACCESS_SECRET` (32+)', 'A zod `EnvSchema` with `NODE_ENV`, `PORT`, `DATABASE_URL`, `REDIS_URL`, `JWT_ACCESS_SECRET` (32+)'),
          t('في production لازم `DATABASE_URL` فيه `sslmode=require`', 'In production `DATABASE_URL` must contain `sslmode=require`'),
          t('namespace اسمه `app` فيه `port` و `isProd` تحقنه في `main.ts`', 'An `app` namespace with `port` and `isProd`, used in `main.ts`'),
        ],
        hints: [t('استخدم `superRefine` عشان تعمل check بيعتمد على أكتر من field.', 'Use `superRefine` for a check that depends on more than one field.')],
        expected: t('`NODE_ENV=production` من غير `sslmode=require` = الـ app مش بيقوم ورسالة واضحة.', '`NODE_ENV=production` without `sslmode=require` = the app does not start, with a clear message.'),
        solution: {
          lang: 'typescript',
          code: `export const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().default(3000),
    DATABASE_URL: z.string().url(),
    REDIS_URL: z.string().url(),
    JWT_ACCESS_SECRET: z.string().min(32),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && !env.DATABASE_URL.includes('sslmode=require')) {
      ctx.addIssue({ code: 'custom', path: ['DATABASE_URL'], message: 'sslmode=require is mandatory in production' });
    }
  });
export type Env = z.infer<typeof EnvSchema>;

export const appConfig = registerAs('app', () => ({
  port: Number(process.env.PORT ?? 3000),
  isProd: process.env.NODE_ENV === 'production',
}));

// app.module.ts
ConfigModule.forRoot({ isGlobal: true, validate: validateEnv, load: [appConfig] });

// main.ts
const app = await NestFactory.create(AppModule);
const cfg = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);
if (cfg.isProd) app.enableShutdownHooks();
await app.listen(cfg.port);`,
        },
        explanation: t('الـ cross-field rule جوه الـ schema نفسها، فمفيش طريقة الـ app يقوم في production بـ DB connection مش مشفّرة.', 'The cross-field rule lives in the schema itself, so the app cannot start in production with an unencrypted DB connection.'),
      },
    ],
    interview: [
      {
        q: t('إزاي بتدير الـ configuration في NestJS app كبير؟', 'How do you manage configuration in a large NestJS app?'),
        a: t('`ConfigModule.forRoot` global مع schema validation (Joi/zod) عشان fail fast، namespaces بـ `registerAs` لكل domain وتحقنها بـ `ConfigType`، كل الـ modules الخارجية بـ `forRootAsync`، `process.env` بيتقري بس في الـ config layer، والـ secrets من secret manager في production.', 'A global `ConfigModule.forRoot` with schema validation (Joi/zod) to fail fast, `registerAs` namespaces per domain injected via `ConfigType`, all external modules via `forRootAsync`, `process.env` read only in the config layer, and secrets from a secret manager in production.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إيه الفرق بين `get` و `getOrThrow` في ConfigService، وإمتى تستخدم `infer: true`؟', 'What is the difference between `get` and `getOrThrow` in ConfigService, and when do you use `infer: true`?'),
        a: t('`get` بيرجع `undefined` (أو default) لو ناقص، `getOrThrow` بيرمي. `infer: true` مع `ConfigService<Env, true>` بيخلي الـ return type يتحسب من الـ Env type ويمنع الـ typos في المفاتيح.', '`get` returns `undefined` (or a default) when missing, `getOrThrow` throws. `infer: true` with `ConfigService<Env, true>` derives the return type from the Env type and catches key typos.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('developer عمل commit لـ `.env` فيه production DB password على GitHub. تعمل إيه؟', 'A developer committed a `.env` with the production DB password to GitHub. What do you do?'),
        a: t('اعتبره اتسرّب: rotate الـ password فوراً وراجع الـ access logs، بعدين امسحه من الـ history (git filter-repo) وضيف `.env` للـ `.gitignore`، وفعّل secret scanning و pre-commit hook. مسح الـ commit لوحده مش كفاية لأن الـ forks والـ caches فيها نسخة.', 'Treat it as leaked: rotate the password immediately and review access logs, then purge it from history (git filter-repo), add `.env` to `.gitignore`, and enable secret scanning plus a pre-commit hook. Deleting the commit alone is not enough because forks and caches keep a copy.'),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-typeorm', 'nestjs-prisma', 'nestjs-auth-jwt-refresh', 'nestjs-deploy-production', 'security'],
    realWorld: [
      t('Kubernetes بيحقن الـ config من ConfigMaps والـ secrets من Secrets أو External Secrets Operator — والـ app بيقراهم كـ env vars أو ملفات.', 'Kubernetes injects config from ConfigMaps and secrets from Secrets or the External Secrets Operator — the app reads them as env vars or files.'),
      t('فرق كتير بتشغّل الـ app في الـ CI بـ env ناقص عمداً عشان تتأكد إن الـ validation بتمسكه.', 'Many teams boot the app in CI with a deliberately incomplete env to prove validation catches it.'),
    ],
  },
];

export default lessons;
