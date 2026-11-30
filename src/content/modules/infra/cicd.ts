import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'infra-cicd',
  title: t('CI/CD بـ GitHub Actions وإدارة الـ Environments', 'CI/CD with GitHub Actions and Environment Configuration'),
  summary: t(
    'كل push يتعمله test و build و deploy أوتوماتيك، والـ config والأسرار بتتحقن حسب البيئة. هنبني pipeline كامل ونفهم الـ 12-factor config وأساسيات الـ cloud.',
    'Every push is tested, built and deployed automatically, while config and secrets are injected per environment. Build a full pipeline and learn 12-factor config and cloud basics.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('التسليم والتشغيل', 'Delivery and Operations'),
  prerequisites: ['infra-docker'],
  objectives: [
    t('تفرق بين Continuous Integration و Delivery و Deployment', 'Distinguish Continuous Integration, Delivery and Deployment'),
    t('تكتب GitHub Actions workflow: lint، test مع DB، build image، deploy', 'Write a GitHub Actions workflow: lint, test with a DB, build an image, deploy'),
    t('تدير الـ config والـ secrets لكل environment بشكل آمن', 'Manage config and secrets per environment safely'),
    t('تفهم الـ building blocks الأساسية في أي cloud', 'Understand the core building blocks of any cloud'),
  ],
  sections: [
    sec('what', t('CI و CD يعني إيه؟', 'What are CI and CD?'), [
      p(
        'بص، **CI** = كل developer بيدمج في الـ main كتير، وكل push بيشغل tests و lint أوتوماتيك — فالمشاكل بتتكشف في دقايق مش قبل الـ release بيوم. **Continuous Delivery** = الكود دايماً جاهز للـ deploy بزرار. **Continuous Deployment** = كل حاجة بتعدي الـ pipeline بتنزل production لوحدها.',
        '**CI** means developers merge into main frequently and every push runs tests and lint automatically — problems surface in minutes, not the day before release. **Continuous Delivery** means code is always deployable at the push of a button. **Continuous Deployment** means everything that passes the pipeline goes to production automatically.',
      ),
      diagram(`
        flowchart LR
          PR["Pull request"] --> L["Lint + typecheck"]
          L --> T["Unit + integration tests"]
          T --> B["Build image sha-xxxx"]
          B --> R[("Registry")]
          R --> S["Deploy staging"]
          S --> E2E["Smoke / E2E"]
          E2E --> A{"Approval?"}
          A --> P["Deploy production"]
      `, t('نفس الـ image اللي اتختبرت هي اللي بتوصل production — build once, deploy many.', 'The same tested image reaches production — build once, deploy many.')),
    ]),
    sec('workflow', t('Workflow كامل', 'A complete workflow'), [
      code('yaml', `
        # .github/workflows/ci.yml
        name: ci
        on:
          pull_request:
          push:
            branches: [main]

        concurrency:
          group: ci-\${{ github.ref }}
          cancel-in-progress: true

        jobs:
          test:
            runs-on: ubuntu-latest
            services:
              postgres:
                image: postgres:16-alpine
                env: { POSTGRES_PASSWORD: test }
                ports: ["5432:5432"]
                options: >-
                  --health-cmd "pg_isready" --health-interval 5s --health-retries 10
            steps:
              - uses: actions/checkout@v4
              - uses: actions/setup-node@v4
                with: { node-version: 22, cache: npm }
              - run: npm ci
              - run: npm run lint && npm run typecheck
              - run: npm test -- --coverage
                env:
                  DATABASE_URL: postgres://postgres:test@localhost:5432/postgres

          image:
            needs: test
            if: github.ref == 'refs/heads/main'
            runs-on: ubuntu-latest
            permissions: { contents: read, packages: write }
            steps:
              - uses: actions/checkout@v4
              - uses: docker/login-action@v3
                with:
                  registry: ghcr.io
                  username: \${{ github.actor }}
                  password: \${{ secrets.GITHUB_TOKEN }}
              - uses: docker/build-push-action@v6
                with:
                  push: true
                  tags: ghcr.io/\${{ github.repository }}:sha-\${{ github.sha }}
                  cache-from: type=gha
                  cache-to: type=gha,mode=max

          deploy:
            needs: image
            runs-on: ubuntu-latest
            environment: production
            steps:
              - run: ./scripts/deploy.sh sha-\${{ github.sha }}
                env:
                  DEPLOY_TOKEN: \${{ secrets.DEPLOY_TOKEN }}
      `, {
        notes: [
          ['8-10', 'لو عملت push جديد على نفس الـ branch، الـ run القديم بيتلغي — توفير وقت وفلوس.', 'A new push to the same branch cancels the old run — saves time and money.'],
          ['15-21', 'Postgres حقيقي للـ integration tests، بنفس فكرة Compose.', 'A real Postgres for integration tests, the same idea as Compose.'],
          [25, '`cache: npm` بيكاش الـ npm cache بين الـ runs.', '`cache: npm` caches the npm cache across runs.'],
          [34, 'الـ image بتتبني بس على main وبعد ما الـ tests تعدي.', 'The image is built only on main and after tests pass.'],
          [36, 'least privilege: الـ token يقدر يكتب packages بس.', 'Least privilege: the token may only write packages.'],
          [47, 'tag بالـ commit SHA: كل image مربوطة بكود معين.', 'Tagged by commit SHA: every image maps to exact code.'],
          [54, '`environment: production` يقدر يطلب approval من reviewer ويحمي الأسرار بتاعته.', '`environment: production` can require reviewer approval and scopes its secrets.'],
        ],
      }),
      warn(
        'في YAML بتاع GitHub Actions الـ `\${{ ... }}` بيتحل قبل الـ shell. متحطش input جاي من user (زي `github.event.pull_request.title`) جوه `run:` مباشرة — ده script injection. مرره كـ env variable.',
        'In GitHub Actions YAML, `\${{ ... }}` is expanded before the shell runs. Never put user-controlled input (like `github.event.pull_request.title`) directly inside `run:` — that is script injection. Pass it via an env variable.',
      ),
    ]),
    sec('config', t('الـ Configuration والـ Secrets', 'Configuration and secrets'), [
      p(
        'قاعدة **12-factor**: الـ config اللي بيختلف بين البيئات (DB URL، API keys، feature flags) يتقرا من **environment variables** — مش مكتوب في الكود. نفس الـ image تشتغل في staging و production بـ env مختلف.',
        'The **12-factor** rule: config that varies between environments (DB URL, API keys, feature flags) is read from **environment variables** — never hard-coded. The same image runs in staging and production with different env.',
      ),
      code('typescript', `
        import { z } from 'zod';

        const Env = z.object({
          NODE_ENV: z.enum(['development', 'test', 'production']),
          PORT: z.coerce.number().default(3000),
          DATABASE_URL: z.string().url(),
          REDIS_URL: z.string().url(),
          JWT_SECRET: z.string().min(32),
        });

        export const env = Env.parse(process.env);
      `, {
        title: t('تحقق من الـ env وقت الـ startup', 'Validate env at startup'),
        notes: [
          [9, 'secret قصير = خطأ واضح أول ما التطبيق يقوم.', 'A short secret fails loudly at startup.'],
          [12, 'fail fast: الأحسن التطبيق يرفض يقوم من إنه يقع بعد ساعة عند أول استخدام.', 'Fail fast: better to refuse to start than to crash an hour later on first use.'],
        ],
        output: `ZodError: DATABASE_URL: Required`,
      }),
      table(
        [t('المكان', 'Where'), t('مناسب لـ', 'Good for'), t('ملاحظات', 'Notes')],
        [t('`.env` محلي (في .gitignore)', 'Local `.env` (gitignored)'), t('development', 'Development'), t('`.env.example` بس اللي في Git', 'Only `.env.example` is committed')],
        ['GitHub Environments secrets', t('أسرار الـ CI/CD', 'CI/CD secrets'), t('مخفية في الـ logs، ممكن تحتاج approval', 'Masked in logs, can require approval')],
        ['AWS Secrets Manager / Vault / Doppler', t('أسرار الـ runtime في production', 'Runtime secrets in production'), t('rotation و audit log', 'Rotation and audit log')],
        ['Kubernetes Secret', t('حقن في الـ pods', 'Injection into pods'), t('base64 مش تشفير — فعل encryption at rest', 'base64 is not encryption — enable encryption at rest')],
      ),
      mistake(
        'commit لـ `.env` فيه keys حقيقية ولو لثانية. الـ bots بتعمل scan لـ GitHub في دقايق. لو حصل: اعمل **rotate** للـ key فوراً — مسح الـ commit مش كفاية.',
        'Committing a `.env` with real keys, even briefly. Bots scan GitHub within minutes. If it happens: **rotate** the key immediately — deleting the commit is not enough.',
      ),
      tip(
        'في Laravel: `php artisan config:cache` بيقرا الـ `.env` مرة وقت الـ deploy. بعدها `env()` بترجع null برة ملفات `config/` — استخدم `config()` في الكود دايماً.',
        'In Laravel: `php artisan config:cache` reads `.env` once at deploy time. Afterwards `env()` returns null outside `config/` files — always use `config()` in code.',
      ),
    ]),
    sec('cloud', t('أساسيات الـ Cloud', 'Cloud fundamentals'), [
      p(
        'كل cloud (AWS، GCP، Azure) بيبيعلك نفس الـ building blocks بأسماء مختلفة. لو فهمت الطبقات دي تقدر تقرا أي architecture diagram.',
        'Every cloud (AWS, GCP, Azure) sells the same building blocks under different names. Understand these layers and you can read any architecture diagram.',
      ),
      table(
        [t('الفئة', 'Category'), 'AWS', 'GCP', t('بتستخدمه لـ', 'Used for')],
        ['Compute (VM)', 'EC2', 'Compute Engine', t('سيرفرات كاملة', 'Full servers')],
        ['Containers', 'ECS / EKS / Fargate', 'Cloud Run / GKE', t('تشغيل images', 'Running images')],
        ['Functions', 'Lambda', 'Cloud Functions', t('event-driven قصير', 'Short event-driven code')],
        ['Object storage', 'S3', 'Cloud Storage', t('uploads، backups، static', 'Uploads, backups, static assets')],
        ['Managed DB', 'RDS / Aurora', 'Cloud SQL', t('Postgres/MySQL من غير ما تديره', 'Postgres/MySQL without operating it')],
        ['Cache / Queue', 'ElastiCache / SQS', 'Memorystore / Pub/Sub', t('Redis و messaging', 'Redis and messaging')],
        ['Network', 'VPC, ALB, Route 53, CloudFront', 'VPC, Cloud LB, Cloud DNS, Cloud CDN', t('عزل، توزيع، DNS، CDN', 'Isolation, balancing, DNS, CDN')],
      ),
      ul(
        ['**Regions و Availability Zones**: الـ AZ = data center منفصل في نفس الـ region. وزّع على 2-3 AZs عشان تعيش لو واحد وقع.', '**Regions and Availability Zones**: an AZ is a separate data center within a region. Spread across 2-3 AZs to survive one failing.'],
        ['**Shared responsibility**: الـ provider مسؤول عن الـ hardware؛ انت مسؤول عن الـ config والـ IAM والـ patches بتاعتك.', '**Shared responsibility**: the provider secures the hardware; you own your config, IAM and patches.'],
        ['**Infrastructure as Code** (Terraform، Pulumi، CDK): الـ infrastructure في Git وتتعمل review زي الكود.', '**Infrastructure as Code** (Terraform, Pulumi, CDK): infrastructure lives in Git and is reviewed like code.'],
        ['**Vertical scaling** = instance أكبر (سهل بس ليه سقف). **Horizontal** = instances أكتر ورا load balancer — شوف [[scalability-scaling]].', '**Vertical scaling** = a bigger instance (easy but capped). **Horizontal** = more instances behind a load balancer — see [[scalability-scaling]].'],
      ),
      best(
        'استخدم OIDC بين GitHub Actions والـ cloud بدل access keys طويلة العمر، وخلي كل environment في account/project منفصل.',
        'Use OIDC between GitHub Actions and the cloud instead of long-lived access keys, and keep each environment in a separate account/project.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الفرق بين Continuous Delivery و Continuous Deployment؟', 'Continuous Delivery versus Continuous Deployment?'),
      options: [t('مفيش فرق', 'None'), t('الـ Delivery محتاج قرار/زرار للـ production؛ الـ Deployment أوتوماتيك بالكامل', 'Delivery needs a decision/button for production; Deployment is fully automatic'), t('الـ Deployment مفيهوش tests', 'Deployment skips tests'), t('الـ Delivery للـ frontend بس', 'Delivery is frontend-only')],
      answer: 1,
      explanation: t('الاتنين بيعتمدوا على pipeline موثوق؛ الفرق في خطوة الـ release.', 'Both rely on a trusted pipeline; the difference is the release step.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه بنعمل tag للـ image بالـ commit SHA؟', 'Why tag images with the commit SHA?'),
      options: [t('أقصر', 'Shorter'), t('كل image مربوطة بكود معين فالـ rollback والـ debugging دقيقين', 'Each image maps to exact code, making rollback and debugging precise'), t('الـ registry بيطلب كده', 'Registries require it'), t('أسرع في الـ pull', 'Faster pulls')],
      answer: 1,
      explanation: t('`latest` بيتغير وماتعرفش انت شغال إيه.', '`latest` moves and you cannot tell what is running.'),
      difficulty: 'beginner',
    },
    {
      q: t('اتعمل commit لـ AWS key بالغلط واتمسح بعد 5 دقايق. تعمل إيه؟', 'An AWS key was committed and removed 5 minutes later. What now?'),
      options: [t('ولا حاجة، اتمسح', 'Nothing, it is gone'), t('rotate/revoke للـ key فوراً وتراجع الـ CloudTrail', 'Rotate/revoke the key immediately and review CloudTrail'), t('force push', 'Force push'), t('تخلي الـ repo private', 'Make the repo private')],
      answer: 1,
      explanation: t('افترض إن الـ key اتسرق — الـ history والـ forks والـ bots موجودين.', 'Assume it leaked — history, forks and bots exist.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Pipeline لتطبيق Laravel', 'A pipeline for a Laravel app'),
      difficulty: 'intermediate',
      requirements: [
        t('على كل PR: composer install، Pint، PHPStan، و Pest/PHPUnit مع MySQL', 'On every PR: composer install, Pint, PHPStan and Pest/PHPUnit with MySQL'),
        t('cache للـ composer', 'Cache composer'),
      ],
      solution: {
        lang: 'yaml',
        code: `name: laravel-ci
on: [pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      mysql:
        image: mysql:8.4
        env: { MYSQL_ROOT_PASSWORD: root, MYSQL_DATABASE: testing }
        ports: ["3306:3306"]
        options: --health-cmd="mysqladmin ping" --health-interval=5s --health-retries=10
    steps:
      - uses: actions/checkout@v4
      - uses: shivammathur/setup-php@v2
        with: { php-version: '8.3', extensions: 'pdo_mysql, intl', coverage: none }
      - uses: actions/cache@v4
        with:
          path: vendor
          key: composer-\${{ hashFiles('composer.lock') }}
      - run: composer install --no-interaction --prefer-dist
      - run: cp .env.example .env && php artisan key:generate
      - run: vendor/bin/pint --test
      - run: vendor/bin/phpstan analyse
      - run: php artisan test
        env:
          DB_CONNECTION: mysql
          DB_HOST: 127.0.0.1
          DB_DATABASE: testing
          DB_USERNAME: root
          DB_PASSWORD: root`,
      },
      explanation: t('الـ cache key مربوط بـ `composer.lock` فبيتجدد بس لما الـ dependencies تتغير.', 'The cache key is tied to `composer.lock`, so it refreshes only when dependencies change.'),
    },
  ],
  interview: [
    {
      q: t('صمم pipeline لـ API بحيث مفيش كود مكسور يوصل production.', 'Design a pipeline so broken code never reaches production.'),
      a: t(
        'Branch protection: PR لازم يعدي checks + review. CI: lint، typecheck، unit، integration مع DB حقيقية. Build image مرة واحدة بالـ SHA، scan للـ vulnerabilities. Deploy لـ staging أوتوماتيك + smoke tests. Production: نفس الـ image بـ approval، rolling أو canary، مراقبة الـ error rate، و rollback أوتوماتيك لو زاد. الـ migrations backward-compatible (expand/contract).',
        'Branch protection: PRs must pass checks and review. CI: lint, typecheck, unit and integration tests with a real DB. Build the image once by SHA and scan it. Auto-deploy to staging plus smoke tests. Production: the same image after approval, rolling or canary, watch the error rate, and auto-rollback if it rises. Migrations are backward-compatible (expand/contract).',
      ),
      level: 'mid',
      kind: 'system-design',
    },
    {
      q: t('ليه الـ config في environment variables مش في ملفات جوه الكود؟', 'Why keep config in environment variables rather than files in the code?'),
      a: t(
        'عشان نفس الـ artifact يشتغل في أي بيئة، والأسرار متدخلش Git، وتغيير config مش محتاج build جديد. env vars مدعومة في كل platform (systemd، Docker، K8s، PaaS).',
        'So one artifact runs in any environment, secrets stay out of Git, and config changes need no rebuild. Env vars are supported by every platform (systemd, Docker, K8s, PaaS).',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['infra-docker', 'infra-kubernetes', 'infra-deploy-node', 'testing', 'git'],
  realWorld: [
    t('شركات زي Etsy و GitHub بتعمل deploy لـ production عشرات المرات في اليوم بفضل pipelines زي دي.', 'Companies like Etsy and GitHub deploy to production dozens of times a day thanks to pipelines like this.'),
    t('حادثة مشهورة: keys اتسربت في repos عامة واتعمل بيها mining بآلاف الدولارات في ساعات.', 'A well-known pattern: keys leaked in public repos were used for crypto mining worth thousands of dollars within hours.'),
  ],
};
export default lesson;
