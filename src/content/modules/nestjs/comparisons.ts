import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('مقارنات الـ Frameworks', 'Framework Comparisons');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. Runtimes & frameworks
  {
    id: 'nestjs-vs-runtimes',
    title: t('Node.js vs PHP، و Express vs NestJS vs Fastify', 'Node.js vs PHP, and Express vs NestJS vs Fastify'),
    summary: t(
      'مقارنة الـ execution model بين Node.js (event loop واحد طويل العمر) و PHP (process لكل request)، وبعدين Express و NestJS و Fastify و core PHP — architecture و DX و performance و إمتى تختار إيه.',
      'Compare the execution model of Node.js (one long-lived event loop) and PHP (a process per request), then Express, NestJS, Fastify and core PHP — architecture, DX, performance and when to pick which.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: G,
    prerequisites: ['nestjs-introduction'],
    objectives: [
      t('تشرح الفرق الجوهري بين shared-nothing PHP و long-running Node', 'Explain the core difference between shared-nothing PHP and long-running Node'),
      t('تقارن Express و Nest و Fastify من حيث الـ structure والأداء', 'Compare Express, Nest and Fastify on structure and performance'),
      t('تختار الـ stack المناسب لمشروع بناءً على أسباب حقيقية', 'Choose a stack for a project based on real reasons'),
    ],
    sections: [
      sec('execution-model', t('الـ Execution model: الفرق اللي بيغيّر كل حاجة', 'Execution model: the difference that changes everything'), [
        p(
          "بص، PHP التقليدي (PHP-FPM) زي الكاشير اللي بيبدأ يومه من الصفر مع كل زبون: كل request بيبدأ من غير أي state، يحمّل الـ framework، يخلّص، وكل حاجة تتمسح (shared-nothing). Node.js زي مطعم مفتوح طول اليوم بـ جرسون واحد سريع (الـ event loop): الـ process عايش، والـ state في الـ memory بيفضل بين الـ requests، وأي شغل I/O بيتعمل async.",
          "Traditional PHP (PHP-FPM) is like a cashier who starts from scratch with every customer: each request starts with no state, boots the framework, finishes, and everything is wiped (shared-nothing). Node.js is like a restaurant open all day with one fast waiter (the event loop): the process stays alive, in-memory state persists between requests, and all I/O is async.",
        ),
        diagram(`
          flowchart TB
            subgraph PHP["PHP-FPM"]
              R1["request 1"] --> W1["worker process: boot, handle, die state"]
              R2["request 2"] --> W2["worker process: boot, handle, die state"]
            end
            subgraph NODE["Node.js"]
              Q1["request 1"] --> EL["single event loop, long-lived"]
              Q2["request 2"] --> EL
              EL --> IO["libuv thread pool + OS async I/O"]
            end
        `),
        table(
          [t('', ''), 'Node.js', 'PHP (FPM)'],
          [t('الـ concurrency', 'Concurrency'), t('event loop واحد + async I/O؛ آلاف الـ connections في process واحد', 'One event loop + async I/O; thousands of connections per process'), t('worker process لكل request متزامن', 'One worker process per concurrent request')],
          [t('الـ State', 'State'), t('بيفضل في الـ memory (ميزة وخطر leaks)', 'Persists in memory (a benefit and a leak risk)'), t('بيتمسح بعد كل request (أمان من الـ leaks)', 'Wiped after each request (leak-safe)')],
          [t('CPU-heavy work', 'CPU-heavy work'), t('بيوقف كل الـ requests — لازم worker_threads أو queue', 'Blocks all requests — needs worker_threads or a queue'), t('بيوقف الـ worker ده بس', 'Blocks only that worker')],
          [t('Real-time / WebSockets', 'Real-time / WebSockets'), t('طبيعي جداً', 'Very natural'), t('محتاج Reverb/Swoole/Octane أو service منفصل', 'Needs Reverb/Swoole/Octane or a separate service')],
          [t('اللغة', 'Language'), t('JS/TS واحدة في الـ frontend والـ backend', 'One JS/TS across frontend and backend'), t('PHP 8.x: types قوية، enums، JIT', 'PHP 8.x: solid types, enums, JIT')],
          [t('الـ Deployment', 'Deployment'), t('process طويل العمر + reverse proxy', 'Long-running process + reverse proxy'), t('Nginx + FPM؛ shared hosting رخيص', 'Nginx + FPM; cheap shared hosting')],
        ),
        info(
          "الفرق ده بيقل: Laravel Octane (Swoole/RoadRunner/FrankenPHP) بيخلي PHP long-running زي Node — ومعاه نفس مخاطر الـ state leaks.",
          "This gap is narrowing: Laravel Octane (Swoole/RoadRunner/FrankenPHP) makes PHP long-running like Node — bringing the same state-leak risks.",
        ),
      ]),
      sec('express-vs-nest', t('Express vs NestJS', 'Express vs NestJS'), [
        p(
          "Express مكتبة minimal: router و middleware وخلاص — إنت اللي بتقرر الـ structure. Nest framework opinionated فوق Express: modules و DI و pipeline. نفس الـ endpoint بالاتنين:",
          "Express is a minimal library: a router and middleware — you decide the structure. Nest is an opinionated framework on top of Express: modules, DI and a pipeline. The same endpoint in both:",
        ),
        code('javascript', `
          // Express
          const router = express.Router();
          router.post('/orders', requireAuth, async (req, res, next) => {
            try {
              const { error, value } = createOrderSchema.validate(req.body);
              if (error) return res.status(400).json({ message: error.message });
              const order = await ordersService.create(req.user.id, value);  // imported singleton
              res.status(201).json(order);
            } catch (e) { next(e); }
          });
        `, { title: t('Express: كل حاجة يدوي', 'Express: everything by hand') }),
        code('typescript', `
          // NestJS
          @Controller('orders')
          export class OrdersController {
            constructor(private readonly orders: OrdersService) {}   // injected, mockable

            @Post()
            create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
              return this.orders.create(user.id, dto);              // 201 by default for POST
            }
          }
        `, {
          title: t('Nest: الـ cross-cutting متشال للـ pipeline', 'Nest: cross-cutting concerns moved to the pipeline'),
          notes: [
            [7, 'الـ auth في global guard، الـ validation في ValidationPipe، والـ errors في exception filter — الـ handler بقى business بس.', 'Auth lives in a global guard, validation in ValidationPipe, errors in an exception filter — the handler is pure business.'],
          ],
        }),
        table(
          [t('', ''), 'Express', 'NestJS'],
          [t('Structure', 'Structure'), t('إنت بتقرره (وكل فريق بيقرر غير التاني)', 'You decide (and every team decides differently)'), t('ثابت ومعروف', 'Fixed and well known')],
          ['DI', t('مفيش — imports أو DI يدوي', 'None — imports or manual DI'), t('IoC container مدمج', 'Built-in IoC container')],
          ['Testing', t('محتاج `jest.mock` للـ modules', 'Needs `jest.mock` on modules'), t('`overrideProvider` بسيط', 'Simple `overrideProvider`')],
          [t('حجم المشروع المناسب', 'Project size'), t('صغير، microservice بسيط، prototype', 'Small, simple microservice, prototype'), t('متوسط لكبير، فرق كتير', 'Medium to large, many teams')],
          ['Overhead', t('أقل', 'Lowest'), t('طبقة رفيعة فوق Express (غالباً مش ملحوظة)', 'A thin layer over Express (usually negligible)')],
        ),
      ]),
      sec('fastify', t('NestJS vs Fastify (والـ Fastify adapter)', 'NestJS vs Fastify (and the Fastify adapter)'), [
        p(
          "السؤال ده فيه لخبطة: Fastify مش منافس لـ Nest بالظبط — هو HTTP framework زي Express، و Nest يقدر يشتغل **فوقه**. فالمقارنة الحقيقية: Fastify لوحده (plugins و JSON schema) vs Nest + FastifyAdapter.",
          "This question is often confused: Fastify is not exactly a Nest competitor — it is an HTTP framework like Express, and Nest can run **on top of it**. The real comparison is plain Fastify (plugins and JSON schema) vs Nest + FastifyAdapter.",
        ),
        code('typescript', `
          import { NestFactory } from '@nestjs/core';
          import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';

          const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter({ logger: false }));
          await app.listen({ port: 3000, host: '0.0.0.0' });
        `, {
          notes: [
            [5, 'لازم `0.0.0.0` جوه Docker — Fastify بيسمع على localhost بس بالـ default.', 'Use `0.0.0.0` inside Docker — Fastify listens on localhost only by default.'],
          ],
        }),
        table(
          [t('', ''), t('Fastify لوحده', 'Plain Fastify'), t('Nest + FastifyAdapter', 'Nest + FastifyAdapter')],
          [t('الأداء', 'Performance'), t('الأعلى', 'Highest'), t('قريب جداً منه', 'Very close')],
          [t('الـ Validation', 'Validation'), t('JSON Schema (Ajv) سريع جداً + serialization', 'JSON Schema (Ajv), very fast + serialization'), t('class-validator (أبطأ) أو zod pipes', 'class-validator (slower) or zod pipes')],
          [t('الـ Architecture', 'Architecture'), t('plugins و encapsulation', 'Plugins and encapsulation'), t('modules و DI و pipeline', 'Modules, DI and pipeline')],
          [t('التوافق', 'Compatibility'), t('Fastify plugins', 'Fastify plugins'), t('Express middleware مش هيشتغل كله (multer مثلاً ← `@fastify/multipart`)', 'Not all Express middleware works (e.g. multer → `@fastify/multipart`)')],
        ),
        warn(
          "ماتغيّرش لـ Fastify عشان benchmark \"hello world\". في API حقيقي الوقت بيروح في الـ DB والـ network؛ اعمل profile الأول.",
          "Do not switch to Fastify because of a \"hello world\" benchmark. In a real API, time goes to the DB and network; profile first.",
        ),
      ]),
      sec('core-php', t('NestJS vs core PHP و Express vs Laravel', 'NestJS vs core PHP, and Express vs Laravel'), [
        p(
          "Core PHP (من غير framework) زي Express في الفلسفة: حرية كاملة ومسؤولية كاملة — routing و validation و security كلها عليك. الفرق إن PHP عنده shared-nothing فالأخطاء أقل خطورة على باقي الـ requests. Nest في الطرف التاني: كل حاجة ليها مكان. Express vs Laravel مقارنة غير متكافئة: Laravel full-stack بـ ORM و queues و auth و mail و scheduler جاهزين؛ Express محتاج تجمع كل ده من npm.",
          "Core PHP (no framework) shares Express's philosophy: full freedom and full responsibility — routing, validation and security are all yours. The difference is PHP's shared-nothing model, so mistakes hurt other requests less. Nest sits at the other extreme: everything has its place. Express vs Laravel is lopsided: Laravel is full-stack with ORM, queues, auth, mail and scheduler built in; Express needs all of that assembled from npm.",
        ),
        table(
          [t('', ''), 'Core PHP', 'Express', 'NestJS', 'Laravel'],
          [t('Batteries', 'Batteries'), t('ولا حاجة', 'None'), t('قليل', 'Few'), t('متوسط (+ @nestjs/*)', 'Medium (+ @nestjs/*)'), t('كتير جداً', 'Very many')],
          [t('Structure', 'Structure'), t('حر', 'Free'), t('حر', 'Free'), t('صارم', 'Strict'), t('Conventions قوية', 'Strong conventions')],
          ['ORM', t('PDO يدوي', 'Manual PDO'), t('تختار (Prisma/Knex)', 'Pick one (Prisma/Knex)'), t('TypeORM/Prisma/Mongoose', 'TypeORM/Prisma/Mongoose'), 'Eloquent'],
          [t('مناسب لـ', 'Fits'), t('scripts، تعليم', 'Scripts, learning'), t('APIs صغيرة، BFF', 'Small APIs, BFF'), t('APIs كبيرة، microservices، real-time', 'Large APIs, microservices, real-time'), t('Full-stack web apps، MVPs سريعة، APIs', 'Full-stack web apps, fast MVPs, APIs')],
        ),
      ]),
      sec('choosing', t('إزاي تختار', 'How to choose'), [
        ul(
          ["الفريق: أهم عامل. فريق PHP قوي هيسلّم بـ Laravel أسرع من Nest، والعكس.", "The team: the most important factor. A strong PHP team ships faster with Laravel than Nest, and vice versa."],
          ["Real-time و streaming كتير ← Node (Nest).", "Lots of real-time and streaming → Node (Nest)."],
          ["Admin panels و CRUD و MVP سريع ← Laravel (+ Filament).", "Admin panels, CRUD and a fast MVP → Laravel (+ Filament)."],
          ["TypeScript في الـ frontend وعايز types مشتركة (monorepo) ← Nest.", "TypeScript on the frontend and want shared types (monorepo) → Nest."],
          ["Microservice صغير بـ endpoint أو اتنين ← Express أو Fastify كفاية.", "A tiny microservice with one or two endpoints → Express or Fastify is enough."],
        ),
        mistake(
          "إنك تختار الـ framework بناءً على benchmarks. الفرق بين 15k و 40k req/s مش هيفرق في app بيعمل 200 req/s و query بتاخد 30ms.",
          "Choosing a framework from benchmarks. The difference between 15k and 40k req/s is irrelevant for an app doing 200 req/s with 30ms queries.",
        ),
        best(
          "اعرف الاتنين كويس. المهارات الحقيقية (HTTP، SQL، caching، queues، security) بتتنقل بين أي stack — والـ framework مجرد syntax ليها.",
          "Know both well. The real skills (HTTP, SQL, caching, queues, security) transfer across any stack — the framework is just syntax for them.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه CPU-heavy code أخطر في Node من PHP-FPM؟', 'Why is CPU-heavy code more dangerous in Node than in PHP-FPM?'),
        options: [t('Node أبطأ في الحسابات', 'Node computes slower'), t('بيوقف الـ event loop الوحيد فكل الـ requests بتستنى', 'It blocks the single event loop so all requests wait'), t('PHP عنده JIT', 'PHP has a JIT'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('في FPM كل request ليه worker؛ في Node كلهم بيشاركوا thread واحد للـ JS.', 'In FPM each request has its own worker; in Node they all share one JS thread.'),
        difficulty: 'intermediate',
      },
      {
        q: t('العلاقة بين Nest و Fastify؟', 'The relationship between Nest and Fastify?'),
        options: [t('منافسين تماماً', 'Pure competitors'), t('Nest يقدر يستخدم Fastify كـ HTTP adapter', 'Nest can use Fastify as its HTTP adapter'), t('Fastify مبني على Nest', 'Fastify is built on Nest'), t('مفيش علاقة', 'Unrelated')],
        answer: 1,
        explanation: t('`@nestjs/platform-fastify` بيبدّل Express بـ Fastify تحت Nest.', '`@nestjs/platform-fastify` swaps Express for Fastify under Nest.'),
        difficulty: 'beginner',
      },
      {
        q: t('ميزة الـ shared-nothing model في PHP؟', 'An advantage of PHP\'s shared-nothing model?'),
        options: [t('أسرع boot', 'Faster boot'), t('أي state أو leak بيتمسح بعد كل request', 'Any state or leak is wiped after each request'), t('WebSockets أسهل', 'Easier WebSockets'), t('Types أقوى', 'Stronger types')],
        answer: 1,
        explanation: t('ده بيخلي الـ memory leaks والـ state المتسرب بين الـ users نادر.', 'It makes memory leaks and state bleeding between users rare.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Tech decision record', 'Tech decision record'),
        difficulty: 'intermediate',
        requirements: [
          t('شركة عايزة: dashboard إداري، API للموبايل، و live tracking للمندوبين. الفريق: 2 PHP و 2 TypeScript', 'A company needs: an admin dashboard, a mobile API, and live courier tracking. Team: 2 PHP and 2 TypeScript devs'),
          t('اكتب ADR قصير: الاختيار، البدائل، والأسباب', 'Write a short ADR: the choice, alternatives and reasons'),
        ],
        solution: {
          lang: 'text',
          code: `ADR-001: Backend stack
Decision: Laravel (+ Filament) for the admin dashboard and core REST API;
          a small NestJS service for live tracking (Socket.IO + Redis adapter).
Alternatives: all-Nest (admin UI would be built from scratch);
              all-Laravel with Reverb (viable; team has less WS experience in PHP).
Reasons: Filament gives the admin panel in days; Eloquent + queues cover the API;
         tracking needs many long-lived connections where Node is natural;
         both services share Postgres read models via events, not shared tables.
Consequences: two runtimes to operate; mitigated by one Docker/CI template.`,
        },
        explanation: t('مفيش إجابة واحدة صح — المهم الأسباب تبقى مربوطة بالفريق والـ requirements.', 'There is no single right answer — what matters is that reasons tie to the team and requirements.'),
      },
    ],
    interview: [
      {
        q: t('Node.js vs PHP — إيه الفرق المعماري الأساسي؟', 'Node.js vs PHP — what is the core architectural difference?'),
        a: t('Node: process واحد طويل العمر بـ event loop و non-blocking I/O؛ الـ state بيعيش بين الـ requests، وممتاز للـ I/O-bound والـ real-time، بس CPU work بيوقف الكل. PHP-FPM: shared-nothing، worker لكل request، أبسط في الـ mental model وآمن من الـ leaks، بس كل request بيعمل bootstrap وكل connection متزامن محتاج worker. Octane بيقرّب PHP من موديل Node.', 'Node: a single long-lived process with an event loop and non-blocking I/O; state lives between requests; excellent for I/O-bound and real-time work, but CPU work blocks everyone. PHP-FPM: shared-nothing, one worker per request, a simpler mental model and leak-safe, but each request bootstraps and each concurrent connection needs a worker. Octane moves PHP towards Node\'s model.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إمتى تختار Express بدل Nest؟', 'When would you choose Express over Nest?'),
        a: t('Service صغير أو BFF بـ endpoints قليلة، lambda function، أو فريق صغير عايز أقل abstraction. لما الـ codebase يكبر وفرق أكتر تشتغل عليه، الـ structure والـ DI بتوع Nest بيوفروا وقت أكتر من الـ boilerplate اللي بيضيفوه.', 'A small service or BFF with few endpoints, a lambda function, or a small team wanting minimal abstraction. As the codebase grows and more teams work on it, Nest\'s structure and DI save more time than the boilerplate they add.'),
        level: 'junior',
        kind: 'scenario',
      },
      {
        q: t('هل Nest أبطأ من Express؟', 'Is Nest slower than Express?'),
        a: t('فيه overhead بسيط (resolution للـ pipeline و metadata) بيبان في micro-benchmarks بس. في app حقيقي الفرق negligible مقارنة بالـ DB والـ network. ولو محتاج throughput أعلى، Nest + FastifyAdapter بيقرّبك من Fastify الخام.', 'There is a small overhead (pipeline resolution and metadata) visible only in micro-benchmarks. In a real app the difference is negligible next to the DB and network. If you need more throughput, Nest + FastifyAdapter gets you close to raw Fastify.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-introduction', 'nestjs-vs-laravel', 'nestjs-internals-lifecycle', 'node', 'express', 'php', 'laravel'],
    realWorld: [
      t('شركات كتير عندها Laravel monolith للـ admin و الـ billing و Node service للـ real-time جنبه.', 'Many companies run a Laravel monolith for admin and billing alongside a Node service for real-time.'),
      t('Adidas و Roche و Decathlon من مستخدمي Nest المعلنين، و Laravel منتشر جداً في السوق المصري والخليجي.', 'Adidas, Roche and Decathlon are publicly listed Nest users, while Laravel is very widespread in Egyptian and Gulf markets.'),
    ],
  },
];

export default lessons;
