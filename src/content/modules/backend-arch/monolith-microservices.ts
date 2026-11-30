import { t, p, h, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'backend-arch-monolith-microservices',
  title: t('Monolith و Modular Monolith و Microservices و SOA', 'Monolith, Modular Monolith, Microservices and SOA'),
  summary: t(
    'إزاي تقسم الـ backend على مستوى الـ deployment: تطبيق واحد، تطبيق واحد متقسم modules، ولا خدمات مستقلة — وإمتى كل واحد يكون الاختيار الصح.',
    'How to split a backend at the deployment level: one application, one application divided into modules, or independent services — and when each is the right call.',
  ),
  difficulty: 'beginner',
  minutes: 22,
  prerequisites: ['backend-basics', 'patterns'],
  objectives: [
    t('تفرق بين الـ monolith والـ modular monolith والـ microservices والـ SOA بدقة', 'Precisely distinguish monolith, modular monolith, microservices and SOA'),
    t('تفهم التكلفة الحقيقية للـ microservices (network، data، operations)', 'Understand the real cost of microservices (network, data, operations)'),
    t('تبني modular monolith بحدود واضحة بين الـ modules في Node و Laravel', 'Build a modular monolith with enforced module boundaries in Node and Laravel'),
    t('تختار الأسلوب المناسب حسب حجم الفريق والـ domain ومرحلة المنتج', 'Pick the right style based on team size, domain and product stage'),
  ],
  sections: [
    sec('what', t('الأساليب الأربعة باختصار', 'The four styles in brief'), [
      p(
        "بص، السؤال هنا مش «الكود متقسم folders إزاي» — ده سؤال **deployment و ownership**: كام process بتتنشر؟ كام database؟ مين الفريق اللي يملك إيه؟ الـ **monolith** هو تطبيق واحد بيتعمل له build و deploy مرة واحدة، وكل الـ features جواه بتكلم بعض بـ function calls عادية وبيشاركوا database واحدة.",
        "The question here is not \"how are folders organised\" — it is about **deployment and ownership**: how many processes ship, how many databases exist, and which team owns what. A **monolith** is a single application built and deployed as one unit; all features talk to each other through in-process function calls and share one database.",
      ),
      p(
        "الـ **modular monolith** لسه deploy واحد، بس جواه modules ليها حدود صارمة: كل module ليه public API (interface) والباقي private، وكل module يملك الـ tables بتاعته. الـ **microservices** بقى كل module اتحول لـ service مستقلة: process لوحدها، database لوحدها، deploy لوحدها، وبيكلموا بعض على الـ network (HTTP/gRPC أو messages). والـ **SOA** (Service-Oriented Architecture) هي الجد بتاع الـ microservices: services أكبر (على مستوى الـ enterprise) غالباً بتتكلم عن طريق **ESB** (Enterprise Service Bus) فيه logic كتير وschemas مشتركة.",
        "A **modular monolith** is still one deployment, but internally it has strictly bounded modules: each module exposes a public API (interface), keeps everything else private, and owns its tables. **Microservices** turn each module into an independent service: its own process, its own database, its own deployment, communicating over the network (HTTP/gRPC or messages). **SOA** (Service-Oriented Architecture) is the ancestor of microservices: coarser, enterprise-wide services, usually integrated through an **ESB** (Enterprise Service Bus) that carries routing/transformation logic and shared schemas.",
      ),
      diagram(t(`
        flowchart LR
          subgraph M["Monolith: deploy واحد"]
            direction TB
            M1["Orders"] --- M2["Users"] --- M3["Payments"]
          end
          M --> DB1[("Database واحدة")]
          subgraph MM["Modular Monolith: deploy واحد"]
            direction TB
            A1["Orders module"] -->|"public interface"| A2["Payments module"]
            A3["Users module"]
          end
          MM --> DB2[("DB واحدة - schema لكل module")]
          subgraph MS["Microservices: deploy لكل service"]
            direction TB
            S1["Orders service"] -->|"HTTP / events"| S2["Payments service"]
            S3["Users service"]
          end
          S1 --> D1[("Orders DB")]
          S2 --> D2[("Payments DB")]
          S3 --> D3[("Users DB")]
      `, `
        flowchart LR
          subgraph M["Monolith: one deploy"]
            direction TB
            M1["Orders"] --- M2["Users"] --- M3["Payments"]
          end
          M --> DB1[("Single database")]
          subgraph MM["Modular Monolith: one deploy"]
            direction TB
            A1["Orders module"] -->|"public interface"| A2["Payments module"]
            A3["Users module"]
          end
          MM --> DB2[("One DB - schema per module")]
          subgraph MS["Microservices: deploy per service"]
            direction TB
            S1["Orders service"] -->|"HTTP / events"| S2["Payments service"]
            S3["Users service"]
          end
          S1 --> D1[("Orders DB")]
          S2 --> D2[("Payments DB")]
          S3 --> D3[("Users DB")]
      `), t('نفس الـ features في 3 أشكال deployment مختلفة', 'The same features in three deployment shapes')),
    ]),
    sec('why', t('ليه الموضوع ده مهم؟ المشكلة اللي بنحلها', 'Why it matters: the problem being solved'), [
      p(
        "تخيل مطعم كشري صغير: طباخ واحد بيعمل كل حاجة — ده monolith، وهو أسرع وأرخص حل لما الزباين قليلين. لما المطعم يكبر ويبقى فيه 40 واحد في المطبخ، لو كلهم واقفين على نفس البوتاجاز هيخبطوا في بعض. الحل الأول مش إنك تفتح 10 مطاعم في 10 شوارع (microservices)، الحل إنك تقسم المطبخ لـ stations: station للرز، station للصلصة، كل واحدة ليها مسؤول وليها أدواتها (modular monolith). تفتح فرع منفصل بس لما station معينة محتاجة تكبر لوحدها أو ليها ساعات شغل مختلفة.",
        "Think of a small restaurant: one cook does everything — that is a monolith, and it is the fastest, cheapest option while customers are few. When the kitchen grows to 40 people sharing one stove, they collide. The first fix is not opening 10 restaurants on 10 streets (microservices); it is splitting the kitchen into stations with clear owners and tools (modular monolith). You open a separate branch only when one station must scale independently or operate on a different schedule.",
      ),
      ul(
        ["**Coupling بيكبر مع الوقت**: في monolith من غير حدود، أي class تقدر تنادي أي class وتعمل query على أي table — بعد سنتين أي تعديل بيكسر حاجة بعيدة.", "**Coupling grows over time**: in a monolith without boundaries any class can call any class and query any table — after two years every change breaks something far away."],
        ["**Team scaling**: 5 developers على repo واحد تمام؛ 80 developer على نفس الـ deploy pipeline بيستنوا بعض وبيحصل merge conflicts و release trains.", "**Team scaling**: 5 developers on one repo is fine; 80 developers on one deploy pipeline wait on each other, hit merge conflicts and release trains."],
        ["**Independent scaling**: لو الـ search بياكل 90% من الـ CPU، في الـ monolith لازم تكبر التطبيق كله.", "**Independent scaling**: if search consumes 90% of CPU, a monolith forces you to scale the entire application."],
        ["**Fault isolation**: memory leak في feature التقارير ممكن يوقع الـ checkout في الـ monolith.", "**Fault isolation**: a memory leak in reporting can take down checkout in a monolith."],
      ),
    ]),
    sec('how', t('بيشتغلوا إزاي من جوه', 'How each works internally'), [
      h('الـ Monolith: function call', 'Monolith: a function call'),
      p(
        "في الـ monolith، لما الـ checkout يحتاج يخصم من المخزون، ده مجرد method call في نفس الـ process: nanoseconds، ومن غير network failure، وتقدر تلف الاتنين في **database transaction واحدة** — يا الاتنين يحصلوا يا ولا حاجة. دي ميزة ضخمة بنخسرها لما نقسم.",
        "In a monolith, when checkout needs to decrement stock it is just a method call in the same process: nanoseconds, no network failure, and both writes can be wrapped in **one database transaction** — all or nothing. That is a huge advantage you lose when you split.",
      ),
      code('typescript', `
        // Monolith: one process, one DB transaction
        await db.transaction(async (tx) => {
          const order = await orders.create(tx, cart);        // INSERT orders
          await inventory.reserve(tx, cart.items);            // UPDATE stock
          await payments.charge(tx, order.id, order.total);   // INSERT payments
        }); // commit once — atomic
      `, {
        notes: [
          [2, 'كل الـ writes جوه transaction واحدة على نفس الـ connection.', 'All writes share one transaction on one connection.'],
          [4, 'لو `reserve` رمت exception، الـ INSERT بتاع الـ order بيعمل rollback تلقائي.', 'If `reserve` throws, the order INSERT is rolled back automatically.'],
          [6, 'commit واحد = atomicity مجانية. في الـ microservices هتحتاج Saga عشان تقرب من ده.', 'A single commit = free atomicity. With microservices you need a Saga to approximate this.'],
        ],
      }),
      h('الـ Modular Monolith: interface بدل import عشوائي', 'Modular monolith: interfaces instead of random imports'),
      p(
        "الفكرة إن كل module بيصدّر **contract** صغير، والـ modules التانية ممنوع تعمل import لأي حاجة غيره. الحدود دي لازم تتفرض بأداة، مش بالنية الحسنة: في Node تستخدم `exports` في `package.json` لكل workspace أو rule زي `eslint-plugin-boundaries`، وفي Laravel تستخدم أداة زي Deptrac أو architecture tests بـ Pest.",
        "Each module exports a small **contract** and other modules may not import anything else. Those boundaries must be enforced by tooling, not good intentions: in Node use per-workspace `exports` in `package.json` or a rule such as `eslint-plugin-boundaries`; in Laravel use Deptrac or Pest architecture tests.",
      ),
      code('typescript', `
        // src/modules/inventory/index.ts  — the ONLY file other modules may import
        export interface InventoryApi {
          reserve(items: { sku: string; qty: number }[]): Promise<ReservationId>;
          release(id: ReservationId): Promise<void>;
        }
        export { createInventoryModule } from './inventory.module';
        export type ReservationId = string & { __brand: 'ReservationId' };

        // src/modules/orders/checkout.service.ts
        import type { InventoryApi } from '../inventory';      // allowed: public entry
        // import { StockRepo } from '../inventory/stock.repo'; // forbidden by lint rule

        export class CheckoutService {
          constructor(private readonly inventory: InventoryApi) {}
          async checkout(cart: Cart) {
            const reservation = await this.inventory.reserve(cart.items);
            return { reservation };
          }
        }
      `, {
        notes: [
          [1, 'الـ `index.ts` هو الـ public API بتاع الـ module — زي الشباك اللي بتتعامل منه مع البنك.', '`index.ts` is the module public API — the only window you deal through.'],
          [7, 'Branded type بيمنع إنك تبعت أي string عشوائي كـ ReservationId.', 'A branded type prevents passing an arbitrary string as a ReservationId.'],
          [11, 'الـ import ده ممنوع: لو اتسمح بيه هيرجع الـ coupling تاني.', 'This deep import is forbidden: allowing it brings coupling back.'],
          [14, 'الـ checkout معتمد على interface، فبكرة لو inventory بقت service منفصلة هتغير الـ implementation بس.', 'Checkout depends on an interface, so if inventory becomes a separate service tomorrow only the implementation changes.'],
        ],
      }),
      code('php', `
        // tests/Arch/ModulesTest.php  (Pest 2+ architecture testing)
        arch('orders module only talks to inventory through its contract')
            ->expect('App\\\\Modules\\\\Orders')
            ->not->toUse([
                'App\\\\Modules\\\\Inventory\\\\Models',
                'App\\\\Modules\\\\Inventory\\\\Repositories',
            ]);

        arch('modules do not reach into each other tables via Eloquent')
            ->expect('App\\\\Modules\\\\Billing')
            ->not->toUse('App\\\\Modules\\\\Orders\\\\Models\\\\Order');
      `, {
        notes: [
          [2, 'Pest بيدي `arch()` عشان تكتب قواعد معمارية كـ tests بتفشل في CI.', 'Pest provides `arch()` so architecture rules become tests that fail CI.'],
          [5, 'Orders ممنوع يستخدم الـ Models الداخلية بتاعة Inventory.', 'Orders may not use Inventory internal Models.'],
        ],
        output: `
          PASS  Tests\\Arch\\ModulesTest
          ✓ arch "orders module only talks to inventory through its contract"
          ✓ arch "modules do not reach into each other tables via Eloquent"
        `,
      }),
      h('الـ Microservices: الـ network بقى جزء من الـ business logic', 'Microservices: the network becomes part of your logic'),
      p(
        "أول ما الـ inventory تبقى service منفصلة، الـ call ده بقى HTTP request: ممكن ياخد 5ms أو 5 ثواني، ممكن يفشل، ممكن ينجح على الـ server والـ response يضيع. ومفيش transaction مشتركة — كل service ليها DB. عشان كده محتاج timeouts و retries و idempotency و circuit breakers (اتشرحوا في [[distributed-resilience]] و [[scalability-idempotency]]).",
        "Once inventory is a separate service, that call is an HTTP request: it may take 5ms or 5s, may fail, or may succeed server-side while the response is lost. There is no shared transaction — each service owns its DB. That is why you need timeouts, retries, idempotency and circuit breakers (covered in [[distributed-resilience]] and [[scalability-idempotency]]).",
      ),
      code('typescript', `
        // Orders service calling Inventory service over HTTP (Node 20+ fetch)
        export class HttpInventoryApi implements InventoryApi {
          constructor(private baseUrl: string) {}
          async reserve(items: { sku: string; qty: number }[]) {
            const res = await fetch(\`\${this.baseUrl}/reservations\`, {
              method: 'POST',
              headers: { 'content-type': 'application/json', 'idempotency-key': crypto.randomUUID() },
              body: JSON.stringify({ items }),
              signal: AbortSignal.timeout(800),
            });
            if (res.status === 409) throw new OutOfStockError();
            if (!res.ok) throw new InventoryUnavailableError(res.status);
            const body = (await res.json()) as { id: ReservationId };
            return body.id;
          }
          async release(id: ReservationId) {
            await fetch(\`\${this.baseUrl}/reservations/\${id}\`, { method: 'DELETE', signal: AbortSignal.timeout(800) });
          }
        }
      `, {
        notes: [
          [2, 'نفس الـ `InventoryApi` interface — ده اللي بيخلي الانتقال من modular monolith لـ microservice رخيص.', 'Same `InventoryApi` interface — this is what makes moving from modular monolith to microservice cheap.'],
          [7, 'الـ idempotency key بيخلي الـ retry آمن لو الـ response ضاع.', 'The idempotency key makes retries safe if the response is lost.'],
          [9, 'لازم timeout دايماً: من غيره request بطيء يمسك الـ connection والـ memory لحد ما الـ service تقع.', 'Always set a timeout: without one a slow dependency holds connections and memory until you fall over.'],
          [11, 'الأخطاء بقت أنواع: business error (409) غير infrastructure error (5xx).', 'Errors now come in kinds: business errors (409) differ from infrastructure errors (5xx).'],
        ],
      }),
    ]),
    sec('soa', t('SOA مقابل Microservices', 'SOA versus microservices'), [
      p(
        "الاتنين «services»، بس الفلسفة مختلفة. الـ SOA ظهرت في الـ enterprises (بنوك، تأمين) عشان تعيد استخدام أنظمة قديمة: services كبيرة، بتتكلم SOAP/XML، والـ ESB في النص بيعمل routing و transformation و orchestration — يعني «smart pipes, dumb endpoints». الـ microservices عكست القاعدة: «smart endpoints, dumb pipes» — الـ logic جوه الـ service، والـ transport (HTTP أو broker) غبي ومجرد بينقل.",
        "Both are \"services\", but the philosophy differs. SOA emerged in enterprises (banks, insurers) to reuse legacy systems: coarse services speaking SOAP/XML, with an ESB in the middle doing routing, transformation and orchestration — \"smart pipes, dumb endpoints\". Microservices invert that: \"smart endpoints, dumb pipes\" — logic lives inside services and the transport (HTTP or a broker) just moves bytes.",
      ),
      table(
        [t('الجانب', 'Aspect'), 'SOA', 'Microservices'],
        [t('حجم الـ service', 'Service size'), t('كبيرة، على مستوى الـ enterprise', 'Coarse, enterprise-wide'), t('صغيرة، bounded context واحد', 'Fine-grained, one bounded context')],
        [t('التواصل', 'Communication'), 'ESB, SOAP/XML, WS-*', 'REST/gRPC, lightweight brokers'],
        [t('الـ data', 'Data'), t('غالباً DB مشتركة', 'Often shared databases'), t('database لكل service', 'Database per service')],
        [t('الـ governance', 'Governance'), t('مركزية، schemas موحدة', 'Centralised, canonical schemas'), t('لامركزية، كل فريق يختار', 'Decentralised, team autonomy')],
        [t('الهدف الأساسي', 'Primary goal'), t('إعادة الاستخدام والتكامل', 'Reuse and integration'), t('سرعة التسليم والـ independent deploy', 'Delivery speed and independent deploys')],
      ),
    ]),
    sec('compare', t('مقارنة وإمتى تستخدم إيه', 'Comparison and when to use which'), [
      table(
        [t('المعيار', 'Criterion'), 'Monolith', 'Modular Monolith', 'Microservices'],
        [t('سرعة البداية', 'Speed to start'), t('الأسرع', 'Fastest'), t('سريع', 'Fast'), t('بطيء (infra كتير)', 'Slow (lots of infra)')],
        [t('الـ transactions', 'Transactions'), t('ACID عادي', 'Plain ACID'), t('ACID عادي', 'Plain ACID'), t('Sagas و eventual consistency', 'Sagas and eventual consistency')],
        [t('الـ scaling', 'Scaling'), t('التطبيق كله', 'Whole app'), t('التطبيق كله', 'Whole app'), t('كل service لوحدها', 'Per service')],
        [t('حجم الفريق المناسب', 'Suitable team size'), '1–10', '5–60', t('فرق متعددة مستقلة', 'Many autonomous teams')],
        [t('الـ debugging', 'Debugging'), t('stack trace واحد', 'One stack trace'), t('stack trace واحد', 'One stack trace'), t('محتاج distributed tracing', 'Needs distributed tracing')],
        [t('تكلفة التشغيل', 'Operational cost'), t('قليلة', 'Low'), t('قليلة', 'Low'), t('عالية (K8s، observability، CI لكل service)', 'High (K8s, observability, CI per service)')],
        [t('الـ fault isolation', 'Fault isolation'), t('ضعيف', 'Weak'), t('متوسط', 'Medium'), t('قوي لو اتصمم صح', 'Strong if designed well')],
      ),
      ul(
        ["**ابدأ بـ modular monolith** في 90% من المنتجات الجديدة — Shopify لسه بتشتغل على modular monolith Rails ضخم.", "**Start with a modular monolith** for ~90% of new products — Shopify still runs a huge modular Rails monolith."],
        ["**اطلع service** لما يكون عندك سبب محدد: scaling مختلف جداً (video transcoding)، فريق مستقل محتاج يـ deploy لوحده، متطلبات compliance (PCI لـ payments)، أو tech stack مختلف (ML بـ Python).", "**Extract a service** only for a concrete reason: very different scaling (video transcoding), an autonomous team that must deploy alone, compliance isolation (PCI for payments), or a different stack (ML in Python)."],
        ["**تجنب الـ microservices** لو الفريق صغير، أو الـ domain لسه مش مفهوم (الحدود هتطلع غلط ونقلها بين services مكلف جداً).", "**Avoid microservices** with a small team or an unclear domain (you will draw boundaries wrong, and moving them across services is very expensive)."],
      ),
      tip("قاعدة Martin Fowler المشهورة «MonolithFirst»: الحدود الصح بتبان بعد ما تعيش مع الـ domain شوية. اعملها modules الأول، ولما الحد يثبت اطلعه service بـ Strangler Fig pattern.", "Martin Fowler's \"MonolithFirst\": correct boundaries emerge after living with the domain. Build modules first; once a boundary proves stable, extract it with the Strangler Fig pattern."),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake("**Distributed monolith**: تقسم لـ 12 service بس كلهم بيقروا من نفس الـ database أو لازم يتعملهم deploy مع بعض. كده خدت كل عيوب الـ microservices (network، latency) من غير ولا ميزة.", "**Distributed monolith**: splitting into 12 services that still share one database or must be deployed together. You get every microservice cost (network, latency) with none of the benefits."),
      mistake("تقسيم الـ services حسب الطبقات التقنية (users-db-service، validation-service) بدل الـ business capabilities. الـ feature الواحدة هتلف على 5 services.", "Splitting services by technical layer (users-db-service, validation-service) rather than business capability. A single feature then touches five services."),
      mistake("سلاسل synchronous طويلة: A تنادي B تنادي C تنادي D. الـ availability بتتضرب: 4 services كل واحدة 99.9% = 99.6% تقريباً.", "Long synchronous chains: A calls B calls C calls D. Availability multiplies down: four services at 99.9% each give about 99.6%."),
      best("خلي كل module/service يملك الـ data بتاعته؛ محدش يقرا tables حد تاني. التواصل يا عن طريق API يا عن طريق events.", "Each module/service owns its data; nobody reads another's tables. Communicate via APIs or events only."),
      best("افرض الحدود بالأدوات (lint rules، Pest arch tests، Deptrac) جوه CI عشان ما تتآكلش مع الوقت.", "Enforce boundaries with tooling (lint rules, Pest arch tests, Deptrac) in CI so they do not erode."),
      warn("الـ microservices حل لمشكلة **تنظيمية** (فرق كتير) أكتر منها تقنية. لو مشكلتك performance، غالباً caching أو index أو query أحسن هتحلها.", "Microservices solve an **organisational** problem (many teams) more than a technical one. If your problem is performance, caching, an index or a better query usually fixes it."),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الفرق الجوهري بين الـ modular monolith والـ microservices؟', 'What is the essential difference between a modular monolith and microservices?'),
      options: [
        t('الـ modular monolith مفيهوش modules', 'A modular monolith has no modules'),
        t('الـ modular monolith بيتعمله deploy كوحدة واحدة والـ modules بتتكلم in-process', 'A modular monolith deploys as one unit and modules talk in-process'),
        t('الـ microservices لازم تستخدم Kafka', 'Microservices must use Kafka'),
        t('مفيش فرق غير اسم الـ folders', 'Only folder names differ'),
      ],
      answer: 1,
      explanation: t('الحدود موجودة في الاتنين، لكن الـ modular monolith process واحدة وdeploy واحد و transaction ممكنة، والـ microservices كل واحدة process و DB لوحدها.', 'Both have boundaries, but a modular monolith is one process and deployment with transactions available; microservices each have their own process and database.'),
      difficulty: 'beginner',
    },
    {
      q: t('فريق من 6 developers بيبدأ منتج SaaS جديد. أنسب اختيار؟', 'A team of 6 is starting a new SaaS product. Best choice?'),
      options: [t('20 microservice من أول يوم', '20 microservices from day one'), t('SOA مع ESB', 'SOA with an ESB'), t('Modular monolith', 'Modular monolith'), t('Serverless لكل function', 'Serverless per function')],
      answer: 2,
      explanation: t('الـ domain لسه بيتكشف والفريق صغير؛ الـ modular monolith بيدي حدود واضحة من غير تكلفة الـ network والـ operations.', 'The domain is still being discovered and the team is small; a modular monolith gives clear boundaries without network and operations cost.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه علامة إنك عملت distributed monolith؟', 'Which sign indicates a distributed monolith?'),
      options: [t('كل service ليها DB', 'Each service has its own DB'), t('لازم تعمل deploy لـ 5 services مع بعض عشان feature واحدة', 'You must deploy five services together for one feature'), t('الـ services بتتكلم بـ events', 'Services communicate via events'), t('فيه API gateway', 'There is an API gateway')],
      answer: 1,
      explanation: t('الـ lockstep deploys معناها إن الـ services مش مستقلة فعلاً — coupling عالي مع تكلفة الـ network.', 'Lockstep deploys mean services are not truly independent — high coupling plus network cost.'),
      difficulty: 'intermediate',
    },
    {
      q: t('في SOA التقليدية، فين بيعيش جزء كبير من الـ integration logic؟', 'In classic SOA, where does much of the integration logic live?'),
      options: [t('في الـ ESB', 'In the ESB'), t('في الـ browser', 'In the browser'), t('في الـ CDN', 'In the CDN'), t('في الـ DNS', 'In DNS')],
      answer: 0,
      explanation: t('الـ ESB كان بيعمل routing و transformation و orchestration — smart pipes. الـ microservices عكست ده.', 'The ESB performed routing, transformation and orchestration — smart pipes. Microservices inverted this.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('فرض حدود module في Node', 'Enforce a module boundary in Node'),
      difficulty: 'intermediate',
      requirements: [
        t('عندك modules: `orders`، `inventory`، `billing` تحت `src/modules`', 'You have modules `orders`, `inventory`, `billing` under `src/modules`'),
        t('اكتب ESLint config يمنع أي import لملف داخل module تاني غير الـ `index.ts`', 'Write an ESLint config forbidding imports of another module internals except its `index.ts`'),
        t('اكتب الـ public API بتاع `billing` كـ interface', 'Write `billing` public API as an interface'),
      ],
      hints: [t('استخدم rule `no-restricted-imports` بـ patterns', 'Use the `no-restricted-imports` rule with patterns'), t('الـ pattern لازم يسمح بـ `../billing` ويمنع `../billing/*`', 'The pattern must allow `../billing` and forbid `../billing/*`')],
      expected: t('`import { x } from \'../billing/invoice.repo\'` يدي lint error، و `from \'../billing\'` يعدي.', '`import { x } from \'../billing/invoice.repo\'` fails lint while `from \'../billing\'` passes.'),
      solution: {
        lang: 'javascript',
        code: `// eslint.config.js (flat config)
export default [
  {
    files: ['src/modules/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['../*/*', '../../modules/*/*'],
          message: 'Import other modules only through their index.ts public API.',
        }],
      }],
    },
  },
];

// src/modules/billing/index.ts
export interface BillingApi {
  createInvoice(orderId: string, amountCents: number): Promise<{ invoiceId: string }>;
}
export { createBillingModule } from './billing.module';`,
      },
      explanation: t('الـ pattern `../*/*` بيمسك أي deep import لـ module شقيق. الـ index.ts بيبقى العقد الوحيد، فلو billing بقت service بعدين، الـ consumers مش هيتغيروا.', 'The `../*/*` pattern catches any deep import into a sibling module. `index.ts` becomes the sole contract, so if billing becomes a service later, consumers do not change.'),
    },
  ],
  interview: [
    {
      q: t('الـ CTO عايز يحول monolith عمره 4 سنين لـ microservices عشان «الموقع بطيء». تعمل إيه؟', 'The CTO wants to rewrite a 4-year-old monolith into microservices because "the site is slow". What do you do?'),
      a: t(
        "أول حاجة أقيس: APM و slow query log و p95/p99 لكل endpoint. البطء غالباً من queries من غير indexes أو N+1 أو غياب caching — ودول بيتحلوا في أيام. الـ microservices هتزود latency (network hops) مش هتقللها. لو فيه مشاكل تنظيمية حقيقية (فرق بتعطل بعض في الـ deploy)، أبدأ أعمل modularization جوه الـ monolith، وأفرض الحدود، وبعدين أطلع service واحدة ليها سبب واضح (مثلاً الـ reports اللي بتاكل الـ DB) بـ Strangler Fig: proxy قدام، أوجه route واحدة للـ service الجديدة، وأراقب.",
        "First I measure: APM, slow-query log, p95/p99 per endpoint. Slowness usually comes from missing indexes, N+1 queries or no caching — fixable in days. Microservices add latency (network hops) rather than remove it. If there are real organisational problems (teams blocking each other's deploys), I modularise inside the monolith first, enforce boundaries, then extract one service with a clear reason (e.g. reporting hammering the DB) using the Strangler Fig: a proxy in front, route one path to the new service, observe.",
      ),
      level: 'mid',
      kind: 'scenario',
      followUps: [t('إزاي تنقل الـ data بتاعة الـ module للـ service الجديدة من غير downtime؟', 'How do you migrate the module data to the new service without downtime?'), t('إيه الـ metrics اللي هتثبت إن الـ extraction نجح؟', 'Which metrics prove the extraction succeeded?')],
      mistakes: [t('الموافقة على rewrite كامل من غير قياس', 'Agreeing to a full rewrite without measuring'), t('افتراض إن الـ microservices أسرع تلقائياً', 'Assuming microservices are automatically faster')],
    },
    {
      q: t('إزاي تعرف إن حدود الـ service اللي اخترتها صح؟', 'How do you know a service boundary is right?'),
      a: t(
        "علامات الحد الصح: (1) أغلب الـ features بتتغير جوه service واحدة، (2) التواصل بين الـ services قليل و coarse-grained مش chatty، (3) مفيش transaction محتاجة تعدي الحد كتير، (4) الحد بيطابق bounded context في الـ DDD وفريق واحد يقدر يملكه. لو كل feature محتاجة تعديل في 3 services مع بعض، الحد غلط.",
        "Signs of a good boundary: (1) most features change within one service, (2) inter-service communication is sparse and coarse-grained, not chatty, (3) few business transactions must span the boundary, (4) it matches a DDD bounded context and one team can own it. If every feature needs coordinated changes in three services, the boundary is wrong.",
      ),
      level: 'advanced',
      kind: 'system-design',
      followUps: [t('إيه علاقة Conway\'s law بالموضوع؟', 'How does Conway\'s law relate?')],
      mistakes: [t('تقسيم حسب الـ entities (UserService, ProductService) بدل الـ capabilities', 'Splitting by entity (UserService, ProductService) rather than capability')],
    },
    {
      q: t('اذكر 3 تكاليف خفية للـ microservices.', 'Name three hidden costs of microservices.'),
      a: t("(1) الـ data consistency: مفيش joins ولا transactions بين الـ services، فمحتاج Sagas و outbox. (2) الـ operations: CI/CD و monitoring و tracing و on-call لكل service. (3) الـ testing: محتاج contract tests (Pact) و environments فيها services كتير. وكمان latency إضافية وتعقيد في الـ versioning.", "(1) Data consistency: no joins or transactions across services, so you need Sagas and the outbox pattern. (2) Operations: CI/CD, monitoring, tracing and on-call per service. (3) Testing: contract tests (Pact) and environments with many services. Plus extra latency and API versioning complexity."),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['backend-arch-layered-mvc', 'backend-arch-ddd', 'backend-arch-choosing', 'distributed-transactions', 'scalability-service-communication'],
  realWorld: [
    t('Shopify بتشغل واحد من أكبر الـ modular monoliths في العالم (Rails) وبتفرض الحدود بأداة اسمها Packwerk.', 'Shopify runs one of the largest modular monoliths (Rails) and enforces boundaries with its Packwerk tool.'),
    t('Amazon و Netflix اتحولوا لـ microservices لما بقى عندهم مئات الفرق المستقلة.', 'Amazon and Netflix moved to microservices once they had hundreds of autonomous teams.'),
    t('فريق Amazon Prime Video نشر إنه رجّع جزء من نظام مراقبة الفيديو من serverless/microservices لـ monolith ووفر حوالي 90% من التكلفة.', 'Amazon Prime Video published how it moved a video-monitoring component from distributed serverless back to a monolith, cutting cost by about 90%.'),
  ],
};

export default lesson;
