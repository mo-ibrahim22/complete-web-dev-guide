import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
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
];

export default lessons;
