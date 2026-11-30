import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'distributed-service-discovery',
  title: t('الـ Service Discovery', 'Service Discovery'),
  summary: t(
    'في نظام الـ instances فيه بتتولد وتموت كل دقيقة، الـ service تعرف عنوان التانية إزاي؟ client-side مقابل server-side discovery، الـ service registry والـ health checks، DNS في Kubernetes، ومشاكل الـ caching والـ stale entries.',
    'In a system where instances are born and die every minute, how does one service find another? Client-side versus server-side discovery, the service registry and health checks, DNS in Kubernetes, and the pitfalls of caching and stale entries.',
  ),
  difficulty: 'intermediate',
  minutes: 16,
  group: t('الـ Services الموزعة', 'Distributed Services'),
  prerequisites: ['distributed-fundamentals'],
  objectives: [
    t('تشرح ليه الـ IPs الثابتة مابتنفعش مع الـ autoscaling والـ containers', 'Explain why static IPs fail with autoscaling and containers'),
    t('تقارن client-side و server-side discovery', 'Compare client-side and server-side discovery'),
    t('تفهم إزاي Kubernetes Services و DNS بيعملوا discovery', 'Understand how Kubernetes Services and DNS perform discovery'),
    t('تتجنب مشاكل الـ DNS caching والـ registry availability', 'Avoid DNS caching and registry-availability pitfalls'),
  ],
  sections: [
    sec('problem', t('المشكلة', 'The problem'), [
      p(
        "زمان كان عندك 3 servers بـ IPs ثابتة مكتوبة في config. دلوقتي الـ orders-service عندها 4 pods الصبح و 20 بالليل، وكل deploy بيعمل pods جديدة بـ IPs جديدة، وأي pod عيان بيتشال. لو الـ checkout-service عامل hard-code لـ IP، هيكلم pod مات من ساعة. الـ **service discovery** هو الإجابة الأوتوماتيك على سؤال: \"مين الـ instances السليمة من service X دلوقتي؟\". زي تطبيق التاكسي: إنت مش محتاج تعرف رقم عربية معينة، التطبيق بيقولك أقرب عربية فاضية دلوقتي.",
        "You used to have three servers with static IPs in a config file. Now orders-service has 4 pods in the morning and 20 at night, every deploy creates pods with new IPs, and unhealthy pods are removed. If checkout-service hard-codes an IP it will call a pod that died an hour ago. **Service discovery** automatically answers: \"which healthy instances of service X exist right now?\" Like a ride-hailing app: you do not need a specific car’s number; the app tells you the nearest free car now.",
      ),
      ul(
        ["**Registration**: الـ instance تسجل نفسها (self-registration) أو الـ platform يسجلها (Kubernetes، ECS).", "**Registration**: the instance registers itself (self-registration) or the platform registers it (Kubernetes, ECS)."],
        ["**Health**: الـ registry لازم يشيل اللي مات — بـ health checks أو heartbeats بـ TTL.", "**Health**: the registry must drop the dead — via health checks or TTL heartbeats."],
        ["**Lookup**: الـ client يسأل ويختار instance.", "**Lookup**: the client asks and picks an instance."],
      ),
    ]),
    sec('patterns', t('Client-side مقابل Server-side', 'Client-side vs server-side'), [
      diagram(`
        flowchart LR
          subgraph CS["Client-side discovery"]
            C1["checkout"] -->|"1. lookup orders"| R1[("Registry: Consul / Eureka")]
            C1 -->|"2. call chosen instance"| O1["orders #3"]
          end
          subgraph SS["Server-side discovery"]
            C2["checkout"] -->|"call orders:80"| LB["LB / kube-proxy / mesh"]
            LB --> O2["orders #1"]
            LB --> O3["orders #2"]
            LB -.-> R2[("Registry")]
          end
      `),
      table(
        [t('الجانب', 'Aspect'), 'Client-side', 'Server-side'],
        [t('مين بيختار الـ instance', 'Who picks the instance'), t('الـ client (library)', 'The client (a library)'), t('LB / proxy', 'LB / proxy')],
        [t('Hops', 'Hops'), t('مفيش hop زيادة', 'No extra hop'), t('hop زيادة (إلا لو sidecar محلي)', 'An extra hop (unless a local sidecar)')],
        [t('Load balancing ذكي', 'Smart load balancing'), t('أيوه، الـ client شايف كل الـ instances', 'Yes, the client sees every instance'), t('في الـ LB', 'In the LB')],
        [t('العيب', 'Drawback'), t('Library لكل لغة، logic في كل client', 'A library per language, logic in every client'), t('الـ LB لازم يبقى highly available', 'The LB must be highly available')],
        [t('أمثلة', 'Examples'), t('Netflix Eureka + Ribbon، gRPC xDS', 'Netflix Eureka + Ribbon, gRPC xDS'), t('Kubernetes Service، AWS ALB، Envoy/Istio', 'Kubernetes Service, AWS ALB, Envoy/Istio')],
      ),
      tip(
        "الـ **service mesh** (Istio، Linkerd) بيجمع الاتنين: sidecar proxy جنب كل pod بيعمل client-side load balancing من غير library في كودك.",
        "A **service mesh** (Istio, Linkerd) combines both: a sidecar proxy beside each pod does client-side load balancing without a library in your code.",
      ),
    ]),
    sec('kubernetes', t('الـ Discovery في Kubernetes', 'Discovery in Kubernetes'), [
      p(
        "في Kubernetes مش محتاج registry منفصل: الـ API server هو الـ registry. الـ **Service** بيختار الـ pods بالـ labels، والـ **EndpointSlices** بتتحدث أوتوماتيك بالـ pods اللي الـ readiness probe بتاعها ناجح بس. و CoreDNS بيدي اسم ثابت: `orders.shop.svc.cluster.local`.",
        "Kubernetes needs no separate registry: the API server is the registry. A **Service** selects pods by label, and **EndpointSlices** update automatically with only the pods whose readiness probe passes. CoreDNS provides a stable name: `orders.shop.svc.cluster.local`.",
      ),
      code('yaml', `
        apiVersion: v1
        kind: Service
        metadata:
          name: orders
          namespace: shop
        spec:
          selector:
            app: orders
          ports:
            - name: http
              port: 80
              targetPort: 3000
        ---
        apiVersion: v1
        kind: Service
        metadata:
          name: orders-headless
          namespace: shop
        spec:
          clusterIP: None
          selector:
            app: orders
          ports:
            - name: grpc
              port: 50051
      `, {
        notes: [
          [8, 'أي pod عليه label `app: orders` وجاهز (readiness) بيدخل تلقائياً.', 'Any ready pod labelled `app: orders` joins automatically.'],
          ['9-12', 'الـ clients بيكلموا `http://orders` (نفس الـ namespace) — IP افتراضي ثابت (ClusterIP)، و kube-proxy بيوزع على الـ pods (L4).', 'Clients call `http://orders` (same namespace) — a stable virtual IP (ClusterIP), and kube-proxy spreads connections over pods (L4).'],
          [20, '**Headless**: الـ DNS بيرجع IPs كل الـ pods — مفيد لـ gRPC client-side LB أو databases بـ StatefulSet.', '**Headless**: DNS returns every pod IP — useful for gRPC client-side LB or StatefulSet databases.'],
        ],
      }),
      code('bash', `
        kubectl -n shop run tmp --rm -it --image=busybox -- nslookup orders
        kubectl -n shop run tmp --rm -it --image=busybox -- nslookup orders-headless
      `, {
        output: `Name:    orders.shop.svc.cluster.local
Address: 10.96.142.17

Name:    orders-headless.shop.svc.cluster.local
Address: 10.244.1.23
Address: 10.244.2.41
Address: 10.244.3.9`,
      }),
    ]),
    sec('registry', t('Registry خارجي: Consul كمثال', 'An external registry: Consul as an example'), [
      p(
        "خارج Kubernetes (VMs، أكتر من cluster، hybrid) بتستخدم registry زي **Consul** أو **etcd** أو **Eureka**. الـ registry نفسه لازم يكون **replicated بـ consensus** (Raft) لأنه بقى dependency لكل حاجة.",
        "Outside Kubernetes (VMs, multiple clusters, hybrid) you use a registry such as **Consul**, **etcd** or **Eureka**. The registry itself must be **replicated with consensus** (Raft) because everything now depends on it.",
      ),
      code('typescript', `
        // Self-registration with a TTL health check
        const id = \`orders-\${process.env.HOSTNAME}\`;
        await fetch('http://localhost:8500/v1/agent/service/register', {
          method: 'PUT',
          body: JSON.stringify({
            ID: id, Name: 'orders', Address: process.env.POD_IP, Port: 3000,
            Check: { TTL: '15s', DeregisterCriticalServiceAfter: '1m' },
          }),
        });
        setInterval(() => fetch(\`http://localhost:8500/v1/agent/check/pass/service:\${id}\`, { method: 'PUT' }), 5_000);

        // Lookup: only passing instances
        const res = await fetch('http://localhost:8500/v1/health/service/orders?passing=true');
        const instances = (await res.json()).map((e: any) => \`\${e.Service.Address}:\${e.Service.Port}\`);
      `, {
        notes: [
          [7, 'لو الـ instance بطلت تبعت heartbeat 15 ثانية → critical، وبعد دقيقة تتمسح.', 'If the instance stops heartbeating for 15 s → critical, and it is removed after a minute.'],
          [10, 'الـ heartbeat كل 5 ثواني — أقل من الـ TTL بهامش.', 'Heartbeat every 5 s — comfortably below the TTL.'],
          [13, '`passing=true` بيرجع السليمين بس. الـ client يعمل cache للنتيجة ويحدثها بـ blocking queries.', '`passing=true` returns only healthy ones. The client caches the result and refreshes via blocking queries.'],
        ],
      }),
      warn(
        "لو الـ registry وقع، ماينفعش كل الـ services توقف. الـ clients لازم تحتفظ بآخر قائمة معروفة (**cache + fail static**) وتكمل بيها لحد ما الـ registry يرجع.",
        "If the registry goes down, services must not stop. Clients should keep the last known list (**cache + fail static**) and carry on until the registry returns.",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "الـ DNS caching: بعض الـ runtimes (الـ JVM قديماً، أو HTTP agents بـ keep-alive) بتعمل cache للـ IP للأبد أو بتفضل ماسكة connection لـ pod اتشال. خلي الـ DNS TTL قصير، والـ connections ليها max age، واعتمد على الـ graceful shutdown (readiness يفشل الأول).",
        "DNS caching: some runtimes (historically the JVM, or keep-alive HTTP agents) cache IPs forever or keep connections to removed pods. Keep DNS TTLs short, give connections a max age, and rely on graceful shutdown (readiness fails first).",
      ),
      mistake(
        "Self-registration من غير deregistration: الـ process اتقفل بـ `kill -9` وفضل في الـ registry. لازم TTL/health check يشيله أوتوماتيك، مش الاعتماد على إن الـ app يشيل نفسه.",
        "Self-registration without deregistration: the process was `kill -9`ed and stayed registered. A TTL/health check must remove it automatically rather than trusting the app to deregister.",
      ),
      best(
        "استخدم اللي الـ platform بيديهولك (Kubernetes Services، Cloud Map) قبل ما تضيف registry. ولما تحتاج cross-cluster أو gRPC load balancing ذكي، فكر في mesh أو xDS.",
        "Use what the platform provides (Kubernetes Services, Cloud Map) before adding a registry. When you need cross-cluster discovery or smart gRPC load balancing, consider a mesh or xDS.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('في Kubernetes، الـ pod بيدخل الـ Service endpoints إمتى؟', 'In Kubernetes, when does a pod join a Service’s endpoints?'),
      options: [t('أول ما يتعمل', 'As soon as it is created'), t('لما labels تطابق الـ selector والـ readiness probe ينجح', 'When its labels match the selector and its readiness probe passes'), t('لما الـ liveness ينجح', 'When liveness passes'), t('يدوي', 'Manually')],
      answer: 1,
      explanation: t('الـ readiness هو اللي بيتحكم في استقبال الـ traffic.', 'Readiness governs traffic eligibility.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ميزة الـ client-side discovery؟', 'An advantage of client-side discovery?'),
      options: [t('مفيش hop زيادة والـ client يقدر يعمل load balancing ذكي', 'No extra hop and the client can load-balance smartly'), t('مفيش library', 'No library needed'), t('أبسط', 'Simpler'), t('مفيش registry', 'No registry')],
      answer: 0,
      explanation: t('الـ client بيكلم الـ instance مباشرة.', 'The client talks to the instance directly.'),
      difficulty: 'beginner',
    },
    {
      q: t('Headless Service مفيد لـ…', 'A headless Service is useful for…'),
      options: [t('الـ Ingress', 'Ingress'), t('gRPC client-side LB و StatefulSets', 'gRPC client-side LB and StatefulSets'), t('الـ CDN', 'CDN'), t('Cron jobs', 'Cron jobs')],
      answer: 1,
      explanation: t('بيرجع IPs كل الـ pods بدل IP افتراضي واحد.', 'It returns every pod IP instead of one virtual IP.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Client بـ fail-static cache', 'A client with a fail-static cache'),
      difficulty: 'intermediate',
      requirements: [
        t('اكتب `resolve(service)` بترجع instance عشوائية من الـ registry', 'Write `resolve(service)` returning a random instance from the registry'),
        t('Cache لمدة 10 ثواني، ولو الـ registry فشل استخدم آخر قائمة', 'Cache for 10 s, and fall back to the last list if the registry fails'),
      ],
      solution: {
        lang: 'typescript',
        code: `const cache = new Map<string, { at: number; list: string[] }>();

async function resolve(service: string): Promise<string> {
  const hit = cache.get(service);
  if (!hit || Date.now() - hit.at > 10_000) {
    try {
      const res = await fetch(\`http://localhost:8500/v1/health/service/\${service}?passing=true\`,
        { signal: AbortSignal.timeout(500) });
      const list = (await res.json()).map((e: any) => \`\${e.Service.Address}:\${e.Service.Port}\`);
      if (list.length) cache.set(service, { at: Date.now(), list });
    } catch { /* registry down: keep last known list */ }
  }
  const list = cache.get(service)?.list;
  if (!list?.length) throw new Error(\`no instances for \${service}\`);
  return list[Math.floor(Math.random() * list.length)];
}`,
      },
      explanation: t('مانحدثش الـ cache بقائمة فاضية (ممكن تكون glitch)، وبنكمل بالقديمة لو الـ registry مش متاح.', 'Never overwrite the cache with an empty list (it may be a glitch), and keep using the old list if the registry is unavailable.'),
    },
  ],
  interview: [
    {
      q: t('إزاي الـ services بتلاقي بعض في Kubernetes؟', 'How do services find each other in Kubernetes?'),
      a: t("كل Service ليها DNS name ثابت من CoreDNS وبيشاور على ClusterIP افتراضي. الـ EndpointSlice controller بيتابع الـ pods اللي labels بتاعتها تطابق الـ selector والـ readiness ناجح، و kube-proxy (iptables/IPVS) أو الـ eBPF dataplane بيوجه الـ connections للـ pods دي. للـ headless services الـ DNS بيرجع IPs الـ pods مباشرة.", "Each Service gets a stable DNS name from CoreDNS pointing at a virtual ClusterIP. The EndpointSlice controller tracks pods whose labels match the selector and whose readiness passes, and kube-proxy (iptables/IPVS) or an eBPF dataplane routes connections to them. For headless Services, DNS returns pod IPs directly."),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('بعد كل deploy فيه errors لمدة 30 ثانية رغم الـ rolling update. ليه؟', 'After every deploy there are errors for 30 s despite rolling updates. Why?'),
      a: t("غالباً الـ pods القديمة بتموت قبل ما الـ endpoints تتحدث عند كل الـ clients و kube-proxy، أو الـ clients ماسكة keep-alive connections. الحل: preStop sleep بضع ثواني + readiness يفشل عند SIGTERM + graceful drain، وmax connection age عند الـ clients، و readiness probe صح للـ pods الجديدة عشان ماتاخدش traffic قبل ما تجهز.", "Most likely old pods die before endpoints propagate to all clients and kube-proxy, or clients hold keep-alive connections. Fix: a preStop sleep of a few seconds + readiness failing on SIGTERM + graceful drain, a max connection age on clients, and a correct readiness probe so new pods take no traffic before they are ready."),
      level: 'advanced',
      kind: 'debugging',
    },
  ],
  related: ['distributed-fundamentals', 'distributed-resilience', 'scalability-load-balancing', 'infra'],
  realWorld: [
    t('Netflix بنت Eureka للـ client-side discovery على AWS قبل Kubernetes.', 'Netflix built Eureka for client-side discovery on AWS before Kubernetes existed.'),
    t('HashiCorp Consul بيستخدم Raft للـ registry وgossip (Serf) لاكتشاف الـ nodes الواقعة.', 'HashiCorp Consul uses Raft for the registry and gossip (Serf) to detect failed nodes.'),
    t('Envoy بياخد الـ endpoints من control plane عن طريق xDS APIs — ده أساس Istio.', 'Envoy receives endpoints from a control plane via xDS APIs — the foundation of Istio.'),
  ],
};

export default lesson;
