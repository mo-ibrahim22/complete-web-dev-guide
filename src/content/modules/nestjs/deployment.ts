import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Deployment والـ Production', 'Deployment & Production');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. Build, Docker, Compose, Nginx, PM2
  {
    id: 'nestjs-deploy-docker',
    title: t('الـ Build و Docker (multi-stage) و Compose و Nginx و PM2', 'Build, Docker (Multi-stage), Compose, Nginx and PM2'),
    summary: t(
      'من `nest build` لـ image صغيرة وآمنة: Dockerfile multi-stage، `.dockerignore`، non-root user، Docker Compose للـ dev والـ prod، migrations كـ step منفصل، Nginx كـ reverse proxy، و PM2 لما مفيش containers.',
      'From `nest build` to a small, secure image: a multi-stage Dockerfile, `.dockerignore`, a non-root user, Docker Compose for dev and prod, migrations as a separate step, Nginx as a reverse proxy, and PM2 when there are no containers.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: G,
    prerequisites: ['nestjs-setup-cli', 'nestjs-config-module'],
    objectives: [
      t('تفهم `nest build` بيطلع إيه وإيه اللي محتاجه في production بس', 'Understand what `nest build` produces and what production actually needs'),
      t('تكتب Dockerfile multi-stage صغير و cache-friendly وآمن', 'Write a small, cache-friendly and secure multi-stage Dockerfile'),
      t('تشغّل الـ stack كله بـ Compose وتحط Nginx قدامه', 'Run the whole stack with Compose and put Nginx in front'),
      t('تعرف إمتى PM2 مفيد وإمتى لأ', 'Know when PM2 helps and when it does not'),
    ],
    sections: [
      sec('build', t('الـ Build: إيه اللي بيتشحن', 'The build: what actually ships'), [
        p(
          "`nest build` بيعمل compile للـ TypeScript لـ JavaScript في `dist/` (بـ `tsc` أو SWC لو فعّلته في `nest-cli.json`). الـ production محتاج 3 حاجات بس: `dist/`، الـ `node_modules` بتاعة الـ production (من غير devDependencies)، و `package.json`. أي حاجة تانية (src، tests، `.git`) مالهاش لازمة في الـ image.",
          "`nest build` compiles TypeScript to JavaScript in `dist/` (with `tsc`, or SWC if enabled in `nest-cli.json`). Production needs only three things: `dist/`, production `node_modules` (without devDependencies) and `package.json`. Anything else (src, tests, `.git`) has no place in the image.",
        ),
        code('json', `
          {
            "scripts": {
              "build": "nest build",
              "start:prod": "node dist/main.js",
              "migration:run": "typeorm migration:run -d dist/database/data-source.js"
            }
          }
        `, {
          notes: [
            [4, 'في production شغّل `node` مباشرة، مش `npm run` — npm مش بيمرر SIGTERM صح للـ child process.', 'In production run `node` directly, not `npm run` — npm does not forward SIGTERM correctly to the child process.'],
            [5, 'الـ migrations بتشتغل من الـ JS المتجمّع، مش `ts-node`، عشان الـ image مافيهاش TypeScript.', 'Migrations run from compiled JS, not `ts-node`, because the image has no TypeScript.'],
          ],
        }),
      ]),
      sec('dockerfile', t('Dockerfile multi-stage', 'A multi-stage Dockerfile'), [
        code('dockerfile', `
          # syntax=docker/dockerfile:1.7
          FROM node:22-alpine AS deps
          WORKDIR /app
          COPY package.json package-lock.json ./
          RUN --mount=type=cache,target=/root/.npm npm ci

          FROM deps AS build
          COPY tsconfig*.json nest-cli.json ./
          COPY src ./src
          RUN npm run build && npm prune --omit=dev

          FROM node:22-alpine AS runtime
          ENV NODE_ENV=production
          WORKDIR /app
          RUN apk add --no-cache tini
          COPY --from=build --chown=node:node /app/node_modules ./node_modules
          COPY --from=build --chown=node:node /app/dist ./dist
          COPY --chown=node:node package.json ./
          USER node
          EXPOSE 3000
          HEALTHCHECK --interval=15s --timeout=3s CMD wget -qO- http://127.0.0.1:3000/health/live || exit 1
          ENTRYPOINT ["/sbin/tini", "--"]
          CMD ["node", "dist/main.js"]
        `, {
          notes: [
            [4, 'بنعمل copy للـ lockfile الأول بس: طول ما الـ dependencies ماتغيرتش، الـ layer ده بيتاخد من الـ cache.', 'Copy only the lockfile first: as long as dependencies are unchanged, this layer comes from cache.'],
            [5, 'الـ cache mount بيخلي `npm ci` أسرع في الـ builds الجاية من غير ما يكبّر الـ image.', 'The cache mount speeds up later `npm ci` runs without growing the image.'],
            [10, '`npm prune --omit=dev` بيشيل الـ devDependencies (TypeScript، Jest، CLI) بعد الـ build.', '`npm prune --omit=dev` removes devDependencies (TypeScript, Jest, CLI) after building.'],
            [12, 'الـ runtime stage بيبدأ من الصفر: مفيش source ولا compilers — image أصغر و attack surface أقل.', 'The runtime stage starts fresh: no source or compilers — a smaller image and smaller attack surface.'],
            [15, '`tini` كـ PID 1 بيمرر الـ signals صح ويعمل reap للـ zombie processes.', '`tini` as PID 1 forwards signals properly and reaps zombie processes.'],
            [19, 'المستخدم `node` (موجود في الـ image الرسمية) — ماتشغّلش كـ root أبداً.', 'The `node` user (present in the official image) — never run as root.'],
          ],
          output: `
            $ docker build -t shop-api:1.4.0 .
            $ docker images shop-api
            REPOSITORY  TAG    SIZE
            shop-api    1.4.0  182MB      (vs ~1.1GB for a naive single-stage build)
          `,
        }),
        code('text', `
          # .dockerignore
          node_modules
          dist
          .git
          coverage
          test
          *.md
          .env*
        `, {
          notes: [
            [8, '`.env` مايدخلش الـ image أبداً: الـ secrets بتتحقن وقت التشغيل.', '`.env` never enters the image: secrets are injected at runtime.'],
          ],
        }),
        table(
          [t('Base image', 'Base image'), t('الحجم', 'Size'), t('ملاحظات', 'Notes')],
          ['node:22', '~1GB', t('فيه build tools — للـ build stage بس لو محتاج native modules', 'Has build tools — only for a build stage needing native modules')],
          ['node:22-slim', '~200MB', t('Debian، glibc — أأمن مع native modules زي sharp و bcrypt', 'Debian, glibc — safer with native modules like sharp and bcrypt')],
          ['node:22-alpine', '~140MB', t('musl libc — صغير، بس بعض الـ native modules بتحتاج اهتمام', 'musl libc — small, but some native modules need care')],
          ['distroless/nodejs22', '~130MB', t('مفيش shell — أأمن، بس الـ debugging أصعب', 'No shell — more secure, harder to debug')],
        ),
      ]),
      sec('compose', t('Docker Compose', 'Docker Compose'), [
        code('yaml', `
          # compose.yaml
          services:
            api:
              build: .
              image: shop-api:local
              env_file: .env
              environment:
                DATABASE_URL: postgres://app:app@db:5432/shop
                REDIS_URL: redis://redis:6379
              depends_on:
                db: { condition: service_healthy }
                redis: { condition: service_started }
                migrate: { condition: service_completed_successfully }
              ports: ["3000:3000"]
              restart: unless-stopped

            worker:
              image: shop-api:local
              command: ["node", "dist/worker.js"]
              env_file: .env
              depends_on: [api]

            migrate:
              image: shop-api:local
              command: ["npm", "run", "migration:run"]
              env_file: .env
              depends_on:
                db: { condition: service_healthy }

            db:
              image: postgres:17-alpine
              environment: { POSTGRES_USER: app, POSTGRES_PASSWORD: app, POSTGRES_DB: shop }
              volumes: [pgdata:/var/lib/postgresql/data]
              healthcheck:
                test: ["CMD-SHELL", "pg_isready -U app -d shop"]
                interval: 5s
                retries: 10

            redis:
              image: redis:7-alpine

          volumes:
            pgdata:
        `, {
          notes: [
            [8, 'جوه الـ Compose network الـ host هو اسم الـ service (`db`)، مش `localhost`.', 'Inside the Compose network the host is the service name (`db`), not `localhost`.'],
            [13, 'الـ API مش بيقوم غير لما الـ migration container يخلص بنجاح.', 'The API only starts after the migration container finishes successfully.'],
            [18, 'نفس الـ image بـ command مختلف للـ BullMQ worker — build واحد، roles متعددة.', 'Same image with a different command for the BullMQ worker — one build, multiple roles.'],
          ],
        }),
        tip(
          "للـ development اعمل `compose.override.yaml` فيه `command: npm run start:dev` و volume للـ `src` — Compose بيدمجه تلقائياً، والـ production يستخدم الملف الأساسي بس.",
          "For development, add a `compose.override.yaml` with `command: npm run start:dev` and a `src` volume — Compose merges it automatically, while production uses only the base file.",
        ),
        warn(
          "ماتشغّلش الـ migrations في `main.ts` وقت الـ boot لما عندك أكتر من instance: كلهم هيحاولوا يعملوها مع بعض. خليها step منفصل في الـ deploy (job أو init container).",
          "Do not run migrations in `main.ts` at boot when you have several instances: they will all try at once. Make it a separate deploy step (a job or init container).",
        ),
      ]),
      sec('nginx', t('Nginx كـ reverse proxy', 'Nginx as a reverse proxy'), [
        diagram(`
          flowchart LR
            U["Clients"] -->|"HTTPS 443"| N["Nginx: TLS, gzip, limits, static"]
            N -->|"HTTP"| A1["api:3000 #1"]
            N -->|"HTTP"| A2["api:3000 #2"]
            N -->|"Upgrade: websocket"| A1
        `),
        code('nginx', `
          upstream api {
            least_conn;
            server api1:3000 max_fails=3 fail_timeout=10s;
            server api2:3000 max_fails=3 fail_timeout=10s;
            keepalive 64;
          }

          server {
            listen 443 ssl;
            http2 on;
            server_name api.example.com;
            ssl_certificate     /etc/letsencrypt/live/api.example.com/fullchain.pem;
            ssl_certificate_key /etc/letsencrypt/live/api.example.com/privkey.pem;

            client_max_body_size 10m;

            location / {
              proxy_pass http://api;
              proxy_http_version 1.1;
              proxy_set_header Connection "";
              proxy_set_header Host $host;
              proxy_set_header X-Real-IP $remote_addr;
              proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
              proxy_set_header X-Forwarded-Proto $scheme;
              proxy_read_timeout 60s;
            }

            location /socket.io/ {
              proxy_pass http://api;
              proxy_http_version 1.1;
              proxy_set_header Upgrade $http_upgrade;
              proxy_set_header Connection "upgrade";
              proxy_read_timeout 3600s;
            }
          }
        `, {
          notes: [
            [2, '`least_conn` أحسن من round-robin لما الـ requests مدتها مختلفة.', '`least_conn` beats round-robin when request durations vary.'],
            [5, '`keepalive` للـ upstream بيوفّر TCP handshake لكل request (ومعاه `Connection ""`).', 'Upstream `keepalive` saves a TCP handshake per request (paired with `Connection ""`).'],
            [15, 'حد حجم الـ body على مستوى Nginx قبل ما يوصل لـ Node.', 'Body size limit at the Nginx level before reaching Node.'],
            [32, 'WebSockets محتاجين `Upgrade` headers و timeout طويل.', 'WebSockets need `Upgrade` headers and a long timeout.'],
          ],
        }),
        code('typescript', `
          // main.ts — trust the proxy so req.ip / secure cookies work
          const app = await NestFactory.create<NestExpressApplication>(AppModule);
          app.set('trust proxy', 1);
        `, {
          notes: [
            [3, 'من غيرها `req.ip` هيبقى IP الـ Nginx، والـ rate limiter هيحسب كل الـ users كواحد.', 'Without it `req.ip` is the Nginx IP, and the rate limiter counts all users as one.'],
          ],
        }),
      ]),
      sec('pm2', t('PM2: إمتى ولّا لأ', 'PM2: when, and when not'), [
        p(
          "PM2 process manager بيعمل restart لو الـ app وقع، وبيشغّل أكتر من instance بـ cluster mode على كل الـ cores. ده مفيد على VPS من غير Docker. لكن جوه container أو Kubernetes، الـ orchestrator هو اللي بيعمل restart و scaling — PM2 بيبقى طبقة زيادة بتخبي الـ crashes عن الـ health checks.",
          "PM2 is a process manager that restarts the app on crash and runs multiple instances in cluster mode across cores. That helps on a VPS without Docker. Inside a container or Kubernetes, the orchestrator handles restarts and scaling — PM2 becomes an extra layer that hides crashes from health checks.",
        ),
        code('javascript', `
          // ecosystem.config.js
          module.exports = {
            apps: [
              { name: 'api', script: 'dist/main.js', instances: 'max', exec_mode: 'cluster',
                env: { NODE_ENV: 'production' }, max_memory_restart: '512M', kill_timeout: 10000 },
              { name: 'worker', script: 'dist/worker.js', instances: 2 },
            ],
          };
        `, {
          notes: [
            [4, '`instances: \'max\'` = process لكل CPU core.', '`instances: \'max\'` = one process per CPU core.'],
            [5, '`kill_timeout` لازم أكبر من وقت الـ graceful shutdown بتاعك.', '`kill_timeout` must exceed your graceful shutdown time.'],
          ],
        }),
        table(
          [t('البيئة', 'Environment'), t('مين بيعمل restart و scaling', 'Who restarts and scales'), 'PM2?'],
          [t('VPS من غير Docker', 'VPS without Docker'), 'PM2 / systemd', t('أيوه', 'Yes')],
          [t('Docker Compose على server واحد', 'Docker Compose on one server'), t('`restart:` + replicas', '`restart:` + replicas'), t('غالباً لأ', 'Usually not')],
          ['Kubernetes / ECS / Cloud Run', t('الـ orchestrator', 'The orchestrator'), t('لأ', 'No')],
        ),
        mistake(
          "PM2 cluster mode مع WebSockets أو in-memory state من غير sticky sessions و Redis adapter — الـ client بيتنقل بين processes مختلفة ويفقد الـ session.",
          "PM2 cluster mode with WebSockets or in-memory state without sticky sessions and the Redis adapter — clients hop between processes and lose their session.",
        ),
        best(
          "قاعدة: process واحد لكل container، والـ scaling بزيادة الـ containers. أبسط في الـ logs والـ metrics والـ health checks.",
          "Rule: one process per container, scale by adding containers. Simpler logs, metrics and health checks.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنعمل copy للـ `package-lock.json` قبل الـ `src`؟', 'Why copy `package-lock.json` before `src`?'),
        options: [t('ترتيب أبجدي', 'Alphabetical order'), t('عشان الـ npm install layer يتاخد من الـ cache لما الـ code بس يتغير', 'So the npm install layer is cached when only code changes'), t('npm بيطلب كده', 'npm requires it'), t('للأمان', 'Security')],
        answer: 1,
        explanation: t('Docker بيعيد بناء أي layer بعد أول layer اتغير.', 'Docker rebuilds every layer after the first changed one.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `CMD ["node", "dist/main.js"]` مش `npm run start:prod`؟', 'Why `CMD ["node", "dist/main.js"]` rather than `npm run start:prod`?'),
        options: [t('أسرع boot', 'Faster boot'), t('npm مش بيمرر SIGTERM صح فالـ graceful shutdown مش بيشتغل', 'npm does not forward SIGTERM properly, so graceful shutdown fails'), t('npm مش موجود', 'npm is missing'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('من غير الـ signal الـ container بيتقتل بـ SIGKILL بعد الـ timeout.', 'Without the signal the container is SIGKILLed after the timeout.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`app.set(\'trust proxy\', 1)` بيأثر على إيه؟', 'What does `app.set(\'trust proxy\', 1)` affect?'),
        options: [t('الـ CORS', 'CORS'), t('`req.ip` و `req.protocol` و secure cookies ورا الـ proxy', '`req.ip`, `req.protocol` and secure cookies behind the proxy'), t('الـ gzip', 'gzip'), t('الـ DB', 'The DB')],
        answer: 1,
        explanation: t('Express بيقرا `X-Forwarded-*` من أول proxy موثوق.', 'Express reads `X-Forwarded-*` from the first trusted proxy.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Dockerfile لـ app فيه sharp', 'A Dockerfile for an app using sharp'),
        difficulty: 'intermediate',
        requirements: [
          t('عدّل الـ Dockerfile عشان يستخدم `node:22-slim` (sharp محتاج glibc prebuilt binaries)', 'Adapt the Dockerfile to `node:22-slim` (sharp needs glibc prebuilt binaries)'),
          t('حافظ على multi-stage و non-root و tini', 'Keep multi-stage, non-root and tini'),
        ],
        solution: {
          lang: 'dockerfile',
          code: `FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends tini && rm -rf /var/lib/apt/lists/*
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "dist/main.js"]`,
        },
        explanation: t('الـ deps والـ runtime لازم نفس الـ libc عشان الـ native binaries اللي اتنزلت تشتغل.', 'deps and runtime must share the same libc so the downloaded native binaries work.'),
      },
    ],
    interview: [
      {
        q: t('إيه ميزة الـ multi-stage Docker build لـ Nest app؟', 'What is the benefit of a multi-stage Docker build for a Nest app?'),
        a: t('الـ build stage فيه TypeScript و devDependencies و الـ source؛ الـ runtime stage فيه `dist` و production `node_modules` بس. النتيجة image أصغر بكتير (أسرع في الـ pull والـ scaling)، attack surface أقل، ومفيش source code أو secrets من الـ build. ومع ترتيب الـ layers صح الـ builds بتبقى أسرع بالـ cache.', 'The build stage holds TypeScript, devDependencies and source; the runtime stage holds only `dist` and production `node_modules`. The result is a much smaller image (faster pulls and scaling), a smaller attack surface, and no source or build secrets. With well-ordered layers, builds are faster through caching.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('فين تشغّل الـ DB migrations في deploy فيه أكتر من instance؟', 'Where do you run DB migrations in a multi-instance deploy?'),
        a: t('Step منفصل قبل الـ rollout: Kubernetes Job أو init container أو CI step، بنفس الـ image. مش في الـ boot لكل instance (race). والـ migrations لازم تبقى backward-compatible (expand/contract) عشان النسخة القديمة لسه شغالة أثناء الـ rolling update.', 'A separate step before rollout: a Kubernetes Job, an init container or a CI step, using the same image. Not at boot in each instance (race). Migrations must be backward-compatible (expand/contract) because the old version is still running during a rolling update.'),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('محتاج PM2 جوه Docker؟', 'Do you need PM2 inside Docker?'),
        a: t('غالباً لأ. الـ orchestrator بيعمل restart و scaling و health checks؛ PM2 جوه الـ container بيخبي الـ crashes ويعقّد الـ signals والـ logs. استثناء: لو مضطر تستخدم كل الـ cores في container واحد على VPS — وحتى ساعتها `node:cluster` أو replicas أوضح.', 'Usually not. The orchestrator handles restarts, scaling and health checks; PM2 inside the container hides crashes and complicates signals and logs. The exception: when forced to use all cores in one container on a VPS — even then `node:cluster` or replicas are clearer.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-deploy-production', 'nestjs-deploy-observability', 'nestjs-config-module', 'infra'],
    realWorld: [
      t('أغلب الشركات بتشحن Nest كـ Docker image على ECS أو Kubernetes أو Cloud Run، و Nginx/ALB قدامه.', 'Most companies ship Nest as a Docker image on ECS, Kubernetes or Cloud Run, with Nginx/ALB in front.'),
      t('على VPS رخيص (Hetzner/DigitalOcean) Compose + Nginx + Certbot setup شائع جداً للـ startups.', 'On a cheap VPS (Hetzner/DigitalOcean), Compose + Nginx + Certbot is a very common startup setup.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 2. Production readiness
  {
    id: 'nestjs-deploy-production',
    title: t('Production: Graceful Shutdown و Health Checks و Scaling و Load Balancing و CI/CD و Cloud', 'Production: Graceful Shutdown, Health Checks, Scaling, Load Balancing, CI/CD and Cloud'),
    summary: t(
      'الـ image جاهزة — دلوقتي إزاي تشغلها صح: `main.ts` بإعدادات production، graceful shutdown بـ `enableShutdownHooks`، liveness و readiness probes، zero-downtime reloads في Nginx و PM2، horizontal scaling من غير state، CI/CD pipeline بـ migrations، واختيار الـ cloud platform.',
      'The image is ready — now how to run it properly: a production `main.ts`, graceful shutdown with `enableShutdownHooks`, liveness and readiness probes, zero-downtime reloads in Nginx and PM2, stateless horizontal scaling, a CI/CD pipeline with migrations, and choosing a cloud platform.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: G,
    prerequisites: ['nestjs-deploy-docker', 'nestjs-config-module', 'nestjs-advanced-health-cache-schedule'],
    objectives: [
      t('تكتب `main.ts` production-ready (security، proxy، limits، shutdown)', 'Write a production-ready `main.ts` (security, proxy, limits, shutdown)'),
      t('تفهم ترتيب الـ shutdown hooks وتعمل drain للـ requests من غير ما تقطعها', 'Understand shutdown hook order and drain requests without cutting them'),
      t('تفرق بين liveness و readiness و startup probes وتربطهم بـ Terminus', 'Distinguish liveness, readiness and startup probes and wire them to Terminus'),
      t('تخلي الـ app stateless عشان يعمل scale أفقي ورا load balancer', 'Make the app stateless so it scales horizontally behind a load balancer'),
      t('تبني CI/CD pipeline فيه tests و image و migrations و rollout آمن', 'Build a CI/CD pipeline with tests, image, migrations and a safe rollout'),
    ],
    sections: [
      sec('main', t('main.ts بإعدادات production', 'A production main.ts'), [
        p(
          "بص، الـ `main.ts` بتاع الـ tutorial (`create` + `listen(3000)`) بيشتغل، بس في production محتاج شوية حاجات: security headers، الثقة في الـ proxy، حدود للـ body، logger مناسب، و shutdown hooks. كل ده بيتقري من الـ config اللي عملناه في [[nestjs-config-module]].",
          "The tutorial `main.ts` (`create` + `listen(3000)`) works, but production needs more: security headers, proxy trust, body limits, a suitable logger, and shutdown hooks. All of it is read from the config built in [[nestjs-config-module]].",
        ),
        code('typescript', `
          // main.ts
          import helmet from 'helmet';
          import { Logger } from 'nestjs-pino';

          async function bootstrap() {
            const app = await NestFactory.create<NestExpressApplication>(AppModule, {
              bufferLogs: true,
              forceCloseConnections: true,
            });
            const config = app.get(ConfigService<Env, true>);

            app.useLogger(app.get(Logger));
            app.set('trust proxy', 1);
            app.use(helmet());
            app.useBodyParser('json', { limit: '1mb' });
            app.enableCors({ origin: config.get('CORS_ORIGINS', { infer: true }), credentials: true });
            app.setGlobalPrefix('api', { exclude: ['health/live', 'health/ready'] });
            app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
            app.enableShutdownHooks();

            await app.listen(config.get('PORT', { infer: true }), '0.0.0.0');
          }
          bootstrap();
        `, {
          notes: [
            [7, '`bufferLogs` بيحتفظ بالـ logs الأولى لحد ما الـ pino logger يتركب، فمفيش logs بتضيع أو بتطلع بشكل مختلف.', '`bufferLogs` holds early logs until the pino logger is attached, so none are lost or formatted differently.'],
            [8, '`forceCloseConnections` بيقفل الـ keep-alive connections الـ idle عند الـ shutdown، وإلا `server.close()` ممكن يفضل مستني.', '`forceCloseConnections` closes idle keep-alive connections on shutdown, otherwise `server.close()` may hang.'],
            [13, 'ورا Nginx أو load balancer: من غيرها `req.ip` و `req.protocol` غلط.', 'Behind Nginx or a load balancer: without it `req.ip` and `req.protocol` are wrong.'],
            [17, 'الـ health endpoints برّه الـ prefix عشان الـ probes تبقى ثابتة.', 'Health endpoints sit outside the prefix so probes stay stable.'],
            [19, 'من غير السطر ده Nest مش بيسمع لـ SIGTERM، والـ `onModuleDestroy` وأخواتها مش هتتنادى.', 'Without this line Nest does not listen for SIGTERM, and `onModuleDestroy` and friends are never called.'],
            [21, '`0.0.0.0` جوه الـ container، وإلا الـ app مش هيبقى reachable من برّه.', '`0.0.0.0` inside a container, otherwise the app is unreachable from outside.'],
          ],
        }),
        tip(
          "متعملش `npm run start:prod` جوه الـ container. شغّل `node dist/main.js` مباشرة كـ PID 1 (أو مع `tini`) عشان الـ SIGTERM يوصل للـ Node process نفسه مش لـ npm.",
          "Do not run `npm run start:prod` inside the container. Run `node dist/main.js` directly as PID 1 (or with `tini`) so SIGTERM reaches the Node process itself, not npm.",
        ),
      ]),
      sec('shutdown', t('Graceful shutdown', 'Graceful shutdown'), [
        p(
          "كل deploy أو scale-down بيبعت SIGTERM للـ process القديمة. لو قفلت فوراً، الـ requests اللي في النص بتترجع 502، الـ jobs بتتقطع، والـ connections بتفضل مفتوحة في الـ DB. الـ graceful shutdown معناه: بطّل تستقبل traffic جديد → خلّص اللي في إيدك → اقفل الـ resources → اخرج. وكل ده جوه وقت محدد (في Kubernetes الـ default 30 ثانية وبعدها SIGKILL).",
          "Every deploy or scale-down sends SIGTERM to the old process. If it dies instantly, in-flight requests get 502s, jobs are cut, and DB connections linger. Graceful shutdown means: stop accepting new traffic → finish what is in hand → close resources → exit. All within a bounded time (Kubernetes defaults to 30 seconds, then SIGKILL).",
        ),
        diagram(t(`
          sequenceDiagram
            participant K as Kubernetes
            participant LB as Service / LB
            participant N as Nest process
            K->>LB: شيل الـ pod من الـ endpoints
            K->>N: preStop sleep 5s ثم SIGTERM
            N->>N: onModuleDestroy: وقف الـ consumers
            N->>N: beforeApplicationShutdown: readiness = false واستنى الـ drain
            N->>N: HTTP server close: خلّص الـ requests الحالية
            N->>N: onApplicationShutdown: اقفل DB و Redis
            N-->>K: exit 0 قبل terminationGracePeriodSeconds
        `, `
          sequenceDiagram
            participant K as Kubernetes
            participant LB as Service / LB
            participant N as Nest process
            K->>LB: remove pod from endpoints
            K->>N: preStop sleep 5s then SIGTERM
            N->>N: onModuleDestroy: stop consumers
            N->>N: beforeApplicationShutdown: readiness = false, wait for drain
            N->>N: HTTP server close: finish current requests
            N->>N: onApplicationShutdown: close DB and Redis
            N-->>K: exit 0 before terminationGracePeriodSeconds
        `)),
        p(
          "ترتيب الـ hooks في `app.close()` (اللي بيتنادى لما الـ signal يوصل): `onModuleDestroy` → `beforeApplicationShutdown(signal)` → قفل الـ HTTP server → `onApplicationShutdown(signal)`. يعني لو عايز الـ DB تفضل شغالة لحد ما آخر request يخلص، اقفلها في `onApplicationShutdown`.",
          "Hook order in `app.close()` (called when the signal arrives): `onModuleDestroy` → `beforeApplicationShutdown(signal)` → HTTP server close → `onApplicationShutdown(signal)`. So if the DB must stay up until the last request finishes, close it in `onApplicationShutdown`.",
        ),
        code('typescript', `
          @Injectable()
          export class ShutdownState implements BeforeApplicationShutdown {
            private shuttingDown = false;
            private readonly logger = new Logger(ShutdownState.name);

            get isShuttingDown() {
              return this.shuttingDown;
            }

            async beforeApplicationShutdown(signal?: string) {
              this.shuttingDown = true; // readiness probe starts failing
              this.logger.log(\`Received \${signal}, draining...\`);
              await new Promise((r) => setTimeout(r, 5_000)); // let the LB notice
            }
          }

          @Injectable()
          export class RedisService implements OnApplicationShutdown {
            constructor(@Inject(REDIS) private readonly redis: Redis) {}
            async onApplicationShutdown() {
              await this.redis.quit();
            }
          }

          @Processor('emails')
          export class EmailsProcessor extends WorkerHost implements OnModuleDestroy {
            async onModuleDestroy() {
              await this.worker.close(); // waits for the current job, takes no new ones
            }
            async process(job: Job) { /* ... */ }
          }
        `, {
          notes: [
            [11, 'أول حاجة: الـ readiness endpoint يرجع 503 عشان الـ load balancer يبطل يبعت.', 'First thing: the readiness endpoint returns 503 so the load balancer stops sending traffic.'],
            [13, 'الـ LB بياخد ثواني يلاحظ — لو قفلت الـ server فوراً هتيجي requests على socket مقفول.', 'The LB needs a few seconds to notice — closing the server immediately means requests hit a closed socket.'],
            [22, '`quit` بيستنى الـ commands المعلقة، عكس `disconnect`.', '`quit` waits for pending commands, unlike `disconnect`.'],
            [29, 'BullMQ `worker.close()` بيخلّص الـ job الحالية — لو أطول من الـ grace period، الـ job هتتعاد (لازم تبقى idempotent).', 'BullMQ `worker.close()` finishes the current job — if it exceeds the grace period the job is retried (it must be idempotent).'],
          ],
        }),
        code('yaml', `
          # deployment.yaml (excerpt)
          spec:
            template:
              spec:
                terminationGracePeriodSeconds: 45
                containers:
                  - name: api
                    image: registry.example.com/api:1.8.3
                    lifecycle:
                      preStop:
                        exec: { command: ['sleep', '5'] }
        `, {
          notes: [
            [5, 'لازم يبقى أكبر من (preStop + drain + أطول request/job) وإلا SIGKILL هيقطع.', 'Must exceed (preStop + drain + longest request/job) or SIGKILL cuts in.'],
            ['9-11', 'الـ `preStop` بيدي الـ endpoints controller وقت يشيل الـ pod قبل SIGTERM. لازم `sleep` يبقى موجود في الـ image (مش في distroless).', '`preStop` gives the endpoints controller time to remove the pod before SIGTERM. `sleep` must exist in the image (not in distroless).'],
          ],
        }),
        mistake(
          "تنسى `enableShutdownHooks()` وتفتكر إن `onModuleDestroy` هيقفل الـ DB. من غيرها مفيش hook بيتنادى خالص على SIGTERM — الـ process بتموت والـ connections بتفضل لحد ما الـ DB تعمل timeout.",
          "Forgetting `enableShutdownHooks()` and assuming `onModuleDestroy` closes the DB. Without it no hook runs on SIGTERM — the process dies and connections linger until the DB times them out.",
        ),
      ]),
      sec('health', t('Health checks: liveness و readiness و startup', 'Health checks: liveness, readiness and startup'), [
        table(
          [t('الـ Probe', 'Probe'), t('بيسأل', 'Asks'), t('لو فشل', 'On failure'), t('يتشيك على إيه', 'What to check')],
          ['Liveness', t('الـ process عايشة ومش معلقة؟', 'Is the process alive and not stuck?'), t('restart للـ container', 'Container restart'), t('حاجة داخلية بس (event loop، memory). **مش** الـ DB', 'Internal only (event loop, memory). **Not** the DB')],
          ['Readiness', t('أقدر أستقبل traffic دلوقتي؟', 'Can I take traffic now?'), t('يتشال من الـ LB، من غير restart', 'Removed from the LB, no restart'), t('DB، Redis، shutdown state', 'DB, Redis, shutdown state')],
          ['Startup', t('خلصت الـ boot؟', 'Has boot finished?'), t('يستنى قبل ما الـ liveness تبدأ', 'Delays liveness checks'), t('نفس الـ liveness بـ threshold أكبر', 'Same as liveness with a larger threshold')],
        ),
        code('typescript', `
          @Controller('health')
          export class HealthController {
            constructor(
              private readonly health: HealthCheckService,
              private readonly db: TypeOrmHealthIndicator,
              private readonly memory: MemoryHealthIndicator,
              private readonly redis: RedisHealthIndicator,
              private readonly shutdown: ShutdownState,
            ) {}

            @Get('live')
            @HealthCheck()
            live() {
              return this.health.check([() => this.memory.checkHeap('heap', 768 * 1024 * 1024)]);
            }

            @Get('ready')
            @HealthCheck()
            ready() {
              if (this.shutdown.isShuttingDown) throw new ServiceUnavailableException('shutting down');
              return this.health.check([
                () => this.db.pingCheck('database', { timeout: 1_500 }),
                () => this.redis.isHealthy('redis'),
              ]);
            }
          }
        `, {
          notes: [
            [7, '`RedisHealthIndicator` هنا custom indicator — Terminus مفيهوش واحد built-in لـ ioredis.', '`RedisHealthIndicator` here is a custom indicator — Terminus has no built-in one for ioredis.'],
            [14, 'الـ liveness مش بتشيك على الـ DB: لو الـ DB وقعت، restart لكل الـ pods مش هيصلحها وهيعمل thundering herd لما ترجع.', 'Liveness does not check the DB: if the DB is down, restarting every pod fixes nothing and causes a thundering herd when it recovers.'],
          ],
          output: `
            GET /health/ready -> 200
            {"status":"ok","info":{"database":{"status":"up"},"redis":{"status":"up"}},"error":{},"details":{...}}
          `,
        }),
        code('yaml', `
          readinessProbe:
            httpGet: { path: /health/ready, port: 3000 }
            periodSeconds: 5
            failureThreshold: 2
          livenessProbe:
            httpGet: { path: /health/live, port: 3000 }
            periodSeconds: 10
            failureThreshold: 3
          startupProbe:
            httpGet: { path: /health/live, port: 3000 }
            periodSeconds: 2
            failureThreshold: 30
        `, {
          notes: [[12, 'لحد 60 ثانية للـ boot (30 × 2) قبل ما الـ liveness تبدأ تحكم.', 'Up to 60 seconds to boot (30 × 2) before liveness takes over.']],
        }),
        info(
          "تفاصيل Terminus والـ indicators (disk، HTTP، Prisma، Mongoose) في [[nestjs-advanced-health-cache-schedule]].",
          "Terminus details and indicators (disk, HTTP, Prisma, Mongoose) are covered in [[nestjs-advanced-health-cache-schedule]].",
        ),
      ]),
      sec('zero-downtime', t('Zero-downtime مع Nginx و PM2', 'Zero downtime with Nginx and PM2'), [
        p(
          "لو على VPS من غير orchestrator (زي الـ setup في [[nestjs-deploy-docker]])، نفس المبادئ بتتطبق بأدوات تانية. PM2 عنده `reload` بيعيد تشغيل الـ cluster workers واحد واحد، بس محتاج يعرف إمتى الـ worker الجديد جاهز فعلاً، مش بس إن الـ process اشتغلت.",
          "On a VPS without an orchestrator (like the setup in [[nestjs-deploy-docker]]), the same principles apply with other tools. PM2's `reload` restarts cluster workers one by one, but it must know when a new worker is truly ready, not merely started.",
        ),
        code('javascript', `
          // ecosystem.config.js
          module.exports = {
            apps: [{
              name: 'api',
              script: 'dist/main.js',
              instances: 'max',
              exec_mode: 'cluster',
              wait_ready: true,
              listen_timeout: 15000,
              kill_timeout: 20000,
            }],
          };
        `, {
          notes: [
            [8, '`wait_ready`: PM2 مش هيقتل الـ worker القديم غير لما الجديد يبعت `ready`.', '`wait_ready`: PM2 will not kill the old worker until the new one sends `ready`.'],
            [10, '`kill_timeout` = الوقت المتاح للـ graceful shutdown قبل SIGKILL.', '`kill_timeout` = the time allowed for graceful shutdown before SIGKILL.'],
          ],
        }),
        code('typescript', `
          // main.ts — after listen()
          await app.listen(port);
          if (process.send) process.send('ready'); // tells PM2 this worker can take traffic
        `),
        code('bash', `
          # deploy on a VPS
          git pull && npm ci && npm run build
          npx prisma migrate deploy        # or the TypeORM migration:run step
          pm2 reload ecosystem.config.js   # rolling, zero-downtime
          sudo nginx -t && sudo systemctl reload nginx   # reload config without dropping connections
        `, {
          notes: [
            [4, '`reload` (rolling) مش `restart` (بيقتل الكل مرة واحدة).', '`reload` (rolling), not `restart` (kills everything at once).'],
            [5, '`nginx -t` بيختبر الـ config الأول؛ `reload` بيشغّل workers جديدة والقديمة بتخلّص connections بتاعتها.', '`nginx -t` tests the config first; `reload` starts new workers while old ones finish their connections.'],
          ],
        }),
      ]),
      sec('scaling', t('Horizontal scaling و load balancing', 'Horizontal scaling and load balancing'), [
        p(
          "Node بيشتغل على thread واحد للـ JavaScript، فالـ scale الحقيقي بيبقى أفقي: نسخ كتير من نفس الـ app ورا load balancer. الشرط الوحيد: الـ app يبقى **stateless** — أي request ممكن يروح لأي instance. يعني أي state لازم يطلع برّه الـ process.",
          "Node runs JavaScript on a single thread, so real scaling is horizontal: many copies of the same app behind a load balancer. The only condition: the app must be **stateless** — any request may land on any instance. So any state must live outside the process.",
        ),
        diagram(`
          flowchart LR
            C["Clients"] --> LB["Load balancer: ALB or Nginx"]
            LB --> A1["api pod 1"]
            LB --> A2["api pod 2"]
            LB --> A3["api pod N"]
            A1 & A2 & A3 --> R[("Redis: cache, sessions, rate limits, socket.io adapter, BullMQ")]
            A1 & A2 & A3 --> PG[("PostgreSQL primary")]
            A1 & A2 & A3 -.->|"read-only queries"| RR[("Read replica")]
            W["worker pods"] --> R
            W --> PG
        `),
        table(
          [t('State في الـ memory', 'In-memory state'), t('المشكلة مع N instances', 'Problem with N instances'), t('الحل', 'Fix')],
          [t('Sessions', 'Sessions'), t('الـ user بيتعمله logout لما يروح instance تانية', 'User is logged out when hitting another instance'), t('JWT أو sessions في Redis', 'JWT or sessions in Redis')],
          [t('Cache', 'Cache'), t('كل instance عندها نسخة مختلفة', 'Each instance has a different copy'), t('Redis cache (Keyv)', 'Redis cache (Keyv)')],
          [t('Rate limiting', 'Rate limiting'), t('الحد بيتضرب في N', 'The limit is multiplied by N'), t('Throttler بـ Redis storage', 'Throttler with Redis storage')],
          ['WebSockets', t('الـ events مش بتوصل لـ clients على instance تانية', 'Events miss clients on other instances'), t('Redis adapter ([[nestjs-realtime-chat-scaling]])', 'Redis adapter ([[nestjs-realtime-chat-scaling]])')],
          [t('Cron jobs', 'Cron jobs'), t('الـ job بتتنفذ N مرة', 'The job runs N times'), t('BullMQ repeatable jobs أو distributed lock', 'BullMQ repeatable jobs or a distributed lock')],
          [t('Uploaded files', 'Uploaded files'), t('الملف على disk instance واحدة', 'The file sits on one instance disk'), t('S3 / object storage', 'S3 / object storage')],
        ),
        p(
          "فيه حاجة الناس بتنساها: الـ DB connections. لو كل instance عندها pool بـ 20 وعندك 15 pods، ده 300 connection — والـ Postgres default بتاعه `max_connections = 100`. احسبها: `instances × pool ≤ max_connections − هامش`، أو حط PgBouncer في النص.",
          "One thing people forget: DB connections. If each instance has a pool of 20 and you run 15 pods, that is 300 connections — and Postgres defaults to `max_connections = 100`. Do the math: `instances × pool ≤ max_connections − headroom`, or put PgBouncer in between.",
        ),
        code('yaml', `
          apiVersion: autoscaling/v2
          kind: HorizontalPodAutoscaler
          metadata: { name: api }
          spec:
            scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: api }
            minReplicas: 3
            maxReplicas: 12
            metrics:
              - type: Resource
                resource: { name: cpu, target: { type: Utilization, averageUtilization: 65 } }
        `, {
          notes: [
            [6, 'أقل حاجة 3 عشان تستحمل وقوع node أو zone.', 'At least 3 to survive losing a node or zone.'],
            [10, 'CPU مقياس كويس للـ API؛ للـ workers استخدم طول الـ queue (KEDA).', 'CPU is a good metric for the API; for workers use queue length (KEDA).'],
          ],
        }),
        best(
          "اعمل الـ API والـ workers deployments منفصلة من نفس الـ image (`node dist/main.js` و `node dist/worker.js`). كده كل واحد بيعمل scale حسب الحمل بتاعه، و job تقيلة مش بتبطّأ الـ HTTP responses.",
          "Run the API and workers as separate deployments from the same image (`node dist/main.js` and `node dist/worker.js`). Each scales with its own load, and a heavy job does not slow HTTP responses.",
        ),
      ]),
      sec('cicd', t('CI/CD pipeline', 'CI/CD pipeline'), [
        diagram(t(`
          flowchart LR
            P["Push / PR"] --> L["lint + typecheck"]
            L --> T["unit + e2e tests مع Testcontainers"]
            T --> B["docker build + scan"]
            B --> R["push image بـ git SHA tag"]
            R --> M["migrate deploy - job واحد"]
            M --> D["rolling deploy"]
            D --> S["smoke test على /health/ready"]
            S -->|"فشل"| RB["rollback للـ image اللي قبلها"]
        `, `
          flowchart LR
            P["Push / PR"] --> L["lint + typecheck"]
            L --> T["unit + e2e tests with Testcontainers"]
            T --> B["docker build + scan"]
            B --> R["push image tagged with git SHA"]
            R --> M["migrate deploy - single job"]
            M --> D["rolling deploy"]
            D --> S["smoke test on /health/ready"]
            S -->|"fail"| RB["rollback to previous image"]
        `)),
        code('yaml', `
          # .github/workflows/deploy.yml
          name: ci-cd
          on:
            push: { branches: [main] }
            pull_request:

          jobs:
            test:
              runs-on: ubuntu-latest
              steps:
                - uses: actions/checkout@v4
                - uses: actions/setup-node@v4
                  with: { node-version: 22, cache: npm }
                - run: npm ci
                - run: npm run lint && npx tsc --noEmit
                - run: npm test -- --ci
                - run: npm run test:e2e -- --ci

            deploy:
              needs: test
              if: github.ref == 'refs/heads/main'
              runs-on: ubuntu-latest
              environment: production
              steps:
                - uses: actions/checkout@v4
                - uses: docker/login-action@v3
                  with: { registry: ghcr.io, username: \${{ github.actor }}, password: \${{ secrets.GITHUB_TOKEN }} }
                - uses: docker/build-push-action@v6
                  with:
                    push: true
                    tags: ghcr.io/acme/api:\${{ github.sha }}
                    cache-from: type=gha
                    cache-to: type=gha,mode=max
                - name: Run migrations
                  run: docker run --rm -e DATABASE_URL="\${{ secrets.DATABASE_URL }}" ghcr.io/acme/api:\${{ github.sha }} npx prisma migrate deploy
                - name: Rollout
                  run: kubectl set image deployment/api api=ghcr.io/acme/api:\${{ github.sha }} && kubectl rollout status deployment/api --timeout=5m
        `, {
          notes: [
            [17, 'الـ e2e بتشتغل على Postgres حقيقي (Testcontainers) — شوف [[nestjs-testing-e2e]].', 'E2E runs against a real Postgres (Testcontainers) — see [[nestjs-testing-e2e]].'],
            [23, '`environment: production` بيسمح بـ required reviewers و secrets خاصة بالـ environment.', '`environment: production` enables required reviewers and environment-scoped secrets.'],
            [31, 'tag بالـ git SHA مش `latest` — كل deploy قابل للتتبع والـ rollback بيبقى مجرد tag قديم.', 'Tag with the git SHA, not `latest` — every deploy is traceable and rollback is just an older tag.'],
            [35, 'الـ migrations مرة واحدة قبل الـ rollout، ولازم تبقى backward compatible مع الـ version اللي لسه شغالة.', 'Migrations run once before the rollout, and must stay backward compatible with the version still running.'],
            [37, '`rollout status` بيفشل الـ pipeline لو الـ pods الجديدة مبقتش ready (الـ readiness probe بتحمينا).', '`rollout status` fails the pipeline if new pods never become ready (the readiness probe protects us).'],
          ],
        }),
        table(
          [t('الاستراتيجية', 'Strategy'), t('إزاي', 'How'), t('مميزات', 'Pros'), t('عيوب', 'Cons')],
          ['Rolling', t('pods جديدة بتحل محل القديمة تدريجياً', 'New pods gradually replace old ones'), t('بسيطة، default في K8s', 'Simple, K8s default'), t('النسختين شغالين مع بعض شوية', 'Both versions run together briefly')],
          ['Blue/Green', t('بيئة كاملة جديدة وتحويل الـ traffic مرة واحدة', 'A full new environment, switch traffic at once'), t('rollback فوري', 'Instant rollback'), t('ضعف الموارد وقت الـ deploy', 'Double resources during deploy')],
          ['Canary', t('نسبة صغيرة (5%) للنسخة الجديدة وتزود مع مراقبة الـ metrics', 'A small share (5%) to the new version, ramp up while watching metrics'), t('أقل blast radius', 'Smallest blast radius'), t('محتاج observability كويسة ([[nestjs-deploy-observability]])', 'Needs good observability ([[nestjs-deploy-observability]])')],
        ),
      ]),
      sec('cloud', t('اختيار الـ cloud platform', 'Choosing a cloud platform'), [
        table(
          [t('الخيار', 'Option'), t('مناسب لـ', 'Good for'), t('ملاحظات لـ Nest', 'Nest notes')],
          [t('VPS + Docker Compose + Nginx', 'VPS + Docker Compose + Nginx'), t('MVP، ميزانية قليلة', 'MVPs, tight budgets'), t('أرخص حاجة، بس الـ scaling والـ HA عليك', 'Cheapest, but scaling and HA are on you')],
          [t('PaaS (Render، Railway، Fly.io، Heroku)', 'PaaS (Render, Railway, Fly.io, Heroku)'), t('فرق صغيرة عايزة سرعة', 'Small teams wanting speed'), t('بتدي Dockerfile أو repo؛ health checks و deploys جاهزة', 'Give it a Dockerfile or repo; health checks and deploys built in')],
          [t('Containers managed (AWS ECS Fargate، Google Cloud Run، Azure Container Apps)', 'Managed containers (AWS ECS Fargate, Google Cloud Run, Azure Container Apps)'), t('أغلب الـ production workloads', 'Most production workloads'), t('Cloud Run بيعمل scale لـ صفر — خلي بالك من الـ cold start وإن الـ background work برّه الـ request ممكن يتوقف', 'Cloud Run scales to zero — mind cold starts and that background work outside a request may be throttled')],
          ['Kubernetes (EKS، GKE، AKS)', t('منظومات كبيرة، microservices كتير', 'Large systems, many microservices'), t('أقوى تحكم، أعلى تكلفة تشغيل', 'Most control, highest operational cost')],
          [t('Serverless functions (Lambda)', 'Serverless functions (Lambda)'), t('traffic متقطع جداً', 'Very spiky traffic'), t('Nest يشتغل بـ adapter، بس الـ DI bootstrap بيزود الـ cold start، والـ DB connections محتاجة proxy (RDS Proxy)', 'Nest runs via an adapter, but DI bootstrap adds cold start, and DB connections need a proxy (RDS Proxy)')],
        ),
        ol(
          ['managed Postgres و Redis (RDS، Cloud SQL، ElastiCache) بدل ما تشغلهم في containers بنفسك.', 'Managed Postgres and Redis (RDS, Cloud SQL, ElastiCache) instead of running them in containers yourself.'],
          ['TLS بيخلص عند الـ load balancer، والـ certificate managed (ACM / Let\'s Encrypt).', 'TLS terminates at the load balancer, with a managed certificate (ACM / Let\'s Encrypt).'],
          ['الـ secrets من secret manager الـ cloud، مش env في الـ task definition بشكل plain.', 'Secrets from the cloud secret manager, not plain env in the task definition.'],
          ['logs و metrics و traces من أول يوم — الموضوع ده في الدرس الجاي.', 'Logs, metrics and traces from day one — the topic of the next lesson.'],
        ),
        warn(
          "Kubernetes مش خطوة إجبارية. فريق من 3 developers بـ monolith واحد هيصرف وقت في الـ cluster أكتر من المنتج. ابدأ بـ managed containers واتنقل لما الاحتياج يبان.",
          "Kubernetes is not a mandatory step. A team of 3 developers with one monolith will spend more time on the cluster than on the product. Start with managed containers and move when the need is clear.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('من غير `app.enableShutdownHooks()` إيه اللي بيحصل على SIGTERM؟', 'Without `app.enableShutdownHooks()`, what happens on SIGTERM?'),
        options: [t('Nest بيعمل graceful shutdown عادي', 'Nest shuts down gracefully anyway'), t('الـ process بتخرج من غير ما أي lifecycle shutdown hook يتنادى', 'The process exits without calling any lifecycle shutdown hook'), t('الـ signal بيتجاهل', 'The signal is ignored'), t('Nest بيعمل restart', 'Nest restarts')],
        answer: 1,
        explanation: t('`onModuleDestroy` و `beforeApplicationShutdown` و `onApplicationShutdown` محتاجين `enableShutdownHooks` عشان يتربطوا بالـ signals.', '`onModuleDestroy`, `beforeApplicationShutdown` and `onApplicationShutdown` need `enableShutdownHooks` to be bound to signals.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه الـ liveness probe ماينفعش تشيك على الـ DB؟', 'Why should the liveness probe not check the DB?'),
        options: [t('بطيء', 'It is slow'), t('لو الـ DB وقعت كل الـ pods هتتعمل restart من غير فايدة وتعمل ضغط لما الـ DB ترجع', 'If the DB goes down every pod restarts pointlessly and stampedes the DB when it returns'), t('Terminus مش بيدعمه', 'Terminus does not support it'), t('الـ DB مش بتدعم ping', 'The DB does not support ping')],
        answer: 1,
        explanation: t('الـ dependencies تتشيك في الـ readiness: الـ pod يتشال من الـ traffic من غير restart.', 'Dependencies belong in readiness: the pod leaves traffic without restarting.'),
        difficulty: 'intermediate',
      },
      {
        q: t('عندك 10 pods وكل pod عنده pool بـ 20، والـ Postgres `max_connections = 100`. إيه اللي هيحصل وقت الـ peak؟', 'You run 10 pods with a pool of 20 each, and Postgres `max_connections = 100`. What happens at peak?'),
        options: [t('ولا حاجة', 'Nothing'), t('`too many connections` errors — 200 connection محتملة على 100', '`too many connections` errors — 200 potential connections vs 100'), t('Postgres بيعمل scale لوحده', 'Postgres scales by itself'), t('الـ pods بتشارك نفس الـ pool', 'Pods share the same pool')],
        answer: 1,
        explanation: t('قلل الـ pool أو استخدم PgBouncer أو زوّد `max_connections` بحساب.', 'Shrink the pool, use PgBouncer, or raise `max_connections` deliberately.'),
        difficulty: 'advanced',
      },
      {
        q: t('`@Cron` job بتبعت تقرير يومي، وعملت scale لـ 4 instances. المشكلة؟', 'A `@Cron` job sends a daily report, and you scaled to 4 instances. The problem?'),
        options: [t('مش هيتبعت', 'It will not send'), t('التقرير هيتبعت 4 مرات', 'The report is sent 4 times'), t('هيتبعت مرة بالصدفة', 'It is sent once by chance'), t('Nest بيمنع ده', 'Nest prevents it')],
        answer: 1,
        explanation: t('كل instance عندها scheduler خاص. استخدم BullMQ repeatable job أو distributed lock.', 'Each instance has its own scheduler. Use a BullMQ repeatable job or a distributed lock.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Graceful shutdown قابل للاختبار', 'A testable graceful shutdown'),
        difficulty: 'advanced',
        requirements: [
          t('endpoint `GET /slow` بياخد 8 ثواني', 'A `GET /slow` endpoint that takes 8 seconds'),
          t('ابعت request لـ `/slow` وبعدها فوراً SIGTERM — الـ request لازم يرجع 200', 'Send a `/slow` request then SIGTERM immediately — the request must return 200'),
          t('`/health/ready` يرجع 503 بمجرد ما الـ shutdown يبدأ', '`/health/ready` returns 503 as soon as shutdown starts'),
          t('الـ DB connection تتقفل بعد آخر request', 'The DB connection closes after the last request'),
        ],
        hints: [
          t('افتكر ترتيب الـ hooks: الـ HTTP server بيتقفل بين `beforeApplicationShutdown` و `onApplicationShutdown`.', 'Remember the hook order: the HTTP server closes between `beforeApplicationShutdown` and `onApplicationShutdown`.'),
          t('جرّب بـ `curl localhost:3000/slow & sleep 1; kill -TERM <pid>`.', 'Test with `curl localhost:3000/slow & sleep 1; kill -TERM <pid>`.'),
        ],
        solution: {
          lang: 'typescript',
          code: `@Controller()
export class SlowController {
  @Get('slow')
  async slow() {
    await new Promise((r) => setTimeout(r, 8_000));
    return { ok: true };
  }
}

@Injectable()
export class ShutdownState implements BeforeApplicationShutdown {
  isShuttingDown = false;
  async beforeApplicationShutdown() {
    this.isShuttingDown = true;
    await new Promise((r) => setTimeout(r, 2_000)); // LB drain window
  }
}

@Injectable()
export class DbLifecycle implements OnApplicationShutdown {
  private readonly logger = new Logger('DbLifecycle');
  constructor(private readonly dataSource: DataSource) {}
  async onApplicationShutdown(signal?: string) {
    await this.dataSource.destroy(); // runs after the HTTP server finished in-flight requests
    this.logger.log(\`DB closed after \${signal}\`);
  }
}

// main.ts
const app = await NestFactory.create(AppModule, { forceCloseConnections: true });
app.enableShutdownHooks();
await app.listen(3000);`,
        },
        explanation: t('`forceCloseConnections` بيقفل الـ idle keep-alive sockets بس؛ الـ request الشغال بيكمل. والـ DB بتتقفل في `onApplicationShutdown` بعد ما الـ server يخلّص، فالـ request مش هيلاقي connection مقفولة.', '`forceCloseConnections` closes only idle keep-alive sockets; the active request completes. The DB closes in `onApplicationShutdown` after the server is done, so the request never meets a closed connection.'),
      },
    ],
    interview: [
      {
        q: t('اشرح graceful shutdown لـ Nest app على Kubernetes من أول SIGTERM لحد ما الـ process تخرج.', 'Walk through graceful shutdown of a Nest app on Kubernetes from SIGTERM to process exit.'),
        a: t('K8s بيشيل الـ pod من الـ endpoints ويشغّل `preStop` وبعدين SIGTERM. Nest (بـ `enableShutdownHooks`) بينادي `onModuleDestroy` (وقف الـ consumers)، `beforeApplicationShutdown` (readiness = 503 و drain)، يقفل الـ HTTP server ويخلّص الـ requests، وبعدين `onApplicationShutdown` (DB/Redis). كل ده لازم يخلص قبل `terminationGracePeriodSeconds` وإلا SIGKILL.', 'K8s removes the pod from endpoints, runs `preStop`, then SIGTERM. Nest (with `enableShutdownHooks`) calls `onModuleDestroy` (stop consumers), `beforeApplicationShutdown` (readiness = 503 and drain), closes the HTTP server finishing requests, then `onApplicationShutdown` (DB/Redis). All before `terminationGracePeriodSeconds` or SIGKILL follows.'),
        level: 'advanced',
        kind: 'scenario',
      },
      {
        q: t('إيه اللي لازم يتغير في Nest app عشان يشتغل على 10 instances؟', 'What must change in a Nest app to run on 10 instances?'),
        a: t('يبقى stateless: sessions و cache و rate limits في Redis، Socket.IO Redis adapter، الـ cron يتنقل لـ BullMQ أو lock، الملفات في S3، وحساب الـ DB connection pool أو PgBouncer. والـ migrations برّه الـ instances.', 'Make it stateless: sessions, cache and rate limits in Redis, the Socket.IO Redis adapter, cron moved to BullMQ or a lock, files in S3, and DB pool sizing or PgBouncer. Migrations run outside the instances.'),
        level: 'mid',
        kind: 'system-design',
      },
      {
        q: t('إزاي تعمل rollback لو deploy جديد كسر الـ production؟', 'How do you roll back if a new deploy broke production?'),
        a: t('لأن الـ images متعلّمة بالـ SHA، الـ rollback = deploy للـ tag اللي قبله (`kubectl rollout undo`). ده بيشتغل بس لو الـ migrations backward compatible (expand/contract) — عشان كده عمرك ما تعمل drop لـ column في نفس الـ release اللي بطّل يستخدمه.', 'Because images are tagged by SHA, rollback = deploying the previous tag (`kubectl rollout undo`). It only works if migrations are backward compatible (expand/contract) — which is why you never drop a column in the same release that stops using it.'),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-deploy-docker', 'nestjs-deploy-observability', 'nestjs-advanced-health-cache-schedule', 'nestjs-config-module', 'infra'],
    realWorld: [
      t('أغلب الـ 502 errors وقت الـ deploys سببها غياب الـ preStop/drain — الـ LB بيبعت لـ pod بدأ يقفل.', 'Most 502s during deploys come from a missing preStop/drain — the LB sends to a pod that is already closing.'),
      t('فرق كتير بتفصل الـ API عن الـ workers وتعمل scale للـ workers بـ KEDA على طول الـ queue.', 'Many teams split API and workers and scale workers with KEDA based on queue length.'),
    ],
  },
];

export default lessons;
