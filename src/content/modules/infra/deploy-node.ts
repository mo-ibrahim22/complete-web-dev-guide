import { t, p, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'infra-deploy-node',
  title: t('Production Deployment لتطبيقات Node.js', 'Production Deployment for Node.js Apps'),
  summary: t(
    'من `npm start` على جهازك لتطبيق Node بيستحمل production: PM2 أو containers، استغلال كل الـ CPU cores، zero-downtime deploys، graceful shutdown، و checklist قبل الـ go-live.',
    'From `npm start` on your laptop to a Node app that survives production: PM2 or containers, using all CPU cores, zero-downtime deploys, graceful shutdown and a go-live checklist.',
  ),
  difficulty: 'advanced',
  minutes: 22,
  group: t('الـ Deployment العملي', 'Practical Deployment'),
  prerequisites: ['infra-nginx-reverse-proxy', 'infra-docker'],
  objectives: [
    t('تختار بين PM2 على VM و containers على platform', 'Choose between PM2 on a VM and containers on a platform'),
    t('تشغل Node على كل الـ cores بـ cluster mode أو replicas', 'Run Node on all cores via cluster mode or replicas'),
    t('تعمل deploy من غير downtime وتعمل rollback بسرعة', 'Deploy with zero downtime and roll back quickly'),
    t('تطبق production checklist: health، limits، security، logs', 'Apply a production checklist: health, limits, security, logs'),
  ],
  sections: [
    sec('options', t('خيارات الـ Deployment', 'Deployment options'), [
      p(
        'Node single-threaded: process واحدة بتستخدم core واحد للـ JavaScript. على سيرفر 4 cores محتاج 4 processes. وكمان لو الـ process وقعت لازم حد يقومها. فيه طريقتين أساسيتين.',
        'Node is single-threaded: one process uses one core for JavaScript. On a 4-core server you need 4 processes. And if a process dies, something must restart it. There are two main approaches.',
      ),
      table(
        [t('الأسلوب', 'Approach'), t('مين بيعمل restart و scale', 'Who restarts and scales'), t('مناسب لـ', 'Fits')],
        [t('PM2 على VM', 'PM2 on a VM'), t('PM2 cluster mode (process لكل core)', 'PM2 cluster mode (a process per core)'), t('سيرفر أو اتنين، فريق صغير', 'One or two servers, small team')],
        [t('systemd + Nginx upstream', 'systemd + Nginx upstream'), t('systemd units متعددة', 'Multiple systemd units'), t('بسيط ومن غير dependencies زيادة', 'Simple, no extra dependencies')],
        [t('Containers (K8s/ECS/Cloud Run)', 'Containers (K8s/ECS/Cloud Run)'), t('الـ orchestrator: process واحدة لكل container و replicas كتير', 'The orchestrator: one process per container, many replicas'), t('scaling أوتوماتيك وفرق أكبر', 'Automatic scaling, larger teams')],
      ),
      warn(
        'متستخدمش PM2 cluster جوه container على Kubernetes. خلي كل container process واحدة واترك الـ scaling للـ orchestrator — وإلا الـ health checks والـ memory limits والـ signals بيتلخبطوا.',
        'Do not run PM2 cluster mode inside a container on Kubernetes. Keep one process per container and let the orchestrator scale — otherwise health checks, memory limits and signals get confused.',
      ),
    ]),
    sec('pm2', t('PM2 على VM', 'PM2 on a VM'), [
      code('javascript', `
        // ecosystem.config.js
        module.exports = {
          apps: [
            {
              name: 'shop-api',
              script: 'dist/server.js',
              cwd: '/srv/shop/current',
              instances: 'max',
              exec_mode: 'cluster',
              max_memory_restart: '400M',
              kill_timeout: 10000,
              wait_ready: true,
              listen_timeout: 8000,
              env: { NODE_ENV: 'production', PORT: 3000 },
            },
            {
              name: 'shop-worker',
              script: 'dist/worker.js',
              cwd: '/srv/shop/current',
              instances: 2,
              exec_mode: 'fork',
            },
          ],
        };
      `, {
        notes: [
          ['8-9', 'process لكل core وكلهم بيشاركوا نفس الـ port عن طريق Node cluster module.', 'One process per core, all sharing one port via the Node cluster module.'],
          [10, 'لو الذاكرة عدت 400MB (leak) يعمل restart للـ process دي بس.', 'If memory exceeds 400MB (a leak), restart just that process.'],
          [11, 'وقت للـ graceful shutdown قبل SIGKILL.', 'Time for graceful shutdown before SIGKILL.'],
          [12, 'PM2 يستنى `process.send(\'ready\')` قبل ما يعتبر الـ instance جاهزة.', 'PM2 waits for `process.send(\'ready\')` before considering the instance up.'],
          [21, 'الـ worker في fork mode — مش محتاج يشارك port.', 'The worker runs in fork mode — it shares no port.'],
        ],
      }),
      code('bash', `
        pm2 start ecosystem.config.js
        pm2 reload shop-api        # zero-downtime: one instance at a time
        pm2 logs shop-api --lines 100
        pm2 monit
        pm2 startup systemd && pm2 save
      `, {
        notes: [
          [2, '`reload` بيعيد تشغيل instance ورا التانية، فدايماً فيه حد بيخدم. `restart` بيقفل الكل مرة واحدة.', '`reload` restarts instances one by one so someone always serves. `restart` stops them all at once.'],
          [5, 'يخلي PM2 يقوم مع الـ boot ويرجع نفس الـ processes.', 'Makes PM2 start on boot and restore the same processes.'],
        ],
      }),
    ]),
    sec('zero-downtime', t('Zero-downtime deploy و rollback', 'Zero-downtime deploys and rollback'), [
      p(
        'على VM: النمط الكلاسيكي **releases + symlink**. كل deploy في folder جديد، تبني فيه، وبعدين تحول الـ symlink `current` وتعمل reload. الـ rollback = ترجع الـ symlink للـ release اللي قبله.',
        'On a VM the classic pattern is **releases + symlink**. Each deploy goes into a new folder where you build, then you switch the `current` symlink and reload. Rollback = point the symlink back to the previous release.',
      ),
      code('bash', `
        #!/usr/bin/env bash
        set -euo pipefail
        APP=/srv/shop
        REL=$APP/releases/$(date +%Y%m%d%H%M%S)

        git clone --depth 1 --branch main git@github.com:acme/shop.git "$REL"
        cd "$REL"
        npm ci && npm run build && npm prune --omit=dev
        ln -sfn /etc/shop/.env "$REL/.env"
        npm run migrate

        ln -sfn "$REL" $APP/current
        pm2 reload ecosystem.config.js --update-env
        curl -fsS http://127.0.0.1:3000/health

        ls -1dt $APP/releases/* | tail -n +6 | xargs rm -rf
      `, {
        title: t('سكريبت deploy بسيط', 'A simple deploy script'),
        notes: [
          [2, 'وقف السكريبت عند أول error — متكملش deploy نصه مكسور.', 'Stop on the first error — never continue a half-broken deploy.'],
          [9, 'الـ `.env` برة الـ release ومتشارك.', 'The `.env` lives outside the release and is shared.'],
          [10, 'الـ migrations لازم تكون متوافقة مع الكود القديم والجديد (expand/contract).', 'Migrations must be compatible with both old and new code (expand/contract).'],
          [12, '`ln -sfn` تبديل ذري تقريباً للـ symlink.', '`ln -sfn` swaps the symlink almost atomically.'],
          [16, 'احتفظ بآخر 5 releases للـ rollback.', 'Keep the last five releases for rollback.'],
        ],
      }),
      diagram(`
        sequenceDiagram
          participant LB as Nginx / LB
          participant A as instance A (old)
          participant B as instance B (old)
          Note over A: reload A - SIGTERM, drain
          LB->>B: traffic continues
          Note over A: A' new code starts, sends ready
          LB->>A: traffic to A'
          Note over B: reload B - SIGTERM, drain
          LB->>A: traffic continues
          Note over B: B' ready
      `, t('rolling reload: دايماً فيه instance بتخدم.', 'Rolling reload: an instance is always serving.')),
      mistake(
        'migration بتعمل `DROP COLUMN` أو rename في نفس الـ deploy اللي الكود الجديد بيبطل يستخدم العمود فيه. أثناء الـ rolling الـ instances القديمة لسه شغالة وهتقع. اعملها على مرحلتين: deploy كود ميستخدمش العمود، وبعدين migration تمسحه.',
        'A migration that drops or renames a column in the same deploy where new code stops using it. During the rollout old instances still run and will crash. Do it in two phases: deploy code that ignores the column, then a later migration drops it.',
      ),
    ]),
    sec('checklist', t('Production checklist', 'Production checklist'), [
      ol(
        ['`NODE_ENV=production` (Express بيكاش الـ views ويقلل الـ error details).', '`NODE_ENV=production` (Express caches views and hides error details).'],
        ['Graceful shutdown على SIGTERM: `server.close()`، اقفل الـ DB pool والـ queue consumers.', 'Graceful shutdown on SIGTERM: `server.close()`, close the DB pool and queue consumers.'],
        ['`/health` (liveness رخيص) و `/ready` (بيفحص الـ dependencies).', '`/health` (cheap liveness) and `/ready` (checks dependencies).'],
        ['Handlers لـ `unhandledRejection` و `uncaughtException`: اعمل log واخرج — الـ supervisor هيقومك.', 'Handlers for `unhandledRejection` and `uncaughtException`: log and exit — the supervisor restarts you.'],
        ['Timeouts: `server.headersTimeout`/`requestTimeout`، وtimeouts على كل outbound call.', 'Timeouts: `server.headersTimeout`/`requestTimeout`, and timeouts on every outbound call.'],
        ['Security: `helmet`، rate limiting، `trust proxy` صح، `npm audit` في الـ CI، non-root.', 'Security: `helmet`, rate limiting, correct `trust proxy`, `npm audit` in CI, non-root.'],
        ['Structured logs على stdout + metrics + tracing ([[infra-observability]]).', 'Structured logs to stdout + metrics + tracing ([[infra-observability]]).'],
        ['Stateless: sessions و uploads و cache برة الـ process (Redis، S3).', 'Stateless: sessions, uploads and cache outside the process (Redis, S3).'],
      ),
      code('javascript', `
        process.on('unhandledRejection', (reason) => {
          logger.fatal({ reason }, 'unhandledRejection');
          process.exit(1);
        });

        const server = app.listen(env.PORT, () => process.send?.('ready'));
        server.keepAliveTimeout = 65_000;
        server.headersTimeout = 66_000;
      `, {
        notes: [
          [4, 'الـ state بعد rejection مش متعالج ممكن يكون فاسد — الأأمن الخروج والـ restart.', 'State after an unhandled rejection may be corrupt — exiting and restarting is safest.'],
          [6, 'إشارة `ready` لـ PM2 مع `wait_ready`.', 'The `ready` signal for PM2 with `wait_ready`.'],
          ['7-8', 'لازم يكونوا أكبر من idle timeout بتاع الـ load balancer (AWS ALB = 60s) وإلا هتشوف 502 متقطعة.', 'Must exceed the load balancer idle timeout (AWS ALB = 60s), or you get intermittent 502s.'],
        ],
      }),
      tip(
        'الـ CPU-heavy work (صور، PDF، تشفير كبير) بيوقف الـ event loop لكل المستخدمين. ابعته لـ worker_threads أو queue منفصلة.',
        'CPU-heavy work (images, PDFs, heavy crypto) blocks the event loop for all users. Offload it to worker_threads or a separate queue.',
      ),
      best(
        'ابدأ بأبسط حاجة تحقق الـ checklist: Docker image + managed platform. الـ PM2 ممتاز على VM واحدة، بس متخترعش orchestrator بنفسك.',
        'Start with the simplest thing that satisfies the checklist: a Docker image on a managed platform. PM2 is great on a single VM, but do not build your own orchestrator.',
      ),
      ul(
        ['Serverless (Lambda/Vercel functions) مناسب لـ traffic متقطع؛ خلي بالك من الـ cold starts وحدود الـ DB connections (استخدم pooler زي RDS Proxy).', 'Serverless (Lambda/Vercel functions) suits spiky traffic; watch cold starts and DB connection limits (use a pooler such as RDS Proxy).'],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الفرق بين `pm2 reload` و `pm2 restart`؟', 'Difference between `pm2 reload` and `pm2 restart`?'),
      options: [t('مفيش', 'None'), t('reload بيعيد التشغيل instance ورا التانية من غير downtime', 'reload restarts instances one by one without downtime'), t('restart أسرع وآمن', 'restart is faster and safe'), t('reload بيمسح الـ logs', 'reload clears logs')],
      answer: 1,
      explanation: t('restart بيوقف كله مع بعض.', 'restart stops everything at once.'),
      difficulty: 'beginner',
    },
    {
      q: t('502 متقطعة ورا AWS ALB مع Node. السبب الشائع؟', 'Intermittent 502s behind an AWS ALB with Node. Common cause?'),
      options: [t('الـ CPU', 'CPU'), t('`keepAliveTimeout` في Node أقل من idle timeout بتاع الـ ALB', 'Node\'s `keepAliveTimeout` is shorter than the ALB idle timeout'), t('الـ DNS', 'DNS'), t('الـ gzip', 'gzip')],
      answer: 1,
      explanation: t('Node بيقفل الـ connection والـ ALB لسه فاكرها مفتوحة فيبعت عليها.', 'Node closes the connection while the ALB still believes it is open and sends on it.'),
      difficulty: 'advanced',
    },
    {
      q: t('ليه نخرج من الـ process بعد `uncaughtException`؟', 'Why exit after an `uncaughtException`?'),
      options: [t('عشان الـ logs', 'For logs'), t('الـ state ممكن يكون فاسد؛ الـ restart النضيف أأمن', 'State may be corrupt; a clean restart is safer'), t('Node بيطلب كده', 'Node requires it'), t('للأداء', 'Performance')],
      answer: 1,
      explanation: t('الـ supervisor (PM2/K8s) هيقوم process جديدة.', 'The supervisor (PM2/K8s) starts a fresh process.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Health و readiness endpoints', 'Health and readiness endpoints'),
      difficulty: 'intermediate',
      requirements: [
        t('`/health` يرجع 200 دايماً لو الـ event loop شغال', '`/health` returns 200 whenever the event loop runs'),
        t('`/ready` يفحص Postgres و Redis بـ timeout 1 ثانية ويرجع 503 لو فيه مشكلة أو لو بنعمل shutdown', '`/ready` checks Postgres and Redis with a 1s timeout, returning 503 on failure or during shutdown'),
      ],
      solution: {
        lang: 'typescript',
        code: `let shuttingDown = false;

app.get('/health', (_req, res) => res.json({ ok: true }));

app.get('/ready', async (_req, res) => {
  if (shuttingDown) return res.status(503).json({ ready: false, reason: 'shutting_down' });
  const withTimeout = <T>(p: Promise<T>) =>
    Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), 1000))]);
  try {
    await Promise.all([withTimeout(db.query('SELECT 1')), withTimeout(redis.ping())]);
    res.json({ ready: true });
  } catch (err) {
    res.status(503).json({ ready: false, reason: (err as Error).message });
  }
});

process.on('SIGTERM', () => {
  shuttingDown = true;
  setTimeout(() => server.close(() => process.exit(0)), 5000);
});`,
      },
      explanation: t('أول ما SIGTERM توصل الـ readiness بتفشل فالـ load balancer يبطل يبعت، وبعد 5 ثواني نقفل الـ server بعد ما الـ traffic يكون اتحول.', 'On SIGTERM readiness fails so the load balancer stops sending; after five seconds we close the server once traffic has moved.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تشغل تطبيق Node يستغل 8 cores؟', 'How do you make a Node app use 8 cores?'),
      a: t(
        'process لكل core: PM2/Node cluster على VM، أو 8 replicas (container لكل واحدة) ورا load balancer. ولازم التطبيق stateless عشان أي request يروح لأي process. للشغل الـ CPU-bound جوه request، worker_threads.',
        'One process per core: PM2/Node cluster on a VM, or eight replicas (one container each) behind a load balancer. The app must be stateless so any request can hit any process. For CPU-bound work inside a request, use worker_threads.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('Deploy جديد رفع الـ error rate لـ 5%. اشرح الخطوات.', 'A new deploy raised the error rate to 5%. Walk through your steps.'),
      a: t(
        'أولاً rollback (symlink أو `kubectl rollout undo`) لأن استعادة الخدمة أهم. بعدين أقارن logs و traces قبل/بعد، أشوف الـ diff والـ migrations. أكتب postmortem وأضيف test أو canary + auto-rollback على الـ error rate عشان متتكررش.',
        'First roll back (symlink or `kubectl rollout undo`) because restoring service comes first. Then compare logs and traces before/after, review the diff and migrations. Write a postmortem and add a test or canary with auto-rollback on error rate so it does not recur.',
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['infra-nginx-reverse-proxy', 'infra-docker', 'infra-cicd', 'infra-observability', 'node', 'express'],
  realWorld: [
    t('Netflix و PayPal بيشغلوا Node في production على آلاف الـ instances كـ containers.', 'Netflix and PayPal run Node in production on thousands of container instances.'),
    t('Capistrano و Deployer و Envoyer كلهم بيستخدموا نمط releases + symlink.', 'Capistrano, Deployer and Envoyer all use the releases + symlink pattern.'),
  ],
};
export default lesson;
