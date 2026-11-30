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

  // ───────────────────────────────────────────────────────────── 3. Observability & performance
  {
    id: 'nestjs-deploy-observability',
    title: t('Observability والأداء: Structured Logging و Metrics و OpenTelemetry Tracing و Monitoring', 'Observability and Performance: Structured Logging, Metrics, OpenTelemetry Tracing and Monitoring'),
    summary: t(
      'الـ app في production — بس إزاي تعرف إيه اللي بيحصل جواه؟ هنبني الـ 3 pillars: JSON logs بـ pino مربوطة بـ request id و trace id، Prometheus metrics بـ interceptor، distributed tracing بـ OpenTelemetry عبر HTTP و DB و queues، alerts على أساس SLOs، وفي الآخر إزاي تقيس وتحسّن الأداء.',
      'The app is in production — but how do you know what is happening inside? We build the three pillars: pino JSON logs tied to a request id and trace id, Prometheus metrics via an interceptor, OpenTelemetry distributed tracing across HTTP, DB and queues, SLO-based alerts, and finally how to measure and improve performance.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: G,
    prerequisites: ['nestjs-deploy-production', 'nestjs-advanced-logging-swagger', 'nestjs-interceptors'],
    objectives: [
      t('تفرق بين logs و metrics و traces وتعرف كل واحد بيجاوب على أنهي سؤال', 'Distinguish logs, metrics and traces and know which question each answers'),
      t('تعمل structured logging بـ pino مع correlation و redaction', 'Set up structured logging with pino including correlation and redaction'),
      t('تعمل expose لـ Prometheus metrics (RED) من غير ما تفجّر الـ cardinality', 'Expose Prometheus metrics (RED) without exploding cardinality'),
      t('تركّب OpenTelemetry tracing صح (ترتيب التحميل، auto + manual spans، propagation)', 'Install OpenTelemetry tracing correctly (load order, auto + manual spans, propagation)'),
      t('تقيس الأداء (event loop lag، profiling، load tests) وتحسّنه بأرقام', 'Measure performance (event loop lag, profiling, load tests) and improve it with numbers'),
    ],
    sections: [
      sec('pillars', t('الـ 3 pillars', 'The three pillars'), [
        p(
          "بص، الـ monitoring بيقولك **إن** فيه مشكلة (الـ error rate طلع). الـ observability بتخليك تعرف **ليه** من غير ما تعمل deploy لكود جديد عشان تـ debug. ده بيقوم على 3 أنواع بيانات، كل واحد بيجاوب سؤال مختلف — ومحتاجين يبقوا مربوطين ببعض بـ ids مشتركة.",
          "Monitoring tells you **that** something is wrong (error rate went up). Observability lets you find out **why** without shipping new code to debug. It rests on three data types, each answering a different question — and they must be linked by shared ids.",
        ),
        table(
          [t('النوع', 'Type'), t('بيجاوب على', 'Answers'), t('مثال', 'Example'), t('الأدوات', 'Tools')],
          ['Metrics', t('في مشكلة؟ قد إيه؟ من إمتى؟', 'Is there a problem? How big? Since when?'), t('p99 latency = 1.8s، 5xx = 3%', 'p99 latency = 1.8s, 5xx = 3%'), 'Prometheus, Grafana, CloudWatch'],
          ['Traces', t('فين الوقت راح في request معين؟', 'Where did the time go in a given request?'), t('320ms منهم 280ms في query واحدة', '320ms of which 280ms in one query'), 'OpenTelemetry, Jaeger, Tempo'],
          ['Logs', t('إيه اللي حصل بالظبط؟', 'What exactly happened?'), t('`payment declined: insufficient_funds`', '`payment declined: insufficient_funds`'), 'pino, Loki, ELK, CloudWatch Logs'],
        ),
        diagram(t(`
          flowchart LR
            A["Nest app"] -->|"JSON logs على stdout"| C["Collector: OTel Collector أو Fluent Bit"]
            A -->|"/metrics scrape"| P["Prometheus"]
            A -->|"OTLP spans"| C
            C --> L["Loki / Elasticsearch"]
            C --> T["Tempo / Jaeger"]
            P --> G["Grafana dashboards + alerts"]
            L --> G
            T --> G
            G -->|"alert"| O["On-call: Slack / PagerDuty"]
        `, `
          flowchart LR
            A["Nest app"] -->|"JSON logs on stdout"| C["Collector: OTel Collector or Fluent Bit"]
            A -->|"/metrics scrape"| P["Prometheus"]
            A -->|"OTLP spans"| C
            C --> L["Loki / Elasticsearch"]
            C --> T["Tempo / Jaeger"]
            P --> G["Grafana dashboards + alerts"]
            L --> G
            T --> G
            G -->|"alert"| O["On-call: Slack / PagerDuty"]
        `)),
        info(
          "الـ app نفسه مبيبعتش logs لـ Elasticsearch مباشرة. بيكتب JSON على `stdout`، والـ platform (Docker، K8s، Fluent Bit) هو اللي بيجمّع ويشحن. كده الـ app مش بيتأثر لو الـ log backend بطيء أو واقع.",
          "The app itself does not ship logs to Elasticsearch directly. It writes JSON to `stdout`, and the platform (Docker, K8s, Fluent Bit) collects and ships it. The app is then unaffected if the log backend is slow or down.",
        ),
      ]),
      sec('logging', t('Structured logging بـ pino', 'Structured logging with pino'), [
        p(
          "شفنا أساسيات `nestjs-pino` في [[nestjs-advanced-logging-swagger]]. هنا هنضبطه للـ production: request id بييجي من الـ load balancer أو بيتولد، redaction للـ secrets، الـ trace id جوه كل log line، ومستوى log مختلف حسب البيئة.",
          "We saw `nestjs-pino` basics in [[nestjs-advanced-logging-swagger]]. Here we tune it for production: a request id coming from the load balancer or generated, redaction of secrets, the trace id on every log line, and a per-environment log level.",
        ),
        code('typescript', `
          import { LoggerModule } from 'nestjs-pino';
          import { randomUUID } from 'node:crypto';
          import { trace, context } from '@opentelemetry/api';

          LoggerModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService<Env, true>) => ({
              pinoHttp: {
                level: config.get('NODE_ENV', { infer: true }) === 'production' ? 'info' : 'debug',
                genReqId: (req, res) => {
                  const id = (req.headers['x-request-id'] as string) ?? randomUUID();
                  res.setHeader('x-request-id', id);
                  return id;
                },
                redact: {
                  paths: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.token'],
                  censor: '[REDACTED]',
                },
                mixin: () => {
                  const span = trace.getSpan(context.active());
                  return span ? { trace_id: span.spanContext().traceId, span_id: span.spanContext().spanId } : {};
                },
                customLogLevel: (_req, res, err) =>
                  err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
                autoLogging: { ignore: (req) => req.url?.startsWith('/health') ?? false },
                transport: config.get('NODE_ENV', { infer: true }) === 'development' ? { target: 'pino-pretty' } : undefined,
              },
            }),
          });
        `, {
          notes: [
            ['10-14', 'لو الـ request جاي بـ `x-request-id` من Nginx أو الـ gateway بنكمّل بيه، فتقدر تتبع نفس الـ request عبر الـ services.', 'If the request carries an `x-request-id` from Nginx or the gateway we keep it, so the same request is traceable across services.'],
            ['15-18', 'الـ redaction بيحصل قبل الكتابة — الـ tokens والـ passwords عمرها ما توصل للـ log storage.', 'Redaction happens before writing — tokens and passwords never reach log storage.'],
            ['19-22', '`mixin` بيضيف الـ trace id لكل log line — من الـ log تفتح الـ trace في Grafana بـ click.', '`mixin` adds the trace id to every log line — one click from a log to its trace in Grafana.'],
            [25, 'الـ health probes كل 5 ثواني من كل pod = noise. بنستثنيهم.', 'Health probes every 5 seconds from every pod = noise. We skip them.'],
            [26, '`pino-pretty` للـ dev بس — في production JSON خام أسرع وقابل للـ parsing.', '`pino-pretty` in dev only — raw JSON in production is faster and parseable.'],
          ],
          output: `
            {"level":30,"time":1764500000000,"req":{"id":"7f3c...","method":"POST","url":"/api/orders"},"trace_id":"4bf92f3577b34da6a3ce929d0e0e4736","span_id":"00f067aa0ba902b7","res":{"statusCode":201},"responseTime":84,"msg":"request completed"}
          `,
        }),
        code('typescript', `
          @Injectable()
          export class PaymentsService {
            constructor(@InjectPinoLogger(PaymentsService.name) private readonly logger: PinoLogger) {}

            async charge(orderId: string, amountCents: number) {
              const result = await this.gateway.charge(orderId, amountCents);
              if (!result.ok) {
                this.logger.warn({ orderId, amountCents, reason: result.code }, 'payment declined');
                throw new PaymentRequiredException(result.code);
              }
              this.logger.info({ orderId, amountCents, providerRef: result.ref }, 'payment captured');
            }
          }
        `, {
          notes: [
            [8, 'الـ fields في object منفصل مش جوه الـ string: تقدر تعمل query زي `reason="insufficient_funds"` في Loki.', 'Fields go in a separate object, not inside the string: you can query `reason="insufficient_funds"` in Loki.'],
          ],
        }),
        mistake(
          "`this.logger.log('Order ' + id + ' failed for user ' + email)` — الـ string concatenation بيخلّي الـ log مش قابل للبحث، وبيسرّب PII (الـ email) لـ log storage غالباً مش مشفّر ومتاح لناس كتير.",
          "`this.logger.log('Order ' + id + ' failed for user ' + email)` — string concatenation makes logs unsearchable and leaks PII (the email) into log storage that is often unencrypted and widely accessible.",
        ),
      ]),
      sec('metrics', t('Metrics بـ Prometheus', 'Metrics with Prometheus'), [
        p(
          "للـ HTTP services استخدم **RED**: Rate (requests/sec)، Errors (نسبة الفشل)، Duration (latency distribution). Prometheus بيعمل scrape لـ `/metrics` كل كام ثانية. هنعمل interceptor واحد global بيقيس كل request — ده مكان مثالي لأن الـ interceptor بيلف الـ handler قبل وبعد ([[nestjs-interceptors]]).",
          "For HTTP services use **RED**: Rate (requests/sec), Errors (failure ratio), Duration (latency distribution). Prometheus scrapes `/metrics` every few seconds. We build one global interceptor that measures every request — an ideal place because an interceptor wraps the handler before and after ([[nestjs-interceptors]]).",
        ),
        code('typescript', `
          // metrics/metrics.ts
          import { Registry, Histogram, Counter, collectDefaultMetrics } from 'prom-client';

          export const registry = new Registry();
          collectDefaultMetrics({ register: registry });

          export const httpDuration = new Histogram({
            name: 'http_request_duration_seconds',
            help: 'HTTP request duration',
            labelNames: ['method', 'route', 'status'],
            buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
            registers: [registry],
          });

          export const ordersPlaced = new Counter({
            name: 'orders_placed_total',
            help: 'Orders successfully placed',
            labelNames: ['payment_method'],
            registers: [registry],
          });

          // metrics/metrics.interceptor.ts
          @Injectable()
          export class MetricsInterceptor implements NestInterceptor {
            intercept(ctx: ExecutionContext, next: CallHandler) {
              if (ctx.getType() !== 'http') return next.handle();
              const req = ctx.switchToHttp().getRequest<Request>();
              const res = ctx.switchToHttp().getResponse<Response>();
              const end = httpDuration.startTimer({ method: req.method });
              const route = req.route?.path ?? 'unmatched';
              return next.handle().pipe(
                finalize(() => end({ route, status: String(res.statusCode) })),
              );
            }
          }

          // metrics/metrics.controller.ts
          @Controller('metrics')
          export class MetricsController {
            @Get()
            @Header('Content-Type', registry.contentType)
            scrape() {
              return registry.metrics();
            }
          }
        `, {
          notes: [
            [5, 'الـ default metrics فيها heap، GC، event loop lag، file descriptors — ببلاش.', 'Default metrics include heap, GC, event loop lag and file descriptors — for free.'],
            [11, 'الـ buckets لازم تغطي الـ SLO بتاعك (مثلاً 0.25 و 0.5 لو هدفك p95 < 300ms).', 'Buckets must bracket your SLO (e.g. 0.25 and 0.5 if your target is p95 < 300ms).'],
            [15, 'business metrics مهمة زي الـ technical: انهيار `orders_placed_total` أسرع إنذار إن الـ checkout بايظ.', 'Business metrics matter as much as technical ones: a drop in `orders_placed_total` is the fastest sign checkout is broken.'],
            [31, '`req.route.path` = الـ template (`/orders/:id`) مش الـ URL الفعلي (`/orders/123`). ده بيحمي من الـ cardinality explosion.', '`req.route.path` = the template (`/orders/:id`), not the actual URL (`/orders/123`). This prevents cardinality explosion.'],
            [33, '`finalize` بيتنفذ في النجاح والفشل. لاحظ إن الـ status بيتقري بعد الـ exception filter لما الـ response يتبعت.', '`finalize` runs on success and failure. Note the status is read after the response is sent by the exception filter.'],
          ],
          output: `
            # HELP http_request_duration_seconds HTTP request duration
            # TYPE http_request_duration_seconds histogram
            http_request_duration_seconds_bucket{le="0.1",method="GET",route="/api/orders/:id",status="200"} 1823
            http_request_duration_seconds_bucket{le="0.25",method="GET",route="/api/orders/:id",status="200"} 1901
            http_request_duration_seconds_count{method="GET",route="/api/orders/:id",status="200"} 1910
          `,
        }),
        warn(
          "عمرك ما تحط `userId` أو `orderId` أو الـ URL الخام كـ label. كل قيمة label جديدة = time series جديدة في Prometheus. مليون user = مليون series = Prometheus بيقع. الـ ids مكانها الـ logs والـ traces.",
          "Never use `userId`, `orderId` or the raw URL as a label. Each new label value = a new time series in Prometheus. A million users = a million series = Prometheus falls over. Ids belong in logs and traces.",
        ),
        code('text', `
          # PromQL — the three RED queries
          sum(rate(http_request_duration_seconds_count[5m])) by (route)                               # Rate
          sum(rate(http_request_duration_seconds_count{status=~"5.."}[5m]))
            / sum(rate(http_request_duration_seconds_count[5m]))                                      # Error ratio
          histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le, route)) # p95 latency
        `),
        tip(
          "الـ `/metrics` endpoint ماينفعش يبقى public. اعمله على port داخلي منفصل، أو احميه في Nginx (`allow 10.0.0.0/8; deny all;`)، أو استثنيه من الـ ingress.",
          "The `/metrics` endpoint must not be public. Serve it on a separate internal port, protect it in Nginx (`allow 10.0.0.0/8; deny all;`), or exclude it from the ingress.",
        ),
      ]),
      sec('tracing', t('Distributed tracing بـ OpenTelemetry', 'Distributed tracing with OpenTelemetry'), [
        p(
          "الـ trace بيمثل رحلة request واحد عبر كل الـ services: كل خطوة (HTTP handler، query، Redis call، job) هي **span** ليها وقت بداية ونهاية و parent. OpenTelemetry (OTel) هو الـ standard المفتوح: SDK واحد، وتقدر تبعت لـ Jaeger أو Tempo أو Datadog أو أي vendor بـ OTLP من غير ما تغير الكود.",
          "A trace represents one request's journey across all services: each step (HTTP handler, query, Redis call, job) is a **span** with start, end and a parent. OpenTelemetry (OTel) is the open standard: one SDK, and you can export to Jaeger, Tempo, Datadog or any vendor via OTLP without changing code.",
        ),
        p(
          "النقطة الأهم: الـ auto-instrumentation بيشتغل عن طريق إنه يعمل patch للـ modules (`http`، `express`، `pg`، `ioredis`) **وقت ما بتتعمل require**. يعني الـ SDK لازم يتحمّل قبل أي import لـ Nest أو الـ drivers. لو حطيته جوه `AppModule` هيبقى متأخر ومفيش spans هتطلع.",
          "The key point: auto-instrumentation works by patching modules (`http`, `express`, `pg`, `ioredis`) **at require time**. So the SDK must load before any Nest or driver import. If you put it inside `AppModule` it is too late and no spans appear.",
        ),
        code('typescript', `
          // src/tracing.ts  — loaded with: node --require ./dist/tracing.js dist/main.js
          import { NodeSDK } from '@opentelemetry/sdk-node';
          import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
          import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
          import { ParentBasedSampler, TraceIdRatioBasedSampler } from '@opentelemetry/sdk-trace-base';

          const sdk = new NodeSDK({
            serviceName: process.env.OTEL_SERVICE_NAME ?? 'orders-api',
            traceExporter: new OTLPTraceExporter({
              url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT
                ? \`\${process.env.OTEL_EXPORTER_OTLP_ENDPOINT}/v1/traces\`
                : 'http://otel-collector:4318/v1/traces',
            }),
            sampler: new ParentBasedSampler({ root: new TraceIdRatioBasedSampler(0.1) }),
            instrumentations: [
              getNodeAutoInstrumentations({
                '@opentelemetry/instrumentation-fs': { enabled: false },
                '@opentelemetry/instrumentation-http': {
                  ignoreIncomingRequestHook: (req) => req.url?.startsWith('/health') ?? false,
                },
              }),
            ],
          });

          sdk.start();

          process.on('SIGTERM', () => {
            sdk.shutdown().catch(() => undefined);
          });
        `, {
          notes: [
            [1, '`--require` بيضمن إن الملف ده يتنفذ قبل `main.js` وكل الـ imports بتاعته.', '`--require` guarantees this file runs before `main.js` and all its imports.'],
            [8, 'الـ `service.name` هو اللي بيفرّق الـ services في الـ trace view.', '`service.name` is what distinguishes services in the trace view.'],
            [14, 'sampling بـ 10% للـ traces الجديدة، و `ParentBased` بيحترم قرار الـ upstream service عشان الـ trace ميتقطعش في النص.', 'Sample 10% of new traces, and `ParentBased` honours the upstream decision so a trace is never cut halfway.'],
            [17, 'الـ fs instrumentation بيعمل spans كتير جداً ومش مفيدة — بنقفله.', 'The fs instrumentation creates a flood of useless spans — we disable it.'],
            [27, 'الـ `shutdown` بيعمل flush للـ spans المتبقية قبل ما الـ process تخرج.', '`shutdown` flushes the remaining spans before the process exits.'],
          ],
        }),
        code('dockerfile', `
          CMD ["node", "--require", "./dist/tracing.js", "dist/main.js"]
        `),
        p(
          "الـ auto-instrumentation بيديك spans للـ HTTP والـ DB والـ Redis. للخطوات المهمة في الـ business logic اعمل spans يدوي بـ attributes:",
          "Auto-instrumentation gives you spans for HTTP, DB and Redis. For important business steps, create manual spans with attributes:",
        ),
        code('typescript', `
          import { trace, SpanStatusCode } from '@opentelemetry/api';

          const tracer = trace.getTracer('orders');

          @Injectable()
          export class CheckoutService {
            async placeOrder(cmd: PlaceOrderCommand) {
              return tracer.startActiveSpan('checkout.placeOrder', async (span) => {
                span.setAttributes({ 'order.items': cmd.lines.length, 'payment.method': cmd.paymentMethod });
                try {
                  const order = await this.reserveAndCreate(cmd);
                  await this.payments.charge(order.id, order.totalCents);
                  span.setAttribute('order.id', order.id);
                  return order;
                } catch (err) {
                  span.recordException(err as Error);
                  span.setStatus({ code: SpanStatusCode.ERROR });
                  throw err;
                } finally {
                  span.end();
                }
              });
            }
          }
        `, {
          notes: [
            [8, '`startActiveSpan` بيخلي الـ span ده parent لأي span يتعمل جوه (الـ queries، الـ HTTP call للـ payment gateway).', '`startActiveSpan` makes this span the parent of anything created inside (queries, the HTTP call to the payment gateway).'],
            [14, 'الـ ids مكانها الـ span attributes (عادي هنا، عكس الـ metric labels).', 'Ids belong in span attributes (fine here, unlike metric labels).'],
            [20, 'لو نسيت `end()` الـ span مش هيتبعت أبداً.', 'If you forget `end()` the span is never exported.'],
          ],
        }),
        diagram(`
          flowchart TD
            A["orders-api: POST /api/orders - 320ms"] --> B["checkout.placeOrder - 310ms"]
            B --> C["pg UPDATE products - 50ms"]
            B --> D["pg INSERT orders - 20ms"]
            B --> E["payments: POST /charge via traceparent - 210ms"]
            E --> F["pg INSERT payments - 15ms"]
        `, t('شجرة الـ spans لـ trace واحد: الـ payment call هو اللي واخد معظم الوقت.', 'The span tree of one trace: the payment call takes most of the time.')),
        info(
          "الـ context بينتقل بين الـ services عن طريق header اسمه `traceparent` (W3C Trace Context). الـ HTTP instrumentation بيضيفه ويقراه أوتوماتيك. في الـ queues (BullMQ) والـ microservices transports غالباً محتاج تحط الـ context في الـ job data أو الـ message headers بنفسك بـ `propagation.inject` و `propagation.extract`.",
          "Context travels between services via a `traceparent` header (W3C Trace Context). The HTTP instrumentation injects and reads it automatically. For queues (BullMQ) and microservice transports you usually put the context into job data or message headers yourself with `propagation.inject` and `propagation.extract`.",
        ),
      ]),
      sec('monitoring', t('Monitoring و alerting', 'Monitoring and alerting'), [
        p(
          "الـ dashboards للتحقيق، والـ alerts للإنذار. القاعدة الذهبية: **alert على الأعراض اللي الـ user حاسس بيها** (errors، latency، الـ checkout واقف)، مش على الأسباب (CPU 80%). الـ CPU العالي مع latency كويسة مش مشكلة؛ الـ latency الوحشة مشكلة حتى لو الـ CPU 20%.",
          "Dashboards are for investigation, alerts for paging. The golden rule: **alert on user-visible symptoms** (errors, latency, checkout stalled), not on causes (CPU 80%). High CPU with good latency is not a problem; bad latency is a problem even at 20% CPU.",
        ),
        table(
          [t('الـ Alert', 'Alert'), t('الشرط', 'Condition'), t('الخطورة', 'Severity')],
          [t('Error rate عالي', 'High error rate'), t('5xx > 2% لمدة 5 دقايق', '5xx > 2% for 5 minutes'), t('Page (on-call)', 'Page (on-call)')],
          [t('Latency', 'Latency'), t('p95 > 800ms لمدة 10 دقايق', 'p95 > 800ms for 10 minutes'), t('Page', 'Page')],
          [t('Business', 'Business'), t('`orders_placed_total` = 0 لمدة 15 دقيقة في ساعات الشغل', '`orders_placed_total` = 0 for 15 minutes during business hours'), t('Page', 'Page')],
          [t('Queue backlog', 'Queue backlog'), t('waiting jobs > 5000 وبيزيد', 'Waiting jobs > 5000 and rising'), t('Ticket / Slack', 'Ticket / Slack')],
          [t('Saturation', 'Saturation'), t('event loop lag p99 > 200ms، أو DB pool مليان', 'Event loop lag p99 > 200ms, or DB pool exhausted'), t('Slack', 'Slack')],
          [t('Pod restarts', 'Pod restarts'), t('> 3 في 15 دقيقة (OOM أو liveness)', '> 3 in 15 minutes (OOM or liveness)'), t('Slack', 'Slack')],
        ),
        ul(
          ['**SLO**: هدف رقمي، مثلاً "99.9% من الـ requests تنجح و 95% أسرع من 300ms على 30 يوم". الـ error budget = الـ 0.1% المسموح بيها.', '**SLO**: a numeric target, e.g. "99.9% of requests succeed and 95% are faster than 300ms over 30 days". The error budget = the allowed 0.1%.'],
          ['**Error tracking** (Sentry أو مثيله): بيجمّع الـ exceptions المتشابهة ويوريك الـ stack trace والـ release — اربطه بـ global exception filter.', '**Error tracking** (Sentry or similar): groups similar exceptions and shows the stack trace and release — wire it into a global exception filter.'],
          ['**Synthetic checks**: script من برّه بيعمل login وطلب كل دقيقة — بيمسك مشاكل الـ DNS والـ TLS اللي الـ internal metrics مش شايفاها.', '**Synthetic checks**: an external script that logs in and places a request every minute — catches DNS and TLS issues internal metrics cannot see.'],
        ),
        best(
          "كل alert لازم يبقى actionable وليه runbook: \"لو ده حصل، شوف الـ dashboard ده، والأسباب المعتادة كذا\". alerts كتير مش actionable = alert fatigue = الناس بتتجاهل الـ alert الحقيقي.",
          "Every alert must be actionable and have a runbook: \"if this fires, open this dashboard; usual causes are X\". Many non-actionable alerts = alert fatigue = people ignore the real one.",
        ),
      ]),
      sec('performance', t('الأداء: قيس الأول وبعدين حسّن', 'Performance: measure first, then improve'), [
        p(
          "أغلب مشاكل الأداء في Nest apps مش من Nest نفسه — الـ framework overhead صغير جداً مقارنة بالـ I/O. الأسباب المعتادة بالترتيب: queries بطيئة أو N+1، شغل CPU تقيل بيبلوك الـ event loop، غياب الـ caching، و request-scoped providers في مكان مش محتاجها. عشان كده: load test → trace → حدد الـ bottleneck → صلّح → قيس تاني.",
          "Most performance problems in Nest apps do not come from Nest — framework overhead is tiny compared to I/O. Usual causes, in order: slow queries or N+1, heavy CPU work blocking the event loop, missing caching, and request-scoped providers where they are not needed. So: load test → trace → locate the bottleneck → fix → measure again.",
        ),
        code('javascript', `
          // load-test.js — run with: k6 run load-test.js
          import http from 'k6/http';
          import { check } from 'k6';

          export const options = {
            stages: [
              { duration: '1m', target: 50 },
              { duration: '3m', target: 200 },
              { duration: '1m', target: 0 },
            ],
            thresholds: {
              http_req_failed: ['rate<0.01'],
              http_req_duration: ['p(95)<300'],
            },
          };

          export default function () {
            const res = http.get('https://staging.example.com/api/products?page=1');
            check(res, { 'status 200': (r) => r.status === 200 });
          }
        `, {
          notes: [
            ['12-13', 'الـ thresholds هي الـ SLO بتاعك — k6 بيرجع exit code غلط لو اتكسرت، فتحطه في الـ CI.', 'The thresholds are your SLO — k6 exits non-zero if they break, so you can put it in CI.'],
          ],
        }),
        code('typescript', `
          // detect event-loop blocking
          import { monitorEventLoopDelay } from 'node:perf_hooks';

          const h = monitorEventLoopDelay({ resolution: 20 });
          h.enable();
          setInterval(() => {
            const p99ms = h.percentile(99) / 1e6;
            if (p99ms > 100) logger.warn({ p99ms }, 'event loop lag');
            h.reset();
          }, 10_000).unref();
        `, {
          notes: [
            [7, 'القيم بالـ nanoseconds. lag عالي = حاجة sync تقيلة (`bcrypt.hashSync`، JSON ضخم، regex وحشة، loop على آلاف العناصر).', 'Values are nanoseconds. High lag = heavy sync work (`bcrypt.hashSync`, huge JSON, a bad regex, looping over thousands of items).'],
          ],
        }),
        table(
          [t('العَرَض', 'Symptom'), t('السبب المحتمل', 'Likely cause'), t('الحل', 'Fix')],
          [t('Latency عالية وCPU واطي', 'High latency, low CPU'), t('DB أو service خارجي بطيء، أو pool مليان', 'Slow DB or external service, or exhausted pool'), t('trace، indexes، timeouts، حجم الـ pool', 'Trace, indexes, timeouts, pool size')],
          [t('Latency عالية وCPU 100%', 'High latency, 100% CPU'), t('شغل sync تقيل', 'Heavy sync work'), t('worker threads أو BullMQ، `argon2`/`bcrypt` async', 'Worker threads or BullMQ, async `argon2`/`bcrypt`')],
          [t('Memory بتزيد لحد OOM', 'Memory grows until OOM'), t('leak: cache في Map من غير حد، listeners', 'Leak: unbounded Map cache, listeners'), t('heap snapshot مقارنة، LRU بحد أقصى', 'Compare heap snapshots, bounded LRU')],
          [t('Throughput واطي مع كل حاجة سليمة', 'Low throughput with everything healthy'), t('request-scoped providers، serialization تقيلة', 'Request-scoped providers, heavy serialization'), t('singleton scope، Fastify adapter، caching', 'Singleton scope, Fastify adapter, caching')],
        ),
        code('bash', `
          # CPU profile in staging, open the .cpuprofile in Chrome DevTools
          node --cpu-prof --cpu-prof-dir=./profiles dist/main.js

          # heap snapshot on demand (send SIGUSR2 to the process)
          node --heapsnapshot-signal=SIGUSR2 dist/main.js
          kill -USR2 <pid>
        `),
        p(
          "لو الـ bottleneck فعلاً في الـ HTTP layer (APIs بسيطة جداً و throughput عالي)، الـ Fastify adapter بيدي throughput أعلى من Express بشكل ملحوظ — الفرق مشروح في [[nestjs-vs-runtimes]]. بس اعمله بعد ما الـ DB والـ caching يتظبطوا، مش قبل.",
          "If the bottleneck truly is the HTTP layer (very simple APIs at high throughput), the Fastify adapter delivers noticeably higher throughput than Express — the difference is covered in [[nestjs-vs-runtimes]]. But do it after the DB and caching are tuned, not before.",
        ),
        version(
          "OpenTelemetry JS: الـ tracing API والـ SDK stable، والـ metrics stable، والـ logs API لسه بيتطور. لو بتستخدم ESM (`\"type\": \"module\"`) محتاج `--import` مع الـ loader hook بدل `--require`.",
          "OpenTelemetry JS: the tracing API and SDK are stable, metrics are stable, and the logs API is still evolving. If you use ESM (`\"type\": \"module\"`) you need `--import` with the loader hook instead of `--require`.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه الـ OTel SDK لازم يتحمّل بـ `--require` قبل `main.js`؟', 'Why must the OTel SDK be loaded with `--require` before `main.js`?'),
        options: [t('عشان الأداء', 'For performance'), t('الـ auto-instrumentation بيعمل patch للـ modules وقت الـ require — لو اتحمّلوا قبله مش هيتعمل لهم instrument', 'Auto-instrumentation patches modules at require time — modules loaded earlier are not instrumented'), t('Nest بيرفض غير كده', 'Nest refuses otherwise'), t('عشان الـ sampling', 'For sampling')],
        answer: 1,
        explanation: t('`http` و `express` و `pg` لازم يتحمّلوا **بعد** ما الـ SDK يسجل الـ hooks.', '`http`, `express` and `pg` must load **after** the SDK registers its hooks.'),
        difficulty: 'advanced',
      },
      {
        q: t('أنهي label مينفعش يتحط على Prometheus histogram؟', 'Which label must not go on a Prometheus histogram?'),
        options: ['`method`', t('`route` (الـ template)', '`route` (the template)'), '`userId`', '`status`'],
        answer: 2,
        explanation: t('high cardinality: كل user = series جديدة. الـ ids مكانها الـ logs والـ traces.', 'High cardinality: each user = a new series. Ids belong in logs and traces.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي تنتقل من log line فيها error للـ trace بتاعها؟', 'How do you jump from an error log line to its trace?'),
        options: [t('بالوقت تقريباً', 'Roughly by timestamp'), t('بإضافة `trace_id` لكل log line (pino `mixin`) والبحث بيه', 'By adding `trace_id` to every log line (pino `mixin`) and searching by it'), t('مستحيل', 'Impossible'), t('بالـ IP', 'By IP')],
        answer: 1,
        explanation: t('ده الـ correlation اللي بيربط الـ pillars ببعض.', 'That correlation is what ties the pillars together.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ p95 latency عالية والـ CPU 15%. أول مكان تبص فيه؟', 'p95 latency is high and CPU is at 15%. Where do you look first?'),
        options: [t('تزود الـ pods', 'Add pods'), t('الـ traces: غالباً DB أو service خارجي بطيء أو pool مليان', 'Traces: usually a slow DB or external service, or an exhausted pool'), t('تغيّر لـ Fastify', 'Switch to Fastify'), t('تزود الـ memory', 'Add memory')],
        answer: 1,
        explanation: t('CPU واطي = الـ app مستني I/O. زيادة pods ممكن تزوّد الضغط على الـ DB وتخليها أوحش.', 'Low CPU = the app is waiting on I/O. Adding pods may increase DB pressure and make it worse.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Observability starter kit', 'An observability starter kit'),
        difficulty: 'advanced',
        requirements: [
          t('`ObservabilityModule` global فيه `MetricsInterceptor` و `/metrics` controller', 'A global `ObservabilityModule` with `MetricsInterceptor` and a `/metrics` controller'),
          t('counter اسمه `http_errors_total` بـ labels `route` و `status_class` (`4xx`/`5xx`)', 'A counter `http_errors_total` labelled by `route` and `status_class` (`4xx`/`5xx`)'),
          t('كل log line فيها `trace_id` لو فيه span شغال', 'Every log line carries `trace_id` when a span is active'),
          t('`tracing.ts` بيتحمّل بـ `--require` ومبيعملش trace للـ `/health` و `/metrics`', '`tracing.ts` loads via `--require` and does not trace `/health` or `/metrics`'),
        ],
        hints: [
          t('`APP_INTERCEPTOR` بيسجل الـ interceptor globally ويخليه ياخد DI.', '`APP_INTERCEPTOR` registers the interceptor globally with DI support.'),
          t('في `catchError` اقرا الـ status من `HttpException.getStatus()` لأن الـ response لسه متبعتش.', 'In `catchError` read the status from `HttpException.getStatus()` because the response has not been sent yet.'),
        ],
        solution: {
          lang: 'typescript',
          code: `export const httpErrors = new Counter({
  name: 'http_errors_total',
  help: 'HTTP errors by route and class',
  labelNames: ['route', 'status_class'],
  registers: [registry],
});

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler) {
    if (ctx.getType() !== 'http') return next.handle();
    const req = ctx.switchToHttp().getRequest<Request>();
    const res = ctx.switchToHttp().getResponse<Response>();
    const route = req.route?.path ?? 'unmatched';
    const end = httpDuration.startTimer({ method: req.method, route });
    return next.handle().pipe(
      tap(() => end({ status: String(res.statusCode) })),
      catchError((err) => {
        const status = err instanceof HttpException ? err.getStatus() : 500;
        end({ status: String(status) });
        httpErrors.inc({ route, status_class: status >= 500 ? '5xx' : '4xx' });
        return throwError(() => err);
      }),
    );
  }
}

@Global()
@Module({
  controllers: [MetricsController],
  providers: [{ provide: APP_INTERCEPTOR, useClass: MetricsInterceptor }],
})
export class ObservabilityModule {}

// tracing.ts (excerpt)
getNodeAutoInstrumentations({
  '@opentelemetry/instrumentation-fs': { enabled: false },
  '@opentelemetry/instrumentation-http': {
    ignoreIncomingRequestHook: (req) => /^\\/(health|metrics)/.test(req.url ?? ''),
  },
});`,
        },
        explanation: t('الـ interceptor بيسجل الـ duration في المسارين (نجاح وفشل) من غير ما يبلع الـ error، والـ labels كلها low-cardinality. الـ health والـ metrics مستثنيين عشان ميغرقوش الـ traces.', 'The interceptor records duration on both paths (success and failure) without swallowing the error, and every label is low-cardinality. Health and metrics are excluded so they do not flood traces.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين monitoring و observability؟', 'What is the difference between monitoring and observability?'),
        a: t('الـ monitoring بيراقب حاجات معروفة مسبقاً (dashboards و alerts على metrics) وبيقولك إن فيه مشكلة. الـ observability هي قدرتك تسأل أسئلة جديدة عن الـ system من الـ telemetry اللي بيطلعها (logs و metrics و traces مربوطين ببعض) وتعرف ليه المشكلة حصلت من غير deploy جديد.', 'Monitoring watches known-in-advance signals (dashboards and alerts on metrics) and tells you something is wrong. Observability is the ability to ask new questions of the system from the telemetry it emits (correlated logs, metrics and traces) and find out why, without a new deploy.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('الـ users بيشتكوا إن الـ checkout بطيء ساعات. إزاي تحقق؟', 'Users complain checkout is sometimes slow. How do you investigate?'),
        a: t('أبدأ من الـ metrics: p95/p99 لـ route الـ checkout بالوقت — بيحصل إمتى وبيرتبط بإيه (traffic، deploy، cron). بعدين أفتح traces بطيئة من نفس الفترة وأشوف أنهي span واخد الوقت (query، payment gateway، lock). من الـ trace_id أروح للـ logs. أصلّح الـ bottleneck (index، timeout + retry، cache) وأأكد بـ load test إن الـ p95 نزل.', 'Start with metrics: checkout route p95/p99 over time — when it happens and what it correlates with (traffic, deploys, cron). Then open slow traces from that window and see which span takes the time (query, payment gateway, lock). From the trace_id go to the logs. Fix the bottleneck (index, timeout + retry, cache) and confirm with a load test that p95 dropped.'),
        level: 'advanced',
        kind: 'scenario',
      },
      {
        q: t('إزاي توصل الـ trace context عبر BullMQ job؟', 'How do you carry trace context across a BullMQ job?'),
        a: t('في الـ producer: `propagation.inject(context.active(), carrier)` وتحط الـ carrier في `job.data._trace`. في الـ processor: `const ctx = propagation.extract(ROOT_CONTEXT, job.data._trace)` وتعمل `tracer.startActiveSpan(\'job.process\', {}, ctx, ...)`. كده الـ job span بيبقى child للـ HTTP request اللي عمله.', 'In the producer: `propagation.inject(context.active(), carrier)` and store the carrier in `job.data._trace`. In the processor: `const ctx = propagation.extract(ROOT_CONTEXT, job.data._trace)` and call `tracer.startActiveSpan(\'job.process\', {}, ctx, ...)`. The job span then becomes a child of the HTTP request that enqueued it.'),
        level: 'advanced',
        kind: 'coding',
      },
    ],
    related: ['nestjs-deploy-production', 'nestjs-advanced-logging-swagger', 'nestjs-interceptors', 'nestjs-queues-reliability', 'infra'],
    realWorld: [
      t('Stack شائع ومفتوح: pino + Loki للـ logs، Prometheus + Grafana للـ metrics، OpenTelemetry + Tempo للـ traces.', 'A common open stack: pino + Loki for logs, Prometheus + Grafana for metrics, OpenTelemetry + Tempo for traces.'),
      t('فرق كتير بتحط k6 thresholds في الـ CI على staging عشان أي regression في الأداء يتمسك قبل الـ production.', 'Many teams run k6 thresholds in CI against staging so any performance regression is caught before production.'),
    ],
  },
];

export default lessons;
