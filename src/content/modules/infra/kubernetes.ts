import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'infra-kubernetes',
  title: t('أساسيات Kubernetes', 'Kubernetes Fundamentals'),
  summary: t(
    'Kubernetes بيشغل الـ containers بتاعتك على cluster من السيرفرات وبيصلح نفسه لوحده: لو pod وقع بيقوم غيره، ولو الحمل زاد بيعمل scale. هنفهم Pod و Deployment و Service و Ingress و probes.',
    'Kubernetes runs your containers across a cluster and heals itself: if a pod dies another starts, and if load grows it scales. Learn Pods, Deployments, Services, Ingress and probes.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: t('الـ Containers', 'Containers'),
  prerequisites: ['infra-docker-compose'],
  objectives: [
    t('تفهم فكرة الـ desired state والـ reconciliation loop', 'Understand desired state and the reconciliation loop'),
    t('تكتب Deployment و Service و Ingress لتطبيق API', 'Write a Deployment, Service and Ingress for an API'),
    t('تفرق بين liveness و readiness و startup probes', 'Distinguish liveness, readiness and startup probes'),
    t('تستخدم ConfigMap و Secret و HPA و rolling updates', 'Use ConfigMaps, Secrets, HPA and rolling updates'),
  ],
  sections: [
    sec('idea', t('الفكرة: Desired State', 'The idea: desired state'), [
      p(
        'في Compose انت بتقول "شغل الحاجات دي". في Kubernetes انت بتقول "عايز 3 نسخ من الـ API دايماً شغالة" — وفيه **controllers** بتقارن الحالة الفعلية بالمطلوبة كل شوية وتصلح الفرق. node وقعت؟ الـ pods بتاعتها بتتعمل على nodes تانية. ده اسمه **reconciliation loop**.',
        'In Compose you say "run these things". In Kubernetes you say "I want three API replicas running at all times" — and **controllers** continuously compare actual to desired state and fix the difference. A node died? Its pods are recreated on other nodes. That is the **reconciliation loop**.',
      ),
      diagram(`
        flowchart TB
          subgraph CP["Control plane"]
            API["kube-apiserver"] --- ETCD[("etcd")]
            API --- SCH["scheduler"]
            API --- CM["controller-manager"]
          end
          subgraph N1["Worker node 1"]
            K1["kubelet"] --> P1["Pod: api"]
            K1 --> P2["Pod: api"]
          end
          subgraph N2["Worker node 2"]
            K2["kubelet"] --> P3["Pod: api"]
            K2 --> P4["Pod: worker"]
          end
          DEV["kubectl apply"] --> API
          API --> K1
          API --> K2
      `, t('الـ control plane بيخزن الحالة المطلوبة؛ الـ kubelet على كل node بينفذها.', 'The control plane stores desired state; the kubelet on each node enforces it.')),
      table(
        [t('الـ Object', 'Object'), t('دوره', 'Role'), t('مقابله في Compose', 'Compose analogue')],
        ['Pod', t('أصغر وحدة: container أو أكتر بيشاركوا network', 'Smallest unit: one or more containers sharing a network'), t('container', 'A container')],
        ['Deployment', t('بيدير ReplicaSet: عدد النسخ والـ rolling updates', 'Manages a ReplicaSet: replica count and rolling updates'), t('service + `replicas`', 'A service + `replicas`')],
        ['Service', t('IP و DNS ثابتين قدام pods بتتغير + load balancing', 'Stable IP and DNS in front of changing pods + load balancing'), t('اسم الـ service', 'Service name DNS')],
        ['Ingress / Gateway', t('HTTP routing من برة لجوه (host/path + TLS)', 'HTTP routing from outside (host/path + TLS)'), 'nginx container'],
        ['ConfigMap / Secret', t('config وأسرار بتتحقن كـ env أو files', 'Config and secrets injected as env vars or files'), '.env'],
        ['Job / CronJob', t('مهام بتخلص: migrations، تقارير ليلية', 'Run-to-completion tasks: migrations, nightly reports'), '`compose run`'],
      ),
    ]),
    sec('manifests', t('Manifests لتطبيق API', 'Manifests for an API'), [
      code('yaml', `
        apiVersion: apps/v1
        kind: Deployment
        metadata:
          name: shop-api
        spec:
          replicas: 3
          selector:
            matchLabels: { app: shop-api }
          strategy:
            rollingUpdate: { maxUnavailable: 0, maxSurge: 1 }
          template:
            metadata:
              labels: { app: shop-api }
            spec:
              containers:
                - name: api
                  image: ghcr.io/acme/shop-api:sha-9f3c1
                  ports: [{ containerPort: 3000 }]
                  envFrom:
                    - configMapRef: { name: shop-config }
                    - secretRef: { name: shop-secrets }
                  resources:
                    requests: { cpu: 250m, memory: 256Mi }
                    limits: { memory: 512Mi }
                  readinessProbe:
                    httpGet: { path: /ready, port: 3000 }
                    periodSeconds: 5
                  livenessProbe:
                    httpGet: { path: /health, port: 3000 }
                    initialDelaySeconds: 10
                    periodSeconds: 10
        ---
        apiVersion: v1
        kind: Service
        metadata:
          name: shop-api
        spec:
          selector: { app: shop-api }
          ports: [{ port: 80, targetPort: 3000 }]
      `, {
        notes: [
          [6, 'الحالة المطلوبة: 3 نسخ. امسح pod بإيدك وهتلاقي واحد جديد قام.', 'Desired state: 3 replicas. Delete a pod by hand and a new one appears.'],
          [10, 'rolling update: يقوّم pod جديد ويستنى يبقى ready قبل ما يشيل قديم — zero downtime.', 'Rolling update: start a new pod and wait for readiness before removing an old one — zero downtime.'],
          [17, 'image tag ثابت (SHA) عشان الـ rollback يبقى دقيق.', 'An immutable tag (SHA) makes rollbacks exact.'],
          ['23-24', 'الـ requests بيستخدمها الـ scheduler للتوزيع؛ الـ memory limit لو اتعدى = OOMKilled.', 'Requests drive scheduling; exceeding the memory limit means OOMKilled.'],
          [25, 'readiness فاشلة = الـ pod بيتشال من الـ Service (مفيش traffic) بس مش بيتقتل.', 'Failed readiness = the pod is removed from the Service (no traffic) but not killed.'],
          [28, 'liveness فاشلة = الـ kubelet بيعمل restart للـ container.', 'Failed liveness = the kubelet restarts the container.'],
          [38, 'الـ Service بيلاقي الـ pods بالـ labels، وجوه الـ cluster اسمه `shop-api` بيتحل بـ DNS.', 'The Service finds pods by label, and `shop-api` resolves via in-cluster DNS.'],
        ],
      }),
      code('bash', `
        kubectl apply -f k8s/
        kubectl get pods -l app=shop-api
        kubectl rollout status deployment/shop-api
        kubectl logs -f deploy/shop-api
        kubectl describe pod shop-api-7d9c8-x2k4q
        kubectl rollout undo deployment/shop-api
      `, {
        notes: [
          [5, '`describe` بيوريك الـ Events: ImagePullBackOff، OOMKilled، probe failures.', '`describe` shows Events: ImagePullBackOff, OOMKilled, probe failures.'],
          [6, 'rollback للـ ReplicaSet اللي قبله في ثواني.', 'Rolls back to the previous ReplicaSet in seconds.'],
        ],
        output: `NAME                        READY   STATUS    RESTARTS   AGE
shop-api-7d9c8b6f5-x2k4q    1/1     Running   0          2m
shop-api-7d9c8b6f5-p8m1z    1/1     Running   0          2m
shop-api-7d9c8b6f5-q4n7c    1/1     Running   0          2m`,
      }),
    ]),
    sec('probes-scaling', t('الـ Probes والـ Scaling', 'Probes and scaling'), [
      table(
        [t('Probe', 'Probe'), t('السؤال', 'Question'), t('لو فشلت', 'On failure'), t('تفحص إيه', 'What to check')],
        ['startup', t('خلص الـ boot؟', 'Finished booting?'), t('بيأجل الـ liveness', 'Delays liveness'), t('تطبيقات بطيئة في القيام', 'Slow-starting apps')],
        ['readiness', t('أقدر أستقبل traffic دلوقتي؟', 'Can I take traffic now?'), t('يتشال من الـ Service', 'Removed from Service'), t('الـ DB pool جاهز، الـ cache warm', 'DB pool ready, cache warm')],
        ['liveness', t('أنا عايش ولا متعلق؟', 'Alive or stuck?'), t('restart', 'Restart'), t('الـ process بيرد — بس من غير dependencies', 'Process responds — without dependencies')],
      ),
      warn(
        'متخليش الـ liveness probe يفحص الـ database. لو الـ DB بطأت ثانيتين كل الـ pods هتتعمل لها restart مع بعض — وكده حولت مشكلة صغيرة لـ outage كامل (cascading failure).',
        'Never make the liveness probe check the database. If the DB slows for two seconds, every pod restarts at once — turning a small blip into a full outage (cascading failure).',
      ),
      code('yaml', `
        apiVersion: autoscaling/v2
        kind: HorizontalPodAutoscaler
        metadata: { name: shop-api }
        spec:
          scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: shop-api }
          minReplicas: 3
          maxReplicas: 20
          metrics:
            - type: Resource
              resource: { name: cpu, target: { type: Utilization, averageUtilization: 70 } }
      `, {
        title: t('Horizontal Pod Autoscaler', 'Horizontal Pod Autoscaler'),
        notes: [[11, 'لو متوسط الـ CPU عدى 70% من الـ requests، يزود pods (horizontal scaling أوتوماتيك).', 'When average CPU exceeds 70% of requests, add pods (automatic horizontal scaling).']],
      }),
      ul(
        ['الـ HPA بيشتغل بس لو التطبيق **stateless** — الـ sessions في Redis مش في الذاكرة. شوف [[scalability-scaling]].', 'HPA only works if the app is **stateless** — sessions in Redis, not memory. See [[scalability-scaling]].'],
        ['الـ migrations: Job منفصل قبل الـ rollout (أو Helm hook)، مش في الـ container startup لكل replica.', 'Migrations: a separate Job before rollout (or a Helm hook), not at container startup in every replica.'],
        ['`Gateway API` هو الخليفة الأحدث لـ Ingress، بس Ingress لسه منتشر جداً.', '`Gateway API` is the newer successor to Ingress, though Ingress remains very common.'],
      ),
      mistake(
        'تستخدم Kubernetes لتطبيق صغير بفريق من 3. الـ cluster محتاج ناس تفهمه (networking، upgrades، RBAC). managed platform زي Cloud Run أو ECS Fargate أو حتى VPS + Compose غالباً أوفر وأبسط.',
        'Adopting Kubernetes for a small app with a team of three. A cluster needs people who understand it (networking, upgrades, RBAC). A managed platform such as Cloud Run, ECS Fargate or even a VPS with Compose is often cheaper and simpler.',
      ),
      best(
        'استخدم managed Kubernetes (EKS/GKE/AKS)، حط resource requests لكل container، PodDisruptionBudget للخدمات المهمة، والـ manifests في Git مع GitOps (Argo CD / Flux).',
        'Use managed Kubernetes (EKS/GKE/AKS), set resource requests on every container, add PodDisruptionBudgets for critical services, and keep manifests in Git with GitOps (Argo CD / Flux).',
      ),
      tip(
        'الـ pod بيستقبل SIGTERM ويتشال من الـ endpoints في نفس الوقت تقريباً — ممكن traffic يوصل كام ثانية بعد SIGTERM. خلي التطبيق يكمل يخدم شوية (أو `preStop: sleep 5`) قبل ما يقفل.',
        'A pod receives SIGTERM and is removed from endpoints roughly simultaneously — traffic can still arrive for a few seconds after SIGTERM. Keep serving briefly (or add `preStop: sleep 5`) before shutting down.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ readiness probe فشلت. إيه اللي بيحصل؟', 'The readiness probe fails. What happens?'),
      options: [t('الـ container يتعمل له restart', 'The container restarts'), t('الـ pod يتشال من الـ Service لحد ما ينجح', 'The pod leaves the Service until it passes'), t('الـ node تتمسح', 'The node is deleted'), t('مفيش حاجة', 'Nothing')],
      answer: 1,
      explanation: t('readiness = traffic؛ liveness = restart.', 'Readiness controls traffic; liveness controls restarts.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه نحتاج Service لو عندنا pods ليها IPs؟', 'Why a Service if pods have IPs?'),
      options: [t('الـ pod IPs بتتغير مع كل إعادة إنشاء؛ الـ Service بيدي اسم ثابت و load balancing', 'Pod IPs change on recreation; a Service gives a stable name and load balancing'), t('للأمان بس', 'Security only'), t('عشان الـ logs', 'For logs'), t('مش محتاجينه', 'Not needed')],
      answer: 0,
      explanation: t('الـ pods مؤقتة؛ الـ Service عنوان ثابت.', 'Pods are ephemeral; a Service is a stable address.'),
      difficulty: 'beginner',
    },
    {
      q: t('`maxUnavailable: 0, maxSurge: 1` معناها إيه؟', 'What does `maxUnavailable: 0, maxSurge: 1` mean?'),
      options: [t('يوقف كل حاجة ويحدث', 'Stop everything, then update'), t('يزود pod جديد واحد في المرة ومايقللش عن العدد المطلوب أبداً', 'Add one new pod at a time and never drop below the desired count'), t('ممنوع التحديث', 'Updates are blocked'), t('blue/green', 'Blue/green')],
      answer: 1,
      explanation: t('ده rolling update آمن على حساب سرعة أقل شوية.', 'This is a safe rolling update at the cost of slightly slower rollout.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('شخّص CrashLoopBackOff', 'Diagnose a CrashLoopBackOff'),
      difficulty: 'intermediate',
      requirements: [
        t('Pod في حالة CrashLoopBackOff بعد deploy جديد', 'A pod is in CrashLoopBackOff after a deploy'),
        t('اكتب الأوامر بالترتيب وإيه اللي بتدور عليه في كل واحد', 'List the commands in order and what you look for in each'),
      ],
      solution: {
        lang: 'bash',
        code: `kubectl get pods -l app=shop-api          # RESTARTS بيزيد؟
kubectl describe pod <pod>                # Events: OOMKilled? liveness failed? exit code?
kubectl logs <pod> --previous             # logs الـ container اللي مات (مش الجديد)
kubectl get secret shop-secrets -o yaml   # env ناقص؟
kubectl rollout undo deployment/shop-api  # رجّع بسرعة لو الـ users متأثرين`,
      },
      explanation: t('`--previous` هو المفتاح: الـ container الحالي لسه قايم وماعندوش logs الـ crash. وأولويتك رجوع الخدمة (rollback) قبل التحقيق الكامل.', '`--previous` is key: the current container just started and lacks the crash logs. Restore service (rollback) before the full investigation.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الفرق بين liveness و readiness وإيه اللي يتحط في كل واحد.', 'Explain liveness versus readiness and what each should check.'),
      a: t(
        'Readiness: "أقدر أخدم دلوقتي؟" — ممكن تفحص الـ dependencies الأساسية، وفشلها بيشيل الـ pod من الـ load balancing مؤقتاً (مفيد وقت الـ startup والـ overload). Liveness: "الـ process متعلقة؟" — لازم تكون رخيصة ومن غير dependencies، وفشلها restart. لو حطيت الـ DB في الـ liveness، مشكلة في الـ DB تعمل restart storm.',
        'Readiness: "can I serve now?" — may check critical dependencies; failing removes the pod from load balancing temporarily (useful during startup and overload). Liveness: "is the process stuck?" — must be cheap and dependency-free; failing restarts it. Putting the DB in liveness turns a DB hiccup into a restart storm.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('شركة ناشئة بـ 4 developers بتسألك: نستخدم Kubernetes؟', 'A four-developer startup asks: should we use Kubernetes?'),
      a: t(
        'غالباً لأ دلوقتي. التكلفة التشغيلية عالية. ابدأ بـ PaaS أو container service managed (Cloud Run، ECS Fargate، Fly.io) بنفس الـ Docker image — ولما يبقى فيه services كتير وفريق platform، الانتقال لـ Kubernetes سهل لأن الوحدة (image) واحدة.',
        'Probably not yet. The operational cost is high. Start on a PaaS or managed container service (Cloud Run, ECS Fargate, Fly.io) using the same Docker image — when you have many services and a platform team, moving to Kubernetes is easy because the unit (the image) is the same.',
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['infra-docker', 'infra-cicd', 'infra-observability', 'scalability-scaling', 'distributed'],
  realWorld: [
    t('Kubernetes اتولد من نظام Borg الداخلي في Google.', 'Kubernetes grew out of Google\'s internal Borg system.'),
    t('أغلب الـ fintech والـ e-commerce الكبيرة بتشغل microservices على EKS أو GKE مع Argo CD.', 'Most large fintech and e-commerce companies run microservices on EKS or GKE with Argo CD.'),
  ],
};
export default lesson;
