import { t, p, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'infra-docker-compose',
  title: t('Docker Compose: تشغيل stack كاملة', 'Docker Compose: Running a Whole Stack'),
  summary: t(
    'تطبيق حقيقي = API + DB + Redis + worker + Nginx. Compose بيوصف الـ stack دي في ملف YAML واحد ويشغلها بأمر واحد.',
    'A real app is API + DB + Redis + worker + Nginx. Compose describes that stack in one YAML file and starts it with one command.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('الـ Containers', 'Containers'),
  prerequisites: ['infra-docker'],
  objectives: [
    t('تكتب `compose.yaml` فيه services و networks و volumes', 'Write a `compose.yaml` with services, networks and volumes'),
    t('تستخدم healthchecks و `depends_on` صح', 'Use healthchecks and `depends_on` correctly'),
    t('تفصل إعدادات الـ development عن الـ production بـ override files', 'Separate development and production settings with override files'),
  ],
  sections: [
    sec('why', t('ليه Compose؟', 'Why Compose?'), [
      p(
        'بدل ما تكتب 5 أوامر `docker run` طويلة وتفتكر الـ flags، بتوصف كل حاجة declaratively. كل service بتاخد DNS name باسمها على network مشتركة، فالـ API بيوصل للـ DB على `postgres:5432` — مش localhost.',
        'Instead of five long `docker run` commands with flags to remember, you describe everything declaratively. Each service gets a DNS name on a shared network, so the API reaches the database at `postgres:5432` — not localhost.',
      ),
      diagram(`
        flowchart LR
          U["Browser :8080"] --> N["nginx"]
          N --> A["api - node"]
          A --> P[("postgres + volume")]
          A --> R[("redis")]
          W["worker - same image"] --> R
          W --> P
      `, t('stack نموذجية: worker بيستخدم نفس الـ image بتاعة الـ API بأمر مختلف.', 'A typical stack: the worker reuses the API image with a different command.')),
    ]),
    sec('file', t('ملف compose.yaml كامل', 'A complete compose.yaml'), [
      code('yaml', `
        services:
          api:
            build: .
            image: shop-api:dev
            env_file: .env
            environment:
              DATABASE_URL: postgres://shop:\${DB_PASSWORD}@postgres:5432/shop
              REDIS_URL: redis://redis:6379
            depends_on:
              postgres: { condition: service_healthy }
              redis: { condition: service_started }
            restart: unless-stopped

          worker:
            image: shop-api:dev
            command: ["node", "dist/worker.js"]
            env_file: .env
            depends_on: [api]

          postgres:
            image: postgres:16-alpine
            environment:
              POSTGRES_USER: shop
              POSTGRES_PASSWORD: \${DB_PASSWORD}
            volumes:
              - pgdata:/var/lib/postgresql/data
            healthcheck:
              test: ["CMD-SHELL", "pg_isready -U shop"]
              interval: 5s
              retries: 10

          redis:
            image: redis:7-alpine

          nginx:
            image: nginx:1.27-alpine
            ports: ["8080:80"]
            volumes:
              - ./docker/nginx.conf:/etc/nginx/conf.d/default.conf:ro
            depends_on: [api]

        volumes:
          pgdata:
      `, {
        notes: [
          [7, '`\${DB_PASSWORD}` بيتحل من الـ shell أو من ملف `.env` جنب الـ compose. اسم الـ host هو اسم الـ service.', '`\${DB_PASSWORD}` is interpolated from the shell or the `.env` next to the compose file. The host name is the service name.'],
          ['9-11', 'من غير `service_healthy` الـ API ممكن يقوم قبل ما Postgres يبقى جاهز يقبل connections.', 'Without `service_healthy` the API may start before Postgres accepts connections.'],
          [16, 'نفس الـ image بأمر مختلف: process للـ background jobs.', 'Same image, different command: a background-jobs process.'],
          [26, 'named volume: الداتا بتعيش بعد `docker compose down`.', 'A named volume: data survives `docker compose down`.'],
          [38, 'بس nginx معمول له publish على الـ host؛ الباقي داخلي.', 'Only nginx is published to the host; everything else stays internal.'],
        ],
      }),
      code('bash', `
        docker compose up -d --build
        docker compose ps
        docker compose logs -f api worker
        docker compose exec postgres psql -U shop
        docker compose run --rm api npm run migrate
        docker compose down        # keeps volumes
        docker compose down -v     # deletes volumes too!
      `, {
        notes: [
          [5, '`run --rm` بيشغل أمر one-off (migrations، seed) في container مؤقت.', '`run --rm` runs a one-off command (migrations, seeds) in a temporary container.'],
          [7, '`-v` بيمسح الـ volumes — يعني الداتا كلها.', '`-v` deletes volumes — meaning all data.'],
        ],
      }),
    ]),
    sec('dev-prod', t('Development مقابل Production', 'Development versus production'), [
      p(
        'Compose بيدمج `compose.yaml` مع `compose.override.yaml` أوتوماتيك. حط الأساس في الأول، وإعدادات الـ dev (bind mounts، hot reload، ports للـ DB) في الـ override. للـ production استخدم `-f compose.yaml -f compose.prod.yaml`.',
        'Compose automatically merges `compose.yaml` with `compose.override.yaml`. Put the base in the first file and dev settings (bind mounts, hot reload, DB ports) in the override. For production use `-f compose.yaml -f compose.prod.yaml`.',
      ),
      code('yaml', `
        # compose.override.yaml (dev only)
        services:
          api:
            command: ["npm", "run", "dev"]
            volumes:
              - ./src:/app/src
            ports: ["3000:3000", "9229:9229"]
          postgres:
            ports: ["5432:5432"]
      `, {
        notes: [
          [6, 'bind mount للكود عشان hot reload من غير rebuild.', 'Bind-mount the code for hot reload without rebuilding.'],
          [7, '9229 للـ Node debugger.', '9229 is for the Node debugger.'],
        ],
      }),
      table(
        [t('الموقف', 'Situation'), t('Compose مناسب؟', 'Is Compose a fit?')],
        [t('بيئة development محلية', 'Local development'), t('ممتاز — ده استخدامه الأساسي', 'Excellent — its primary use')],
        [t('CI integration tests', 'CI integration tests'), t('ممتاز: DB و Redis حقيقيين', 'Excellent: real DB and Redis')],
        [t('production على سيرفر واحد', 'Production on one server'), t('مقبول لمشاريع صغيرة', 'Acceptable for small projects')],
        [t('production على كذا سيرفر مع auto-scaling', 'Multi-server production with auto-scaling'), t('لا — استخدم Kubernetes أو ECS', 'No — use Kubernetes or ECS')],
      ),
      mistake(
        'إن `depends_on` العادي بيستنى الـ DB "تبقى جاهزة". لأ — بيستنى الـ container يبدأ بس. لازم healthcheck و `condition: service_healthy`، وبرضه التطبيق لازم يعمل retry للـ connection.',
        'Believing plain `depends_on` waits for the DB to be "ready". It only waits for the container to start. You need a healthcheck with `condition: service_healthy`, and the app should still retry its connection.',
      ),
      tip(
        'لـ Laravel: نفس الفكرة — `app` (php-fpm) و `nginx` و `queue` (`php artisan queue:work`) و `scheduler` (`php artisan schedule:work`) — كلهم من نفس الـ image. شوف [[infra-deploy-php-laravel]].',
        'For Laravel: same idea — `app` (php-fpm), `nginx`, `queue` (`php artisan queue:work`) and `scheduler` (`php artisan schedule:work`) — all from one image. See [[infra-deploy-php-laravel]].',
      ),
      best(
        'متحطش أسرار حقيقية في `compose.yaml` اللي في Git؛ خليها في `.env` متجاهل، وثبت versions الـ images (`postgres:16-alpine` مش `latest`).',
        'Keep real secrets out of the committed `compose.yaml`; use an ignored `.env`, and pin image versions (`postgres:16-alpine`, not `latest`).',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('من جوه الـ api container، إزاي توصل لـ Postgres؟', 'From inside the api container, how do you reach Postgres?'),
      options: ['localhost:5432', 'postgres:5432', '0.0.0.0:5432', t('لازم IP الـ host', 'Must use the host IP')],
      answer: 1,
      explanation: t('Compose بيعمل DNS باسم كل service على الـ network المشتركة.', 'Compose provides DNS by service name on the shared network.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي أمر بيمسح داتا الـ DB؟', 'Which command deletes the database data?'),
      options: ['docker compose stop', 'docker compose down', 'docker compose down -v', 'docker compose restart'],
      answer: 2,
      explanation: t('`-v` بيمسح الـ named volumes.', '`-v` removes named volumes.'),
      difficulty: 'beginner',
    },
    {
      q: t('الـ API بيقع أول ما يقوم بـ ECONNREFUSED للـ DB. الحل الأنسب؟', 'The API crashes at startup with ECONNREFUSED to the DB. Best fix?'),
      options: [t('`sleep 30` في الـ CMD', '`sleep 30` in CMD'), t('healthcheck + `condition: service_healthy` + retry في التطبيق', 'A healthcheck + `condition: service_healthy` + app retry'), t('`restart: no`', '`restart: no`'), t('تشغيلهم في container واحد', 'Run both in one container')],
      answer: 1,
      explanation: t('الـ sleep تخمين؛ الـ healthcheck بيقيس الجاهزية الفعلية.', 'A sleep is a guess; a healthcheck measures actual readiness.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Compose لـ Laravel', 'Compose for Laravel'),
      difficulty: 'intermediate',
      requirements: [
        t('services: app (php-fpm)، nginx، mysql، redis، queue', 'Services: app (php-fpm), nginx, mysql, redis, queue'),
        t('mysql بـ volume و healthcheck', 'mysql with a volume and a healthcheck'),
      ],
      solution: {
        lang: 'yaml',
        code: `services:
  app:
    build: .
    env_file: .env
    depends_on:
      mysql: { condition: service_healthy }
  queue:
    image: laravel-app
    build: .
    command: ["php", "artisan", "queue:work", "--tries=3", "--max-time=3600"]
    env_file: .env
    depends_on: [app, redis]
  nginx:
    image: nginx:1.27-alpine
    ports: ["8080:80"]
    volumes:
      - ./docker/nginx.conf:/etc/nginx/conf.d/default.conf:ro
      - ./public:/var/www/html/public:ro
    depends_on: [app]
  mysql:
    image: mysql:8.4
    environment:
      MYSQL_DATABASE: app
      MYSQL_ROOT_PASSWORD: \${DB_PASSWORD}
    volumes: [mysqldata:/var/lib/mysql]
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "127.0.0.1"]
      interval: 5s
      retries: 10
  redis:
    image: redis:7-alpine
volumes:
  mysqldata:`,
      },
      explanation: t('الـ nginx config بيعمل `fastcgi_pass app:9000`. الـ queue بنفس الـ image و `--max-time` بيعيد تشغيل الـ worker دورياً عشان الـ memory leaks.', 'The nginx config uses `fastcgi_pass app:9000`. The queue shares the image, and `--max-time` recycles the worker periodically to contain memory leaks.'),
    },
  ],
  interview: [
    {
      q: t('امتى Compose يكفي في الـ production وامتى لأ؟', 'When is Compose enough for production, and when not?'),
      a: t(
        'يكفي لسيرفر واحد وحمل متوقع: deploy بسيط بـ `docker compose pull && up -d`. مش كفاية لما تحتاج أكتر من node، self-healing لو السيرفر وقع، rolling updates من غير downtime، auto-scaling — هنا Kubernetes أو ECS أو Nomad.',
        'It suffices for a single server with predictable load: a simple `docker compose pull && up -d` deploy. It falls short when you need multiple nodes, self-healing if a host dies, zero-downtime rolling updates or auto-scaling — that is Kubernetes, ECS or Nomad territory.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('ليه الـ worker في service منفصلة مش جوه container الـ API؟', 'Why is the worker its own service rather than inside the API container?'),
      a: t(
        'مبدأ process واحدة لكل container: تقدر تعمل scale لكل واحد لوحده، crash في الـ worker ميوقعش الـ API، والـ logs والـ resources منفصلة.',
        'One process per container: you can scale each independently, a worker crash does not take down the API, and logs and resources stay separate.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['infra-docker', 'infra-kubernetes', 'infra-deploy-php-laravel', 'testing'],
  realWorld: [
    t('Laravel Sail و أغلب مشاريع open source بيدوا `compose.yaml` عشان أي developer يشغل المشروع في دقيقة.', 'Laravel Sail and most open-source projects ship a `compose.yaml` so any developer can run the project in a minute.'),
    t('GitHub Actions `services:` و Testcontainers بيطبقوا نفس الفكرة للـ integration tests.', 'GitHub Actions `services:` and Testcontainers apply the same idea for integration tests.'),
  ],
};
export default lesson;
