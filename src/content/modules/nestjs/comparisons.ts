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
  // ───────────────────────────────────────────────────────────── 2. Nest vs Laravel: architecture & DI
  {
    id: 'nestjs-vs-laravel',
    title: t('NestJS vs Laravel: الـ Architecture والـ DI والـ Modules', 'NestJS vs Laravel: Architecture, DI and Modules'),
    summary: t(
      'مقارنة شاملة: الفلسفة والـ ecosystem والـ DX، Nest DI vs Laravel Service Container، و Nest Modules vs Laravel Service Providers — بـ code جنب بعض.',
      'A full comparison: philosophy, ecosystem and DX, Nest DI vs the Laravel Service Container, and Nest Modules vs Laravel Service Providers — with side-by-side code.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: G,
    prerequisites: ['nestjs-vs-runtimes', 'nestjs-dependency-injection'],
    objectives: [
      t('تقارن الـ DI في Nest (decorators و tokens) بالـ Service Container في Laravel (reflection و bindings)', 'Compare Nest DI (decorators and tokens) with Laravel\'s Service Container (reflection and bindings)'),
      t('تفهم الفرق بين Nest modules (encapsulation) و Laravel service providers (bootstrapping)', 'Understand Nest modules (encapsulation) vs Laravel service providers (bootstrapping)'),
      t('تنقل معرفتك من framework للتاني بسرعة', 'Transfer knowledge from one framework to the other quickly'),
    ],
    sections: [
      sec('overview', t('الصورة الكبيرة', 'The big picture'), [
        p(
          "الاتنين مستوحيين من نفس الأفكار (Angular و Spring لـ Nest، و Rails و Symfony لـ Laravel): controllers و DI و middleware و ORM. الفرق في الفلسفة: Laravel \"batteries included\" بيدّيك كل حاجة جاهزة ومتظبطة بـ conventions و facades؛ Nest بيدّيك **architecture** صارمة وانت بتختار المكتبات (ORM، queue) وبتركّبها كـ modules.",
          "Both draw on similar ideas (Angular and Spring for Nest, Rails and Symfony for Laravel): controllers, DI, middleware and an ORM. The difference is philosophy: Laravel is \"batteries included\", handing you everything pre-wired via conventions and facades; Nest gives you a strict **architecture** and you choose the libraries (ORM, queue) and plug them in as modules.",
        ),
        table(
          [t('الجانب', 'Aspect'), 'NestJS', 'Laravel'],
          [t('اللغة', 'Language'), t('TypeScript (static types وقت الـ compile)', 'TypeScript (compile-time static types)'), t('PHP 8.x (runtime types)', 'PHP 8.x (runtime types)')],
          ['ORM', t('تختار: TypeORM، Prisma، Mongoose، MikroORM', 'Your choice: TypeORM, Prisma, Mongoose, MikroORM'), t('Eloquent (Active Record) مدمج', 'Built-in Eloquent (Active Record)')],
          ['Auth', t('Passport/JWT تركّبه بنفسك', 'Passport/JWT you assemble'), t('Sanctum، Fortify، Breeze/Jetstream جاهزين', 'Sanctum, Fortify, Breeze/Jetstream ready')],
          ['Queues', t('BullMQ عبر `@nestjs/bullmq`', 'BullMQ via `@nestjs/bullmq`'), t('Queues مدمجة + Horizon', 'Built-in queues + Horizon')],
          ['Real-time', t('Gateways (Socket.IO/ws) طبيعية', 'Gateways (Socket.IO/ws), natural fit'), t('Broadcasting + Reverb', 'Broadcasting + Reverb')],
          ['Microservices', t('transports مدمجة (TCP، RMQ، Kafka، gRPC)', 'Built-in transports (TCP, RMQ, Kafka, gRPC)'), t('مش core focus', 'Not a core focus')],
          ['Admin UI', t('مفيش رسمي', 'No official one'), t('Filament، Nova', 'Filament, Nova')],
          [t('سرعة الـ MVP', 'MVP speed'), t('متوسطة', 'Medium'), t('عالية جداً', 'Very high')],
          ['CLI', t('`nest g resource`', '`nest g resource`'), t('`php artisan make:*`', '`php artisan make:*`')],
        ),
      ]),
      sec('di', t('Nest DI vs Laravel Service Container', 'Nest DI vs Laravel Service Container'), [
        p(
          "الاتنين بيعملوا constructor injection تلقائي. Nest بيعرف الـ types من `design:paramtypes` اللي TypeScript بيولّدها؛ Laravel بيستخدم PHP Reflection على الـ constructor وقت الـ runtime. الفرق الكبير: Nest بيبني الـ graph كله **وقت الـ boot** ويعمل fail بدري لو فيه dependency ناقصة؛ Laravel بيعمل resolve **lazy** وقت ما تطلب الحاجة.",
          "Both do automatic constructor injection. Nest learns types from the `design:paramtypes` metadata TypeScript emits; Laravel uses PHP Reflection on the constructor at runtime. The big difference: Nest builds the whole graph **at boot** and fails early on a missing dependency; Laravel resolves **lazily** when something is requested.",
        ),
        code('typescript', `
          // Nest: bind an abstraction to an implementation
          export abstract class PaymentGateway { abstract charge(cents: number): Promise<string>; }

          @Module({
            providers: [
              { provide: PaymentGateway, useClass: StripeGateway },
              { provide: 'TAX_RATE', useValue: 0.14 },
            ],
            exports: [PaymentGateway],
          })
          export class PaymentsModule {}

          @Injectable()
          export class CheckoutService {
            constructor(private readonly gateway: PaymentGateway, @Inject('TAX_RATE') private readonly tax: number) {}
          }
        `, {
          title: t('NestJS', 'NestJS'),
          notes: [
            [2, 'abstract class بدل interface عشان يبقى ليه وجود في الـ runtime ويتستخدم كـ token.', 'An abstract class instead of an interface so it exists at runtime and can serve as a token.'],
          ],
        }),
        code('php', `
          // Laravel: AppServiceProvider::register()
          public function register(): void
          {
              $this->app->singleton(PaymentGateway::class, StripeGateway::class);
              $this->app->bind('tax.rate', fn () => 0.14);
          }

          class CheckoutService
          {
              public function __construct(private PaymentGateway $gateway) {}
          }

          // resolved automatically in controllers, jobs, listeners...
          $service = app(CheckoutService::class);
        `, {
          title: t('Laravel', 'Laravel'),
          notes: [
            [4, '`singleton` زي الـ DEFAULT scope في Nest؛ `bind` بيعمل instance جديد كل مرة زي TRANSIENT.', '`singleton` equals Nest\'s DEFAULT scope; `bind` creates a new instance each time, like TRANSIENT.'],
            [10, 'الـ interface في PHP موجود في الـ runtime، فينفع يبقى key مباشرة — مش محتاج abstract class.', 'PHP interfaces exist at runtime, so they can be keys directly — no abstract class needed.'],
          ],
        }),
        table(
          [t('المفهوم', 'Concept'), 'NestJS', 'Laravel'],
          [t('Singleton', 'Singleton'), t('Scope.DEFAULT', 'Scope.DEFAULT'), '`$app->singleton()`'],
          [t('Instance جديد كل مرة', 'New instance each time'), 'Scope.TRANSIENT', '`$app->bind()`'],
          [t('Per request', 'Per request'), 'Scope.REQUEST', t('`scoped()` (بيتمسح بين requests في Octane)', '`scoped()` (flushed between requests in Octane)')],
          [t('Factory', 'Factory'), '`useFactory` + `inject`', t('closure في `bind`', 'A closure in `bind`')],
          [t('Contextual binding', 'Contextual binding'), t('tokens مختلفة أو custom provider', 'Different tokens or custom providers'), '`$app->when(A::class)->needs(I::class)->give(B::class)`'],
          [t('Static access', 'Static access'), t('مفيش (بقصد)', 'None (by design)'), t('Facades (`Cache::get`)', 'Facades (`Cache::get`)')],
          [t('Method injection', 'Method injection'), t('في الـ handlers عبر param decorators بس', 'Only in handlers via param decorators'), t('في أي controller method', 'In any controller method')],
        ),
        info(
          "الـ Facades في Laravel مريحة (`Cache::put(...)`) وبتتعمل لها mock بـ `Cache::shouldReceive`، بس بتخبّي الـ dependencies من الـ constructor. Nest مالوش facades فالـ dependencies دايماً ظاهرة.",
          "Laravel facades are convenient (`Cache::put(...)`) and mockable via `Cache::shouldReceive`, but they hide dependencies from the constructor. Nest has no facades, so dependencies are always visible.",
        ),
      ]),
      sec('modules-providers', t('Nest Modules vs Laravel Service Providers', 'Nest Modules vs Laravel Service Providers'), [
        p(
          "دي أكتر نقطة بتلخبط اللي جاي من Laravel. الـ Service Provider في Laravel مكان **bootstrapping**: بيسجّل bindings في container واحد global وبيعمل setup (routes، events، macros). الـ Module في Nest وحدة **encapsulation**: ليه providers private، وبيعمل export لحاجات محددة، والـ modules التانية لازم تعمله import صريح.",
          "This is what confuses people coming from Laravel most. A Laravel Service Provider is a **bootstrapping** place: it registers bindings in one global container and performs setup (routes, events, macros). A Nest Module is a unit of **encapsulation**: it owns private providers, exports specific ones, and other modules must import it explicitly.",
        ),
        diagram(`
          flowchart LR
            subgraph Laravel
              SP1["PaymentServiceProvider"] --> C[("Global container")]
              SP2["OrderServiceProvider"] --> C
              C --> ANY["any class can resolve anything"]
            end
            subgraph Nest
              PM["PaymentsModule: exports PaymentGateway"] --> OM["OrdersModule imports PaymentsModule"]
              OM --> OS["OrdersService can inject PaymentGateway only"]
            end
        `),
        code('php', `
          class PaymentServiceProvider extends ServiceProvider
          {
              public function register(): void      // bindings only
              {
                  $this->app->singleton(PaymentGateway::class, fn ($app) =>
                      new StripeGateway(config('services.stripe.secret')));
              }

              public function boot(): void          // after all providers registered
              {
                  Event::listen(OrderPlaced::class, ChargeCustomer::class);
                  $this->loadRoutesFrom(__DIR__.'/../routes/payments.php');
              }
          }
        `, {
          title: t('Laravel', 'Laravel'),
          notes: [
            [3, '`register` ≈ قايمة الـ providers في الـ Nest module.', '`register` ≈ the providers list of a Nest module.'],
            [9, '`boot` ≈ `onModuleInit` في Nest: بيشتغل بعد ما كل حاجة اتسجلت.', '`boot` ≈ Nest\'s `onModuleInit`: runs after everything is registered.'],
          ],
        }),
        code('typescript', `
          @Module({
            imports: [ConfigModule],
            controllers: [PaymentsController],                // routes live with the module
            providers: [
              {
                provide: PaymentGateway,
                useFactory: (c: ConfigService) => new StripeGateway(c.getOrThrow('STRIPE_SECRET')),
                inject: [ConfigService],
              },
              ChargeCustomerListener,                         // @OnEvent('order.placed')
            ],
            exports: [PaymentGateway],
          })
          export class PaymentsModule {}
        `, { title: t('NestJS', 'NestJS') }),
        table(
          [t('', ''), t('Nest Module', 'Nest Module'), t('Laravel Service Provider', 'Laravel Service Provider')],
          [t('الهدف', 'Purpose'), t('encapsulation + تجميع feature', 'Encapsulation + feature grouping'), t('bootstrapping + تسجيل bindings', 'Bootstrapping + registering bindings')],
          [t('الـ Visibility', 'Visibility'), t('private إلا لو exported', 'Private unless exported'), t('كل حاجة global', 'Everything global')],
          [t('الـ Dependencies بين الـ features', 'Dependencies between features'), t('صريحة في `imports` (ممكن ترسم graph)', 'Explicit in `imports` (graphable)'), t('ضمنية', 'Implicit')],
          [t('Deferred loading', 'Deferred loading'), t('`LazyModuleLoader`', '`LazyModuleLoader`'), t('`DeferrableProvider`', '`DeferrableProvider`')],
          [t('Packages', 'Packages'), t('dynamic module (`forRoot`)', 'Dynamic module (`forRoot`)'), t('package service provider + auto-discovery', 'Package service provider + auto-discovery')],
        ),
        tip(
          "لو جاي من Laravel: فكّر في كل Nest module كأنه package صغير جوه الـ app — ليه public API (exports) و internals. ده بالظبط اللي بيخلي الـ modular monolith في Nest سهل يتقسم بعدين.",
          "Coming from Laravel: think of each Nest module as a small package inside the app — with a public API (exports) and internals. That is exactly what makes a Nest modular monolith easy to split later.",
        ),
      ]),
      sec('dx', t('الـ DX والـ ecosystem والـ trade-offs', 'DX, ecosystem and trade-offs'), [
        ul(
          ["Laravel بيكسب في: سرعة البداية، الـ docs، Eloquent، Filament، Horizon، Forge/Vapor، وكمية الـ packages الجاهزة.", "Laravel wins on: speed to start, docs, Eloquent, Filament, Horizon, Forge/Vapor, and ready-made packages."],
          ["Nest بيكسب في: type safety من الـ DB للـ frontend، real-time، microservices، monorepos مع React/Angular، والـ encapsulation الصارم في الفرق الكبيرة.", "Nest wins on: end-to-end type safety from DB to frontend, real-time, microservices, monorepos with React/Angular, and strict encapsulation for large teams."],
          ["الاتنين ممتازين في الـ testing؛ Laravel عنده HTTP testing و factories مدمجة أجمل، و Nest عنده `overrideProvider` بسيط جداً.", "Both test well; Laravel has nicer built-in HTTP testing and factories, Nest has a very simple `overrideProvider`."],
        ),
        mistake(
          "إنك تكتب Nest بعقلية Laravel facades: تعمل static helper classes أو global singletons بتتنادى من أي مكان. كده خسرت الـ DI والـ testability. حقن كل حاجة في الـ constructor.",
          "Writing Nest with a Laravel-facade mindset: static helper classes or global singletons called from anywhere. That throws away DI and testability. Inject everything via the constructor.",
        ),
        best(
          "خلي الـ business logic في الحالتين في services/actions مش في controllers ولا models، وبكده نقلها بين الـ frameworks بيبقى ترجمة syntax.",
          "In both, keep business logic in services/actions rather than controllers or models, so porting between frameworks is mere syntax translation.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أقرب حاجة لـ `$app->singleton()` في Nest؟', 'The closest Nest equivalent of `$app->singleton()`?'),
        options: [t('provider بالـ scope الـ default', 'A provider with the default scope'), 'Scope.TRANSIENT', 'Scope.REQUEST', '@Global()'],
        answer: 0,
        explanation: t('الـ providers في Nest singletons بالـ default.', 'Nest providers are singletons by default.'),
        difficulty: 'beginner',
      },
      {
        q: t('الفرق الأساسي بين Nest module و Laravel service provider؟', 'The key difference between a Nest module and a Laravel service provider?'),
        options: [t('مفيش', 'None'), t('الـ module بيعمل encapsulation؛ الـ provider بيسجّل في container global', 'A module encapsulates; a provider registers into a global container'), t('الـ provider أسرع', 'The provider is faster'), t('الـ module للـ routes بس', 'Modules are only for routes')],
        answer: 1,
        explanation: t('في Nest الـ provider مش متاح برّه الـ module إلا لو exported وimported.', 'In Nest, a provider is not available outside its module unless exported and imported.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه Nest محتاج abstract class أو token للـ abstraction بينما Laravel يقبل interface؟', 'Why does Nest need an abstract class or token for an abstraction while Laravel accepts an interface?'),
        options: [t('Laravel أقدم', 'Laravel is older'), t('TypeScript interfaces بتتمسح وقت الـ compile؛ PHP interfaces موجودة في الـ runtime', 'TypeScript interfaces are erased at compile time; PHP interfaces exist at runtime'), t('Nest مبيدعمش OOP', 'Nest lacks OOP'), t('مفيش سبب', 'No reason')],
        answer: 1,
        explanation: t('الـ DI محتاج قيمة runtime يستخدمها كـ key.', 'DI needs a runtime value to use as a key.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('ترجم Service Provider لـ Nest module', 'Translate a Service Provider into a Nest module'),
        difficulty: 'intermediate',
        requirements: [
          t('Laravel provider بيعمل singleton لـ `SmsClient` من `config(\'services.sms\')`، ويسجّل listener لـ `UserRegistered`', 'A Laravel provider registers a singleton `SmsClient` from `config(\'services.sms\')` and a listener for `UserRegistered`'),
          t('اكتب الـ Nest module المكافئ واعمل export للـ client بس', 'Write the equivalent Nest module, exporting only the client'),
        ],
        solution: {
          lang: 'typescript',
          code: `@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: SmsClient,
      useFactory: (c: ConfigService) => new SmsClient(c.getOrThrow('SMS_API_KEY'), c.get('SMS_SENDER', 'MyApp')),
      inject: [ConfigService],
    },
    SendWelcomeSmsListener,   // @OnEvent('user.registered')
  ],
  exports: [SmsClient],
})
export class SmsModule {}`,
        },
        explanation: t('الـ listener private جوه الـ module؛ الـ modules التانية تشوف الـ client بس.', 'The listener stays private inside the module; other modules see only the client.'),
      },
    ],
    interview: [
      {
        q: t('قارن الـ DI في Nest بالـ Service Container في Laravel.', 'Compare DI in Nest with the Laravel Service Container.'),
        a: t('الاتنين IoC containers بـ constructor autowiring. Nest: الـ types من TS metadata، الـ graph بيتبني وقت الـ boot (fail-fast)، providers متقسمة على modules بـ visibility، و tokens للـ interfaces. Laravel: PHP Reflection، resolve lazy، container واحد global، bindings في service providers، contextual binding، و facades للـ static access. Nest أصرم في الـ boundaries؛ Laravel أمرن وأسرع في البداية.', 'Both are IoC containers with constructor autowiring. Nest: types from TS metadata, the graph built at boot (fail-fast), providers partitioned into modules with visibility, and tokens for interfaces. Laravel: PHP Reflection, lazy resolution, one global container, bindings in service providers, contextual binding and facades for static access. Nest is stricter on boundaries; Laravel is more flexible and quicker to start.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('فريق Laravel هيبدأ مشروع Nest. إيه أهم 3 حاجات تنبههم ليها؟', 'A Laravel team is starting a Nest project. What three things do you warn them about?'),
        a: t('(1) الـ modules بتعمل encapsulation: export/import صريح، ومفيش "أي حاجة من أي حاجة". (2) مفيش Eloquent ولا facades: repository/Prisma client متحقن، والـ transactions صريحة. (3) الـ process طويل العمر: ماتخزنش request state في properties الـ services، وخلي بالك من الـ blocking code والـ memory leaks.', '(1) Modules encapsulate: explicit export/import, no "anything from anywhere". (2) No Eloquent or facades: an injected repository/Prisma client and explicit transactions. (3) The process is long-lived: never keep request state in service properties, and beware blocking code and memory leaks.'),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-vs-runtimes', 'nestjs-vs-pipeline-orm', 'nestjs-dependency-injection', 'nestjs-modules-controllers-providers', 'laravel'],
    realWorld: [
      t('Developers كتير بينقلوا من Laravel لـ Nest في شركات بتتحول لـ TypeScript full-stack.', 'Many developers move from Laravel to Nest at companies shifting to full-stack TypeScript.'),
      t('الـ modular monolith في Nest بيقابله في Laravel packages داخلية أو domain folders زي ما في Laravel modules packages.', 'A Nest modular monolith corresponds in Laravel to internal packages or domain folders, as in Laravel modules packages.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 3. Pipeline & ORMs
  {
    id: 'nestjs-vs-pipeline-orm',
    title: t('Guards و Interceptors vs Laravel Middleware و Policies، و TypeORM vs Prisma vs Mongoose', 'Guards and Interceptors vs Laravel Middleware and Policies, and TypeORM vs Prisma vs Mongoose'),
    summary: t(
      'إزاي الـ request pipeline في Nest (guards، interceptors، pipes) بيقابل Laravel middleware و Gates/Policies و Form Requests، ومقارنة عملية بين TypeORM و Prisma و Mongoose (و Eloquent كمرجع).',
      'How Nest\'s request pipeline (guards, interceptors, pipes) maps to Laravel middleware, Gates/Policies and Form Requests, plus a practical comparison of TypeORM, Prisma and Mongoose (with Eloquent as reference).',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: G,
    prerequisites: ['nestjs-vs-laravel', 'nestjs-request-pipeline', 'nestjs-typeorm'],
    objectives: [
      t('تترجم أي Laravel middleware أو policy للـ Nest building block الصح', 'Translate any Laravel middleware or policy into the right Nest building block'),
      t('تقارن Form Requests بـ DTOs + ValidationPipe', 'Compare Form Requests with DTOs + ValidationPipe'),
      t('تختار بين TypeORM و Prisma و Mongoose لحالة معينة', 'Choose between TypeORM, Prisma and Mongoose for a given case'),
    ],
    sections: [
      sec('mapping', t('خريطة الـ pipeline', 'Pipeline map'), [
        p(
          "في Laravel تقريباً كل حاجة cross-cutting بتتعمل **middleware** (auth، throttle، CORS، logging). Nest قسّم نفس المسؤوليات على أدوات متخصصة، كل واحدة في مرحلة معينة ولها context مختلف.",
          "In Laravel, almost every cross-cutting concern is **middleware** (auth, throttle, CORS, logging). Nest splits those responsibilities across specialized tools, each at a specific stage with different context.",
        ),
        table(
          [t('Laravel', 'Laravel'), t('Nest المقابل', 'Nest equivalent'), t('ملاحظة', 'Note')],
          [t('Global/route middleware (CORS، trim strings)', 'Global/route middleware (CORS, trim strings)'), 'Middleware', t('قبل الـ routing، زي بعض تقريباً', 'Before routing, nearly identical')],
          [t('`auth:sanctum` middleware', '`auth:sanctum` middleware'), t('AuthGuard (global APP_GUARD)', 'AuthGuard (global APP_GUARD)'), t('Guard عارف الـ handler ويقرا `@Public()`', 'A guard knows the handler and reads `@Public()`')],
          [t('`can:update,post` / Gates / Policies', '`can:update,post` / Gates / Policies'), t('Authz guard + metadata، أو CASL، أو check في الـ service', 'Authz guard + metadata, or CASL, or a service check'), t('Nest مالوش Policies رسمية', 'Nest has no official Policies')],
          [t('`throttle:60,1`', '`throttle:60,1`'), t('`ThrottlerGuard` + `@Throttle()`', '`ThrottlerGuard` + `@Throttle()`'), t('Guard كمان', 'Also a guard')],
          [t('Middleware بيعدّل الـ response بعد `$next`', 'Middleware altering the response after `$next`'), 'Interceptor', t('`next.handle().pipe(map(...))`', '`next.handle().pipe(map(...))`')],
          ['Form Request', t('DTO + ValidationPipe', 'DTO + ValidationPipe'), t('الـ `authorize()` بتاع Form Request ← guard', 'Form Request `authorize()` → a guard')],
          [t('Exception Handler (`render`)', 'Exception Handler (`render`)'), 'Exception filter', t('ممكن يبقى per-controller كمان', 'Can also be per-controller')],
          [t('API Resources', 'API Resources'), t('Serialization interceptor (`ClassSerializerInterceptor`) أو response DTOs', 'Serialization interceptor (`ClassSerializerInterceptor`) or response DTOs'), ''],
        ),
      ]),
      sec('guards-policies', t('Guards vs Middleware و Policies', 'Guards vs Middleware and Policies'), [
        code('php', `
          // Laravel: Policy
          class PostPolicy
          {
              public function update(User $user, Post $post): bool
              {
                  return $user->id === $post->user_id || $user->hasRole('editor');
              }
          }

          // controller
          public function update(UpdatePostRequest $request, Post $post)
          {
              $this->authorize('update', $post);      // 403 if false
              $post->update($request->validated());
              return new PostResource($post);
          }
        `, {
          title: t('Laravel', 'Laravel'),
          notes: [
            [12, 'الـ route model binding جاب الـ `$post` تلقائياً، والـ policy بتاخده جاهز.', 'Route model binding loaded `$post` automatically and the policy receives it ready.'],
          ],
        }),
        code('typescript', `
          // Nest: a policy-like service + guard-free check inside the use case
          @Injectable()
          export class PostPolicy {
            canUpdate(user: AuthUser, post: Post) {
              return user.id === post.authorId || user.roles.includes('editor');
            }
          }

          @Patch(':id')
          async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePostDto, @CurrentUser() user: AuthUser) {
            const post = await this.posts.findOrFail(id);
            if (!this.policy.canUpdate(user, post)) throw new ForbiddenException();
            return this.posts.update(post, dto);
          }
        `, {
          title: t('Nest', 'Nest'),
          notes: [
            [2, 'Nest مالوش route model binding، فالـ ownership check محتاج الـ entity — ومكانه الطبيعي بعد ما تجيبها.', 'Nest has no route model binding, so an ownership check needs the entity — its natural place is right after loading it.'],
            [12, 'Role checks عامة (`@Roles`) تتعمل في guard؛ الـ ownership بالـ entity تتعمل هنا أو بـ CASL.', 'Generic role checks (`@Roles`) belong in a guard; entity ownership belongs here or in CASL.'],
          ],
        }),
        info(
          "الفرق الجوهري: Laravel middleware بيشتغل على الـ request بس (مايعرفش الـ controller method)، بينما الـ Nest guard عنده `ExecutionContext` فيقدر يقرا metadata الـ handler. عشان كده `@Roles('admin')` على method بيشتغل بشكل طبيعي في Nest.",
          "The key difference: Laravel middleware works on the request only (it does not know the controller method), while a Nest guard has `ExecutionContext` and can read handler metadata. That is why `@Roles('admin')` on a method works naturally in Nest.",
        ),
      ]),
      sec('interceptors', t('Interceptors vs Laravel Middleware', 'Interceptors vs Laravel Middleware'), [
        code('php', `
          class AddTimingHeader
          {
              public function handle(Request $request, Closure $next)
              {
                  $start = microtime(true);
                  $response = $next($request);
                  $response->headers->set('X-Time-Ms', (int) ((microtime(true) - $start) * 1000));
                  return $response;
              }
          }
        `, { title: t('Laravel: before/after في middleware', 'Laravel: before/after in middleware') }),
        code('typescript', `
          @Injectable()
          export class TimingInterceptor implements NestInterceptor {
            intercept(ctx: ExecutionContext, next: CallHandler) {
              const start = performance.now();
              const res = ctx.switchToHttp().getResponse();
              return next.handle().pipe(
                tap(() => res.setHeader('X-Time-Ms', Math.round(performance.now() - start))),
              );
            }
          }
        `, { title: t('Nest: نفس الفكرة بـ interceptor', 'Nest: the same idea as an interceptor') }),
        p(
          "الشكل واحد (before ← next ← after). الفرق إن الـ interceptor بيستقبل الـ **return value** بتاع الـ handler كـ data (قبل الـ serialization)، فتقدر تعدّل الـ object نفسه، تعمل cache للنتيجة، أو `timeout()`/`retry()` بـ RxJS. الـ Laravel middleware بيستقبل Response object جاهز.",
          "The shape is the same (before → next → after). The difference: an interceptor receives the handler's **return value** as data (before serialization), so you can transform the object, cache the result, or apply `timeout()`/`retry()` with RxJS. Laravel middleware receives a finished Response object.",
        ),
      ]),
      sec('orms', t('TypeORM vs Prisma vs Mongoose (و Eloquent)', 'TypeORM vs Prisma vs Mongoose (and Eloquent)'), [
        code('typescript', `
          // TypeORM (Data Mapper)
          const orders = await this.orderRepo.find({
            where: { userId, status: 'paid' },
            relations: { items: true },
            order: { createdAt: 'DESC' }, take: 20,
          });

          // Prisma
          const orders = await this.prisma.order.findMany({
            where: { userId, status: 'PAID' },
            include: { items: true },
            orderBy: { createdAt: 'desc' }, take: 20,
          });

          // Mongoose
          const orders = await this.orderModel
            .find({ userId, status: 'paid' })
            .sort({ createdAt: -1 }).limit(20)
            .lean();                         // items embedded in the document
        `, {
          notes: [
            [9, 'في Prisma الـ return type بيتحسب من الـ `include`: `items` موجودة في الـ type بس لو طلبتها.', 'In Prisma the return type is computed from `include`: `items` exists in the type only if requested.'],
            [19, '`.lean()` بيرجّع plain objects من غير Mongoose documents — أسرع بكتير للقراءة.', '`.lean()` returns plain objects instead of Mongoose documents — much faster for reads.'],
          ],
        }),
        code('php', `
          // Eloquent (Active Record) for reference
          $orders = Order::with('items')
              ->where('user_id', $userId)->where('status', 'paid')
              ->latest()->take(20)->get();
        `, { title: t('Eloquent للمقارنة', 'Eloquent for reference') }),
        table(
          [t('', ''), 'TypeORM', 'Prisma', 'Mongoose', 'Eloquent'],
          [t('Pattern', 'Pattern'), t('Data Mapper (و Active Record اختياري)', 'Data Mapper (optional Active Record)'), t('Query builder مولّد من schema', 'Generated client from a schema'), t('ODM لـ MongoDB', 'ODM for MongoDB'), 'Active Record'],
          [t('مصدر الحقيقة', 'Source of truth'), t('Entities بـ decorators', 'Decorated entities'), '`schema.prisma`', t('Schemas', 'Schemas'), t('Migrations + DB', 'Migrations + DB')],
          [t('Type safety', 'Type safety'), t('متوسطة', 'Medium'), t('ممتازة', 'Excellent'), t('متوسطة', 'Medium'), t('ضعيفة (runtime)', 'Weak (runtime)')],
          [t('Complex SQL', 'Complex SQL'), t('QueryBuilder قوي', 'Strong QueryBuilder'), t('`$queryRaw` أو TypedSQL', '`$queryRaw` or TypedSQL'), t('Aggregation pipeline', 'Aggregation pipeline'), t('Query builder ممتاز', 'Excellent query builder')],
          [t('Migrations', 'Migrations'), t('generate من الـ entities', 'Generated from entities'), '`prisma migrate dev/deploy`', t('مفيش رسمي', 'None official'), '`php artisan migrate`'],
          [t('Pitfalls', 'Pitfalls'), t('lazy relations، `synchronize`، maintenance أبطأ', 'Lazy relations, `synchronize`, slower maintenance'), t('Joins كانت بـ queries منفصلة (اتحسنت بـ relationJoins)', 'Joins were separate queries (improved with relationJoins)'), t('Schema drift، populate كتير = N+1', 'Schema drift, heavy populate = N+1'), t('N+1 من غير `with`', 'N+1 without `with`')],
        ),
        best(
          "للمشاريع الجديدة على Postgres/MySQL: Prisma اختيار آمن لأغلب الفرق. TypeORM لو محتاج Data Mapper كلاسيكي أو entities بـ decorators. Mongoose لما البيانات documents فعلاً. وفي الحالات الثلاثة اتعلم SQL/الـ query planner — الـ ORM مش بديل.",
          "For new Postgres/MySQL projects, Prisma is a safe choice for most teams. TypeORM if you want a classic Data Mapper or decorator entities. Mongoose when the data is truly documents. In all three, learn SQL/the query planner — an ORM is no substitute.",
        ),
        mistake(
          "إنك تختار MongoDB عشان \"مفيش schema وأسهل\". البيانات الـ relational (orders، users، payments) هتخليك تعمل joins يدوي و transactions معقدة. الـ schema بيتنقل من الـ DB للـ code مش بيختفي.",
          "Choosing MongoDB because \"no schema is easier\". Relational data (orders, users, payments) forces manual joins and complex transactions. The schema moves from the DB into code; it does not disappear.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('Laravel `can:update,post` middleware بيقابله في Nest إيه غالباً؟', 'What usually corresponds to Laravel\'s `can:update,post` middleware in Nest?'),
        options: [t('Pipe', 'A pipe'), t('Authz guard أو ownership check في الـ service/CASL', 'An authz guard or an ownership check in the service/CASL'), t('Exception filter', 'An exception filter'), t('Middleware', 'Middleware')],
        answer: 1,
        explanation: t('Nest مالوش Policies رسمية؛ الـ authz بيتعمل في guards أو في الـ use case.', 'Nest has no official Policies; authz happens in guards or the use case.'),
        difficulty: 'intermediate',
      },
      {
        q: t('Form Request في Laravel بيقابله؟', 'A Laravel Form Request corresponds to?'),
        options: [t('DTO + ValidationPipe (والـ `authorize` ← guard)', 'DTO + ValidationPipe (with `authorize` → a guard)'), t('Interceptor', 'An interceptor'), t('Module', 'A module'), t('Entity', 'An entity')],
        answer: 0,
        explanation: t('الـ rules ← decorators على الـ DTO، والـ authorize ← guard.', 'Rules → decorators on the DTO; authorize → a guard.'),
        difficulty: 'beginner',
      },
      {
        q: t('ميزة Prisma الأوضح على TypeORM؟', 'Prisma\'s clearest advantage over TypeORM?'),
        options: [t('بيدعم MongoDB بس', 'MongoDB only'), t('Type safety للـ results حسب الـ select/include', 'Result type safety derived from select/include'), t('مفيش migrations', 'No migrations'), t('Active Record', 'Active Record')],
        answer: 1,
        explanation: t('الـ generated client بيعرف بالظبط شكل الـ result.', 'The generated client knows the exact result shape.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('ترجم Laravel controller لـ Nest', 'Translate a Laravel controller to Nest'),
        difficulty: 'intermediate',
        requirements: [
          t('Laravel: `Route::middleware([\'auth:sanctum\', \'throttle:10,1\'])->post(\'/comments\', ...)` مع `StoreCommentRequest` (body required max 1000) و `CommentResource`', 'Laravel: `Route::middleware([\'auth:sanctum\', \'throttle:10,1\'])->post(\'/comments\', ...)` with `StoreCommentRequest` (body required max 1000) and `CommentResource`'),
          t('اكتب المكافئ في Nest', 'Write the Nest equivalent'),
        ],
        solution: {
          lang: 'typescript',
          code: `export class CreateCommentDto {
  @IsUUID() postId: string;
  @IsString() @IsNotEmpty() @MaxLength(1000) body: string;
}

export class CommentResponse {
  @Expose() id: string;
  @Expose() body: string;
  @Expose() createdAt: Date;
}

@Controller('comments')
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })   // global JwtAuthGuard + ThrottlerGuard
  async create(@CurrentUser() u: AuthUser, @Body() dto: CreateCommentDto) {
    const c = await this.comments.create(u.id, dto);
    return plainToInstance(CommentResponse, c, { excludeExtraneousValues: true });
  }
}`,
        },
        explanation: t('Middleware ← guards، Form Request ← DTO، API Resource ← response DTO بـ `@Expose`.', 'Middleware → guards, Form Request → DTO, API Resource → response DTO with `@Expose`.'),
      },
    ],
    interview: [
      {
        q: t('قارن الـ Nest Guards بالـ Laravel Middleware و Policies.', 'Nest guards vs Laravel middleware and policies.'),
        a: t('Laravel middleware بيشوف الـ request بس؛ الـ policies بتتنادى بـ `authorize()` على model. Nest guard بيشتغل بعد الـ middleware وعنده `ExecutionContext` (الـ class والـ handler والـ metadata) فيعمل authn و role-based authz بشكل declarative. الـ ownership checks اللي محتاجة الـ entity بتتعمل في الـ service أو CASL لأن مفيش route model binding.', 'Laravel middleware sees only the request; policies are invoked via `authorize()` on a model. A Nest guard runs after middleware with `ExecutionContext` (class, handler, metadata), so it handles authn and role-based authz declaratively. Ownership checks needing the entity happen in the service or CASL, since there is no route model binding.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('TypeORM vs Prisma vs Mongoose — امتى كل واحد؟', 'TypeORM vs Prisma vs Mongoose — when to use each?'),
        a: t('Prisma: SQL مع أعلى type safety و DX، مناسب لأغلب المشاريع الجديدة. TypeORM: لو عايز Data Mapper بـ decorators، QueryBuilder مرن، أو codebase قائمة عليه. Mongoose: MongoDB مع schemas و middleware hooks، للبيانات الـ document-oriented. المعيار: شكل البيانات أولاً، ثم خبرة الفريق، ثم الـ tooling.', 'Prisma: SQL with the best type safety and DX, suitable for most new projects. TypeORM: when you want a decorator-based Data Mapper, a flexible QueryBuilder, or an existing codebase uses it. Mongoose: MongoDB with schemas and middleware hooks for document-oriented data. Criteria: data shape first, then team experience, then tooling.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-vs-laravel', 'nestjs-vs-queues', 'nestjs-guards', 'nestjs-interceptors', 'nestjs-prisma', 'nestjs-mongoose', 'laravel'],
    realWorld: [
      t('Migration من Laravel API لـ Nest غالباً بيمشي endpoint بـ endpoint ورا نفس الـ gateway، وجدول الـ mapping ده هو الـ checklist.', 'A migration from a Laravel API to Nest usually goes endpoint by endpoint behind one gateway, and this mapping table is the checklist.'),
      t('فرق كتير بتبدأ بـ TypeORM وبتنقل لـ Prisma عشان الـ type safety والـ migrations الأوضح.', 'Many teams start on TypeORM and move to Prisma for type safety and clearer migrations.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 4. BullMQ vs Laravel Queues
  {
    id: 'nestjs-vs-queues',
    title: t('BullMQ (Nest) vs Laravel Queues', 'BullMQ (Nest) vs Laravel Queues'),
    summary: t(
      'مقارنة الـ background jobs في الـ stackين: تعريف الـ job، الـ dispatch، retries و backoff، delayed jobs، priorities، failed jobs، rate limiting، chains/flows، والـ monitoring (Bull Board vs Horizon).',
      'Comparing background jobs across both stacks: defining jobs, dispatching, retries and backoff, delayed jobs, priorities, failed jobs, rate limiting, chains/flows, and monitoring (Bull Board vs Horizon).',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: G,
    prerequisites: ['nestjs-queues-bullmq', 'nestjs-vs-laravel'],
    objectives: [
      t('تترجم Laravel job لـ BullMQ processor والعكس', 'Translate a Laravel job into a BullMQ processor and vice versa'),
      t('تقارن الـ retry/failed-job semantics في الاتنين', 'Compare retry/failed-job semantics in both'),
      t('تعرف إمتى الفرق في الـ drivers والـ tooling بيأثر على قرارك', 'Know when driver and tooling differences affect your decision'),
    ],
    sections: [
      sec('model', t('الموديل الذهني', 'The mental model'), [
        p(
          "Laravel Queues: الـ job **class** بيتعمله serialize (بالـ properties بتاعته) ويتحط في driver (Redis، database، SQS)، والـ worker (`queue:work`) بيعمل unserialize وينادي `handle()`. BullMQ: الـ job مجرد **name + JSON data** في Redis، والـ processor class بيقرر يعمل إيه بيها. يعني في Laravel الـ job بيحمل الـ code معاه؛ في BullMQ الـ data منفصلة عن الـ code.",
          "Laravel Queues: the job **class** is serialized (with its properties) into a driver (Redis, database, SQS), and a worker (`queue:work`) unserializes it and calls `handle()`. BullMQ: a job is just a **name + JSON data** in Redis, and a processor class decides what to do with it. In Laravel the job carries its code; in BullMQ data is separate from code.",
        ),
        code('php', `
          class SendInvoiceEmail implements ShouldQueue
          {
              use Queueable;

              public int $tries = 5;
              public array $backoff = [10, 60, 300];

              public function __construct(public Order $order) {}   // SerializesModels stores only the id

              public function handle(Mailer $mailer): void
              {
                  $mailer->to($this->order->user)->send(new InvoiceMail($this->order));
              }

              public function failed(Throwable $e): void
              {
                  Log::error('invoice failed', ['order' => $this->order->id]);
              }
          }

          SendInvoiceEmail::dispatch($order)->onQueue('emails')->delay(now()->addMinutes(5));
        `, { title: t('Laravel', 'Laravel') }),
        code('typescript', `
          // producer
          await this.emails.add('invoice', { orderId: order.id }, {
            attempts: 5,
            backoff: { type: 'exponential', delay: 10_000 },
            delay: 5 * 60_000,
            removeOnComplete: 1000,
          });

          // consumer
          @Processor('emails')
          export class EmailsProcessor extends WorkerHost {
            constructor(private readonly orders: OrdersService, private readonly mailer: MailService) { super(); }

            async process(job: Job<{ orderId: string }>) {
              if (job.name !== 'invoice') return;
              const order = await this.orders.findWithUser(job.data.orderId);
              await this.mailer.sendInvoice(order);
            }

            @OnWorkerEvent('failed')
            onFailed(job: Job, err: Error) {
              if (job.attemptsMade >= (job.opts.attempts ?? 1)) this.log.error(\`invoice failed \${job.data.orderId}: \${err.message}\`);
            }
            private readonly log = new Logger(EmailsProcessor.name);
          }
        `, {
          title: t('Nest + BullMQ', 'Nest + BullMQ'),
          notes: [
            [2, 'الـ options بتتحدد وقت الـ add (أو كـ `defaultJobOptions` للـ queue) — مش properties على class.', 'Options are set at add time (or as the queue\'s `defaultJobOptions`) — not as class properties.'],
            [15, 'بنبعت الـ id ونجيب الـ entity جوه الـ worker — زي `SerializesModels` بالظبط.', 'Send the id and reload the entity inside the worker — exactly like `SerializesModels`.'],
            [19, 'مفيش `failed()` method؛ بتسمع للـ `failed` event وتشوف هل دي آخر محاولة.', 'No `failed()` method; listen to the `failed` event and check whether it was the last attempt.'],
          ],
        }),
      ]),
      sec('features', t('مقارنة الـ features', 'Feature comparison'), [
        table(
          [t('Feature', 'Feature'), t('Laravel Queues', 'Laravel Queues'), t('BullMQ', 'BullMQ')],
          [t('Drivers', 'Drivers'), t('Redis، database، SQS، Beanstalkd، sync', 'Redis, database, SQS, Beanstalkd, sync'), t('Redis بس (أو Dragonfly/Valkey)', 'Redis only (or Dragonfly/Valkey)')],
          [t('Retries', 'Retries'), t('`$tries`، `$backoff` array، `retryUntil()`', '`$tries`, `$backoff` array, `retryUntil()`'), t('`attempts` + backoff fixed/exponential/custom', '`attempts` + fixed/exponential/custom backoff')],
          [t('Delayed', 'Delayed'), '`->delay()`', '`delay` ms'],
          [t('Priorities', 'Priorities'), t('أولوية بين queues (`--queue=high,default`)', 'Priority across queues (`--queue=high,default`)'), t('`priority` لكل job جوه نفس الـ queue', 'Per-job `priority` within one queue')],
          [t('Failed jobs', 'Failed jobs'), t('جدول `failed_jobs` + `queue:retry`', '`failed_jobs` table + `queue:retry`'), t('بتفضل في الـ failed set؛ retry من Bull Board أو `job.retry()`', 'Kept in the failed set; retry from Bull Board or `job.retry()`')],
          [t('Rate limiting', 'Rate limiting'), t('`RateLimited` middleware، `Redis::throttle`', '`RateLimited` middleware, `Redis::throttle`'), t('`limiter: { max, duration }` على الـ worker (global للـ queue)', '`limiter: { max, duration }` on the worker (global per queue)')],
          [t('Chains / workflows', 'Chains / workflows'), t('`Bus::chain`، `Bus::batch` بـ progress و callbacks', '`Bus::chain`, `Bus::batch` with progress and callbacks'), t('`FlowProducer` (parent/children tree)', '`FlowProducer` (parent/children tree)')],
          [t('Uniqueness', 'Uniqueness'), '`ShouldBeUnique`', t('`jobId` ثابت (dedup)، و `deduplication` option', 'Fixed `jobId` (dedup) and the `deduplication` option')],
          [t('Repeatable / cron', 'Repeatable / cron'), t('Scheduler (`schedule:run`) يعمل dispatch', 'Scheduler (`schedule:run`) dispatches'), t('Job schedulers / repeatable jobs بـ cron pattern', 'Job schedulers / repeatable jobs with a cron pattern')],
          [t('Progress', 'Progress'), t('على مستوى الـ batch', 'At batch level'), t('`job.updateProgress()` لكل job', '`job.updateProgress()` per job')],
          [t('Monitoring', 'Monitoring'), t('Horizon (dashboard + auto-balancing + metrics)', 'Horizon (dashboard + auto-balancing + metrics)'), t('Bull Board / Taskforce.sh', 'Bull Board / Taskforce.sh')],
          [t('Concurrency', 'Concurrency'), t('عدد worker processes', 'Number of worker processes'), t('`concurrency` async جوه process واحد', 'Async `concurrency` within one process')],
        ),
        info(
          "فرق الـ concurrency مهم: worker في Laravel بيعمل job واحدة في نفس الوقت (process لكل واحدة)؛ BullMQ worker في Node بيعمل `concurrency: 50` jobs I/O-bound في process واحد. للـ jobs الـ CPU-heavy في Node لازم sandboxed processors أو أكتر من process.",
          "The concurrency difference matters: a Laravel worker runs one job at a time (one process each); a BullMQ worker in Node runs `concurrency: 50` I/O-bound jobs in one process. For CPU-heavy jobs in Node, use sandboxed processors or multiple processes.",
        ),
      ]),
      sec('flows', t('Batches/Chains vs Flows', 'Batches/Chains vs Flows'), [
        code('php', `
          Bus::chain([
              new ProcessVideo($video),
              new GenerateThumbnails($video),
              new NotifyUploader($video),
          ])->dispatch();
        `, { title: t('Laravel chain: بالترتيب، لو واحد فشل الباقي مايشتغلش', 'Laravel chain: sequential; if one fails the rest do not run') }),
        code('typescript', `
          await this.flow.add({
            name: 'notify-uploader', queueName: 'notify', data: { videoId },
            children: [
              { name: 'thumbnails', queueName: 'media', data: { videoId } },
              { name: 'transcode-720p', queueName: 'media', data: { videoId, h: 720 } },
              { name: 'transcode-1080p', queueName: 'media', data: { videoId, h: 1080 } },
            ],
          });
        `, {
          title: t('BullMQ flow: الـ children بالتوازي، والـ parent بعد ما كلهم يخلصوا', 'BullMQ flow: children in parallel, the parent after all complete'),
          notes: [
            [2, 'الـ parent بيستنى كل الـ children؛ جوه الـ processor بتاعه `job.getChildrenValues()` بيرجّع نتايجهم.', 'The parent waits for all children; inside its processor `job.getChildrenValues()` returns their results.'],
          ],
        }),
      ]),
      sec('choosing', t('إمتى الفرق يفرق', 'When the difference matters'), [
        ul(
          ["محتاج SQS أو database driver من غير Redis ← Laravel أسهل (BullMQ = Redis بس).", "Need SQS or a database driver without Redis → Laravel is easier (BullMQ is Redis-only)."],
          ["آلاف jobs I/O-bound (HTTP calls، emails) في الثانية بـ resources قليلة ← BullMQ concurrency ممتاز.", "Thousands of I/O-bound jobs (HTTP calls, emails) per second on few resources → BullMQ concurrency shines."],
          ["Dashboard ناضج بـ metrics و auto-scaling للـ workers ← Horizon أكمل من Bull Board.", "A mature dashboard with metrics and worker auto-balancing → Horizon is more complete than Bull Board."],
          ["Cross-language: Laravel jobs serialized PHP؛ BullMQ JSON ويقدر Python worker (BullMQ Python) يستهلكه.", "Cross-language: Laravel jobs are serialized PHP; BullMQ is JSON and can be consumed by a Python worker (BullMQ Python)."],
        ),
        mistake(
          "إنك تبعت entity كامل في الـ job data في BullMQ (`{ order }`). الـ data بتبقى stale وقت التنفيذ وبتكبّر Redis. ابعت الـ id زي ما `SerializesModels` بيعمل.",
          "Putting a whole entity in BullMQ job data (`{ order }`). The data is stale by execution time and bloats Redis. Send the id, as `SerializesModels` does.",
        ),
        best(
          "في الاتنين: اعمل الـ jobs idempotent، حدد `attempts` و backoff صريحين، فرّق بين أخطاء مؤقتة ودائمة (`UnrecoverableError` / `$this->fail()`)، وراقب طول الـ queue والـ failed jobs.",
          "In both: make jobs idempotent, set explicit attempts and backoff, separate transient from permanent errors (`UnrecoverableError` / `$this->fail()`), and monitor queue length and failed jobs.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('مقابل `$this->fail()` في Laravel لإيقاف الـ retries في BullMQ؟', 'The BullMQ equivalent of Laravel\'s `$this->fail()` to stop retries?'),
        options: [t('`return false`', '`return false`'), t('`throw new UnrecoverableError()`', '`throw new UnrecoverableError()`'), t('`job.remove()`', '`job.remove()`'), t('`process.exit()`', '`process.exit()`')],
        answer: 1,
        explanation: t('الـ UnrecoverableError بيحرّك الـ job لـ failed مباشرة من غير retries.', 'UnrecoverableError moves the job straight to failed without retries.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`ShouldBeUnique` في Laravel بيقابله في BullMQ؟', 'Laravel\'s `ShouldBeUnique` corresponds in BullMQ to?'),
        options: [t('`priority`', '`priority`'), t('`jobId` ثابت أو deduplication option', 'A fixed `jobId` or the deduplication option'), t('`delay`', '`delay`'), t('`limiter`', '`limiter`')],
        answer: 1,
        explanation: t('BullMQ بيتجاهل add بنفس الـ jobId طول ما الـ job موجودة.', 'BullMQ ignores an add with the same jobId while that job exists.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه BullMQ worker واحد يقدر يعمل 50 job في نفس الوقت؟', 'Why can one BullMQ worker run 50 jobs at once?'),
        options: [t('Multi-threading تلقائي', 'Automatic multithreading'), t('الـ event loop: الـ jobs I/O-bound بتستنى async', 'The event loop: I/O-bound jobs wait asynchronously'), t('Redis بيشغّلهم', 'Redis runs them'), t('مش صحيح', 'Not true')],
        answer: 1,
        explanation: t('ده بيشتغل للـ I/O؛ للـ CPU work الـ concurrency مش بتفيد.', 'This works for I/O; for CPU work, concurrency does not help.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('ترجم Bus::batch', 'Translate Bus::batch'),
        difficulty: 'advanced',
        requirements: [
          t('في Laravel عندك: `Bus::batch([...100 ImportRow jobs])->then(fn => notify)->dispatch()`', 'Laravel: `Bus::batch([...100 ImportRow jobs])->then(fn => notify)->dispatch()`'),
          t('اعمل المكافئ بـ FlowProducer: parent `import-finished` و children لكل chunk', 'Build the equivalent with FlowProducer: a parent `import-finished` with a child per chunk'),
        ],
        solution: {
          lang: 'typescript',
          code: `const chunks = chunk(rows, 500);
await this.flow.add({
  name: 'import-finished',
  queueName: 'imports',
  data: { importId },
  children: chunks.map((rows, i) => ({
    name: 'import-chunk',
    queueName: 'imports',
    data: { importId, index: i, rows },
    opts: { attempts: 3, backoff: { type: 'exponential', delay: 2000 }, failParentOnFailure: true },
  })),
});

// processor
if (job.name === 'import-finished') {
  const results = await job.getChildrenValues();      // { [childKey]: returnValue }
  const imported = Object.values(results).reduce((a: number, r: any) => a + r.imported, 0);
  await this.notify.importDone(job.data.importId, imported);
}`,
        },
        explanation: t('`failParentOnFailure` بيقابل سلوك الـ batch لما job تفشل؛ من غيره الـ parent بيستنى للأبد.', '`failParentOnFailure` mirrors batch behaviour when a job fails; without it the parent waits forever.'),
      },
    ],
    interview: [
      {
        q: t('قارن BullMQ بـ Laravel Queues.', 'Compare BullMQ with Laravel Queues.'),
        a: t('الاتنين بيدعموا retries و backoff و delays و rate limiting و workflows. Laravel: jobs كـ classes بتتعمل serialize، drivers متعددة، `failed_jobs` table، batches/chains، و Horizon ممتاز. BullMQ: Redis بس، jobs كـ JSON data منفصلة عن الـ processor، priority لكل job، flows parent/children، concurrency async عالي في process واحد، و Bull Board. الاختيار غالباً تابع للـ stack مش العكس.', 'Both support retries, backoff, delays, rate limiting and workflows. Laravel: jobs as serialized classes, multiple drivers, a `failed_jobs` table, batches/chains and the excellent Horizon. BullMQ: Redis-only, jobs as JSON data separate from processors, per-job priority, parent/children flows, high async concurrency in one process, and Bull Board. The choice usually follows the stack, not the other way round.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إزاي تخلي job آمن لو اتنفذ مرتين؟', 'How do you make a job safe to run twice?'),
        a: t('Idempotency: فحص حالة قبل التنفيذ (conditional update)، upserts بدل inserts، unique constraints، أو تسجيل الـ job id اللي اتنفذ. في الاتنين الـ delivery at-least-once — الـ worker ممكن يموت بعد التنفيذ وقبل الـ ack.', 'Idempotency: check state before acting (conditional update), upserts instead of inserts, unique constraints, or recording processed job ids. In both, delivery is at-least-once — a worker can die after executing and before acknowledging.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-queues-bullmq', 'nestjs-queues-reliability', 'nestjs-vs-laravel', 'nestjs-project-notifications', 'laravel'],
    realWorld: [
      t('Laravel Horizon هو سبب شائع إن فرق PHP تفضّل Redis driver.', 'Laravel Horizon is a common reason PHP teams prefer the Redis driver.'),
      t('BullMQ بيستخدم في منصات كبيرة لمعالجة الـ media والإيميلات بملايين الـ jobs يومياً.', 'BullMQ powers large platforms processing media and emails at millions of jobs per day.'),
    ],
  },
];

export default lessons;
