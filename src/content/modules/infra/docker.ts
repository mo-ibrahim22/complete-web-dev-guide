import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'infra-docker',
  title: t('Docker والـ Containers', 'Docker and Containers'),
  summary: t(
    'الـ container مش VM صغيرة — دي process معزولة بـ namespaces و cgroups. هنفهم الـ images والـ layers ونكتب Dockerfile إنتاجي لـ Node و PHP.',
    'A container is not a tiny VM — it is an isolated process using namespaces and cgroups. Learn images and layers, and write production Dockerfiles for Node and PHP.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  group: t('الـ Containers', 'Containers'),
  prerequisites: ['infra-servers-linux'],
  objectives: [
    t('تفهم الفرق بين container و VM وإيه اللي بيحصل في الـ kernel', 'Understand containers versus VMs and what happens in the kernel'),
    t('تفهم image و layer و container و registry', 'Understand images, layers, containers and registries'),
    t('تكتب multi-stage Dockerfile صغير وآمن وسريع في الـ build', 'Write a small, secure, cache-friendly multi-stage Dockerfile'),
    t('تتعامل مع الـ volumes والـ networking والـ signals جوه الـ container', 'Handle volumes, networking and signals inside containers'),
  ],
  sections: [
    sec('what', t('الـ Container إيه بالظبط؟', 'What exactly is a container?'), [
      p(
        'بص، المشكلة القديمة: "شغال على جهازي!". السيرفر عليه Node 18 وانت شغال 22، أو مكتبة `libvips` ناقصة. الـ **container** بيحل ده: بتغلف التطبيق مع كل اللي محتاجه (runtime، مكتبات، config) في **image**، والـ image دي بتشتغل بنفس الشكل في أي مكان فيه container runtime.',
        'The classic problem: "it works on my machine!". The server has Node 18 while you use 22, or `libvips` is missing. A **container** solves this: you package the app with everything it needs (runtime, libraries, config) into an **image**, which runs identically anywhere with a container runtime.',
      ),
      p(
        'تقنياً الـ container هو process عادية على الـ host kernel، بس Linux بيديها **namespaces** (تشوف filesystem و PIDs و network خاصين بيها) و **cgroups** (حد أقصى للـ CPU والـ memory). مفيش OS كامل بيشتغل — عشان كده بيقوم في milliseconds وبياخد ذاكرة قليلة.',
        'Technically a container is an ordinary process on the host kernel, but Linux gives it **namespaces** (its own view of filesystem, PIDs and network) and **cgroups** (CPU and memory limits). No full OS boots — which is why it starts in milliseconds with little memory.',
      ),
      diagram(`
        flowchart TB
          subgraph VM["Virtual Machines"]
            H1["Hardware"] --> HV["Hypervisor"] --> G1["Guest OS + App A"]
            HV --> G2["Guest OS + App B"]
          end
          subgraph CT["Containers"]
            H2["Hardware"] --> K["Host OS kernel"] --> R["Container runtime"]
            R --> C1["App A + libs"]
            R --> C2["App B + libs"]
          end
      `, t('الـ VM فيها kernel كامل لكل واحدة؛ الـ containers بيشاركوا kernel واحد.', 'Each VM has its own kernel; containers share one kernel.')),
      table(
        [t('المصطلح', 'Term'), t('المعنى', 'Meaning')],
        ['Image', t('template للقراية بس مبني من layers', 'A read-only template built from layers')],
        ['Layer', t('نتيجة كل instruction في الـ Dockerfile، متكاشة ومتشاركة', 'The result of each Dockerfile instruction, cached and shared')],
        ['Container', t('instance شغالة من image + layer قابلة للكتابة فوقها', 'A running instance of an image plus a writable layer on top')],
        ['Registry', t('مخزن images: Docker Hub، GHCR، ECR', 'An image store: Docker Hub, GHCR, ECR')],
        ['Tag', t('اسم لنسخة: `shop-api:1.4.2` أو `:sha-9f3c1`', 'A version label: `shop-api:1.4.2` or `:sha-9f3c1`')],
      ),
    ]),
    sec('dockerfile-node', t('Dockerfile إنتاجي لـ Node', 'A production Dockerfile for Node'), [
      code('dockerfile', `
        # syntax=docker/dockerfile:1
        FROM node:22-alpine AS deps
        WORKDIR /app
        COPY package.json package-lock.json ./
        RUN npm ci

        FROM deps AS build
        COPY . .
        RUN npm run build && npm prune --omit=dev

        FROM node:22-alpine AS runtime
        ENV NODE_ENV=production
        WORKDIR /app
        COPY --from=build --chown=node:node /app/node_modules ./node_modules
        COPY --from=build --chown=node:node /app/dist ./dist
        COPY --chown=node:node package.json ./
        USER node
        EXPOSE 3000
        HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:3000/health || exit 1
        CMD ["node", "dist/server.js"]
      `, {
        title: t('Multi-stage build', 'Multi-stage build'),
        notes: [
          ['4-5', 'بننسخ ملفات الـ dependencies الأول: لو الكود اتغير بس، الـ layer بتاع `npm ci` بيتاخد من الـ cache.', 'Copy dependency manifests first: if only code changes, the `npm ci` layer comes from cache.'],
          [9, 'بنبني وبعدين نشيل الـ devDependencies.', 'Build, then drop devDependencies.'],
          [11, 'stage جديدة نضيفة: مفيش source code ولا compilers ولا cache بتاع npm.', 'A fresh stage: no source, no compilers, no npm cache.'],
          [17, 'متشغلش كـ root جوه الـ container.', 'Never run as root inside the container.'],
          [20, 'الـ exec form (array) بيخلي node هو PID 1 فيستقبل SIGTERM مباشرة.', 'The exec (array) form makes node PID 1 so it receives SIGTERM directly.'],
        ],
      }),
      code('bash', `
        docker build -t shop-api:1.4.2 .
        docker images shop-api
        docker run -d --name api -p 3000:3000 --env-file .env.prod --memory 512m shop-api:1.4.2
        docker logs -f api
        docker exec -it api sh
        docker stop api
      `, {
        notes: [
          [3, '`-p host:container`، و `--memory` بيحط cgroup limit — لو عداه الـ kernel بيقتل الـ process (exit 137).', '`-p host:container`, and `--memory` sets a cgroup limit — exceed it and the kernel kills the process (exit 137).'],
          [6, '`stop` بيبعت SIGTERM وبيستنى 10 ثواني وبعدين SIGKILL.', '`stop` sends SIGTERM, waits 10 seconds, then SIGKILL.'],
        ],
        output: `REPOSITORY   TAG     IMAGE ID       SIZE
shop-api     1.4.2   4be1c0d2a7f1   148MB`,
      }),
      p(
        'لازم يكون فيه `.dockerignore` فيه `node_modules` و `.git` و `.env` — وإلا الـ build context بيبقى ضخم والأسرار ممكن تدخل الـ image.',
        'You need a `.dockerignore` listing `node_modules`, `.git` and `.env` — otherwise the build context is huge and secrets can leak into the image.',
      ),
    ]),
    sec('dockerfile-php', t('Dockerfile لـ Laravel (PHP-FPM)', 'A Dockerfile for Laravel (PHP-FPM)'), [
      code('dockerfile', `
        FROM composer:2 AS vendor
        WORKDIR /app
        COPY composer.json composer.lock ./
        RUN composer install --no-dev --no-scripts --prefer-dist --no-interaction

        FROM php:8.3-fpm-alpine
        RUN apk add --no-cache icu-dev libzip-dev \\
         && docker-php-ext-install pdo_mysql intl zip opcache bcmath
        COPY docker/opcache.ini /usr/local/etc/php/conf.d/opcache.ini
        WORKDIR /var/www/html
        COPY --from=vendor /app/vendor ./vendor
        COPY . .
        RUN composer dump-autoload --optimize --no-dev 2>/dev/null || true \\
         && chown -R www-data:www-data storage bootstrap/cache
        USER www-data
        CMD ["php-fpm"]
      `, {
        notes: [
          [1, 'stage منفصلة فيها composer — مش محتاجينه في الـ runtime.', 'A separate stage with composer — not needed at runtime.'],
          [8, 'opcache أساسي في الـ production: بيكاش الـ bytecode.', 'opcache is essential in production: it caches compiled bytecode.'],
          [14, 'Laravel بيكتب بس في storage و bootstrap/cache.', 'Laravel only writes to storage and bootstrap/cache.'],
        ],
      }),
      tip(
        'image الـ FPM مش بتتكلم HTTP. محتاج Nginx container جنبها (أو image فيها الاتنين زي FrankenPHP). ده بالظبط اللي هنربطه في [[infra-docker-compose]].',
        'The FPM image does not speak HTTP. You need an Nginx container beside it (or an all-in-one image such as FrankenPHP). That is exactly what we wire up in [[infra-docker-compose]].',
      ),
    ]),
    sec('state-network', t('الـ Data والـ Network والـ Signals', 'Data, networking and signals'), [
      ul(
        ['**الـ container ephemeral**: أي حاجة اتكتبت جواه بتضيع لما يتمسح. الـ uploads تروح S3، والـ DB data تروح **volume**.', '**Containers are ephemeral**: anything written inside is lost when removed. Uploads go to S3; database data goes to a **volume**.'],
        ['**Named volume** (`-v pgdata:/var/lib/postgresql/data`) Docker بيديره؛ **bind mount** (`-v ./src:/app/src`) للـ development بس.', 'A **named volume** (`-v pgdata:/var/lib/postgresql/data`) is managed by Docker; a **bind mount** (`-v ./src:/app/src`) is for development.'],
        ['جوه الـ container `localhost` يعني الـ container نفسه — مش الـ host. استخدم اسم الـ service على user-defined network.', 'Inside a container `localhost` means the container itself — not the host. Use the service name on a user-defined network.'],
        ['التطبيق لازم يسمع على `0.0.0.0` مش `127.0.0.1`، وإلا الـ port mapping مش هيوصله.', 'The app must listen on `0.0.0.0`, not `127.0.0.1`, or port mapping cannot reach it.'],
      ),
      code('javascript', `
        const server = app.listen(3000, '0.0.0.0');

        process.on('SIGTERM', () => {
          console.log('SIGTERM received, draining...');
          server.close(async () => {
            await db.end();
            process.exit(0);
          });
          setTimeout(() => process.exit(1), 9000).unref();
        });
      `, {
        title: t('Graceful shutdown جوه container', 'Graceful shutdown inside a container'),
        notes: [
          [5, '`server.close` يبطل يقبل connections جديدة ويستنى الحالية تخلص.', '`server.close` stops accepting new connections and waits for in-flight ones.'],
          [9, 'safety net قبل الـ SIGKILL اللي بييجي بعد 10 ثواني.', 'A safety net before the SIGKILL that arrives after 10 seconds.'],
        ],
      }),
      warn(
        'لو استخدمت `CMD npm start` الـ shell أو npm هيبقى PID 1 ومش دايماً بيمرر SIGTERM للـ node — فالـ container بيستنى 10 ثواني ويتقتل. استخدم `CMD ["node", ...]` أو `--init`.',
        'With `CMD npm start`, a shell or npm becomes PID 1 and may not forward SIGTERM to node — so the container waits 10 seconds and is killed. Use `CMD ["node", ...]` or `--init`.',
      ),
      mistake(
        'تحط secrets في الـ image بـ `ENV API_KEY=...` أو `COPY .env`. أي حد يقدر يعمل pull للـ image يقدر يقراها بـ `docker history`. الأسرار تتحقن وقت الـ runtime.',
        'Baking secrets into the image with `ENV API_KEY=...` or `COPY .env`. Anyone who can pull the image can read them via `docker history`. Inject secrets at runtime.',
      ),
      best(
        'Tag بالـ git SHA أو semver (مش `latest`)، base images صغيرة ومحدثة، scan بـ `docker scout` أو Trivy في الـ CI، ومتشغلش كـ root.',
        'Tag with the git SHA or semver (not `latest`), use small up-to-date base images, scan with `docker scout` or Trivy in CI, and do not run as root.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه اللي بيعزل الـ container عن باقي الـ processes على نفس الـ host؟', 'What isolates a container from other processes on the same host?'),
      options: [t('Hypervisor', 'A hypervisor'), t('Linux namespaces و cgroups', 'Linux namespaces and cgroups'), t('Guest kernel منفصل', 'A separate guest kernel'), t('Nginx', 'Nginx')],
      answer: 1,
      explanation: t('الـ containers بتشارك الـ kernel؛ العزل من namespaces والحدود من cgroups.', 'Containers share the kernel; isolation comes from namespaces and limits from cgroups.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه بننسخ `package.json` قبل باقي الكود؟', 'Why copy `package.json` before the rest of the code?'),
      options: [t('عشان الـ layer بتاع install يتكاش لو الـ dependencies متغيرتش', 'So the install layer stays cached when dependencies have not changed'), t('npm بيطلب كده', 'npm requires it'), t('عشان الأمان', 'For security'), t('ملهوش فايدة', 'No reason')],
      answer: 0,
      explanation: t('أي تغيير في layer بيلغي الـ cache لكل اللي بعده.', 'Any change to a layer invalidates the cache for every layer after it.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Container خرج بـ exit code 137. الأغلب إيه؟', 'A container exited with code 137. Most likely cause?'),
      options: [t('Syntax error', 'Syntax error'), t('اتقتل بـ SIGKILL — غالباً OOM أو مخلصش بعد SIGTERM', 'Killed by SIGKILL — usually OOM or it ignored SIGTERM'), t('الـ port مشغول', 'Port in use'), t('نجح', 'Success')],
      answer: 1,
      explanation: t('137 = 128 + 9 (SIGKILL).', '137 = 128 + 9 (SIGKILL).'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صغّر image من 1.2GB', 'Shrink a 1.2GB image'),
      difficulty: 'intermediate',
      requirements: [
        t('الـ Dockerfile الحالي: `FROM node:22` ثم `COPY . .` ثم `npm install` ثم `CMD npm start`', 'The current Dockerfile: `FROM node:22`, `COPY . .`, `npm install`, `CMD npm start`'),
        t('حوله لـ multi-stage على alpine، non-root، و exec-form CMD', 'Convert it to multi-stage on alpine, non-root, with an exec-form CMD'),
      ],
      hints: [t('فكر في ترتيب الـ COPY والـ `.dockerignore`.', 'Think about COPY order and `.dockerignore`.')],
      solution: {
        lang: 'dockerfile',
        code: `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
USER node
CMD ["node", "dist/server.js"]`,
      },
      explanation: t('الـ image النهائية فيها بس runtime + prod deps + الـ build output؛ عادة بتنزل لأقل من 200MB.', 'The final image holds only runtime, prod deps and build output; typically under 200MB.'),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين container و VM؟ وامتى تختار VM؟', 'Container versus VM — and when would you pick a VM?'),
      a: t(
        'الـ VM بتعمل virtualize للـ hardware وفيها kernel كامل — عزل أقوى، boot أبطأ، overhead أكبر. الـ container بيشارك kernel الـ host — خفيف وسريع بس العزل أضعف. أختار VM لما أحتاج kernel مختلف، multi-tenant بعزل أمني قوي، أو workloads legacy. عملياً الاتنين مع بعض: containers شغالة جوه VMs في الـ cloud.',
        'A VM virtualizes hardware and runs a full kernel — stronger isolation, slower boot, more overhead. A container shares the host kernel — light and fast but weaker isolation. Choose a VM for a different kernel, hostile multi-tenancy or legacy workloads. In practice both: containers run inside cloud VMs.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('الـ deploy بياخد 2 دقيقة كل مرة عشان `npm ci` بيعيد نفسه. إزاي تحلها؟', 'Each deploy spends two minutes re-running `npm ci`. How do you fix it?'),
      a: t(
        'غالباً `COPY . .` قبل الـ install فأي تغيير في الكود بيكسر الـ cache. انسخ الـ lockfile الأول، استخدم BuildKit cache mount (`RUN --mount=type=cache,target=/root/.npm npm ci`)، وفي الـ CI فعّل layer caching (مثلاً `cache-from: type=gha`).',
        'Usually `COPY . .` comes before install, so any code change busts the cache. Copy the lockfile first, use a BuildKit cache mount (`RUN --mount=type=cache,target=/root/.npm npm ci`), and enable layer caching in CI (e.g. `cache-from: type=gha`).',
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['infra-docker-compose', 'infra-kubernetes', 'infra-nginx-reverse-proxy', 'infra-deploy-node', 'node'],
  realWorld: [
    t('تقريباً كل منصات الـ deploy الحديثة (ECS، Cloud Run، Fly.io، Kubernetes) بتاخد OCI image كوحدة deploy.', 'Nearly every modern deploy platform (ECS, Cloud Run, Fly.io, Kubernetes) takes an OCI image as the deploy unit.'),
    t('Laravel Sail هو Docker Compose جاهز للـ development.', 'Laravel Sail is a ready-made Docker Compose setup for development.'),
  ],
};
export default lesson;
