import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الأساسيات', 'Fundamentals');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────── 1
  {
    id: 'nestjs-introduction',
    title: t('NestJS: هو إيه وليه موجود؟', 'NestJS: What It Is and Why It Exists'),
    summary: t(
      'framework للـ Node.js مبني على TypeScript و Dependency Injection بيدي الـ backend بتاعك architecture ثابتة بدل فوضى الـ Express.',
      'A TypeScript-first Node.js framework built on dependency injection that gives your backend a consistent architecture instead of ad-hoc Express code.',
    ),
    difficulty: 'beginner',
    minutes: 16,
    group: G,
    prerequisites: ['express', 'typescript'],
    objectives: [
      t('تعرف NestJS بيحل مشكلة إيه بالظبط في مشاريع Node.js الكبيرة', 'Explain exactly which problem NestJS solves in large Node.js projects'),
      t('تفهم الـ architecture العامة: modules و controllers و providers', 'Understand the overall architecture: modules, controllers, and providers'),
      t('تقارن Nest بـ Express و Fastify و Laravel وتعرف تختار', 'Compare Nest with Express, Fastify, and Laravel and know when to choose each'),
      t('تعرف ليه TypeScript والـ decorators هما قلب Nest', 'Know why TypeScript and decorators are at the heart of Nest'),
    ],
    sections: [
      sec('what', t('NestJS يعني إيه؟', 'What is NestJS?'), [
        p(
          'بص، NestJS هو framework للـ backend على Node.js، مكتوب بـ TypeScript، ومش بيستبدل Express — هو **بيقعد فوقه**. يعني تحت الغطا لسه في HTTP server بتاع Express (أو Fastify)، بس Nest بيضيف فوقه طبقة تنظيم: modules، و Dependency Injection container، و decorators، و pipeline واضح للـ request. فكر فيه كإن Express هو المطبخ، و Nest هو نظام المطعم كله: مين الشيف، مين الكاشير، والطلب بيمشي إزاي.',
          'NestJS is a backend framework for Node.js, written in TypeScript, that does not replace Express — it **sits on top of it**. Under the hood there is still an Express (or Fastify) HTTP server, but Nest adds an organizational layer: modules, a dependency injection container, decorators, and a well-defined request pipeline. Think of Express as the kitchen and Nest as the whole restaurant operating system: who cooks, who takes orders, and how an order flows.',
        ),
        p(
          'الـ design بتاعه متأثر جدًا بـ [[angular|Angular]]: نفس فكرة الـ `@Module` والـ `@Injectable` والـ constructor injection. ولو جاي من [[laravel|Laravel]] هتلاقي نفس روح الـ Service Container والـ Middleware والـ Form Requests، بس في عالم TypeScript.',
          'Its design is heavily inspired by [[angular|Angular]]: the same `@Module`, `@Injectable`, and constructor-injection ideas. If you come from [[laravel|Laravel]], you will recognize the spirit of the Service Container, Middleware, and Form Requests — but in the TypeScript world.',
        ),
        code('typescript', `
          import { Controller, Get, Injectable, Module } from '@nestjs/common';
          import { NestFactory } from '@nestjs/core';

          @Injectable()
          class GreetingService {
            greet(name: string) {
              return { message: 'Hello ' + name };
            }
          }

          @Controller('greet')
          class GreetingController {
            constructor(private readonly greeting: GreetingService) {}

            @Get()
            hello() {
              return this.greeting.greet('Nest');
            }
          }

          @Module({ controllers: [GreetingController], providers: [GreetingService] })
          class AppModule {}

          async function bootstrap() {
            const app = await NestFactory.create(AppModule);
            await app.listen(3000);
          }
          bootstrap();
        `, {
          title: t('أصغر تطبيق Nest كامل', 'The smallest complete Nest app'),
          notes: [
            [4, 'الـ `@Injectable()` بيعلّم الـ class إنه provider يقدر الـ container يعمله ويحقنه.', '`@Injectable()` marks the class as a provider the container can create and inject.'],
            [13, 'مفيش `new GreetingService()` في أي حتة — الـ container هو اللي بيعمل الـ instance ويديهولك.', 'There is no `new GreetingService()` anywhere — the container creates the instance and hands it to you.'],
            [17, 'بترجع object عادي، و Nest بيحوله JSON ويبعت status 200 لوحده.', 'You return a plain object; Nest serializes it to JSON with status 200 automatically.'],
            [21, 'الـ module بيربط الـ controller بالـ provider في نفس الـ scope.', 'The module wires the controller and provider together in one scope.'],
          ],
          output: `
            GET /greet
            HTTP/1.1 200 OK
            {"message":"Hello Nest"}
          `,
        }),
      ]),
      sec('why', t('ليه محتاجينه؟ المشكلة اللي بيحلها', 'Why do we need it? The problem it solves'), [
        p(
          'في [[express|Express]] إنت حر 100%. ده حلو في مشروع صغير، بس لما الفريق يكبر لـ 10 developers والـ codebase يوصل 200 endpoint، كل واحد بيرتب بطريقته: واحد بيحط الـ business logic في الـ route handler، وواحد بيعمل `require` للـ database connection مباشرة، وتالت بيعمل singleton بإيده. النتيجة: كود صعب يتختبر، صعب يتنقل بين الناس، وكل feature جديدة بتكسر حاجة قديمة.',
          'In [[express|Express]] you have total freedom. That is great for a small project, but once the team grows to 10 developers and the codebase reaches 200 endpoints, everyone organizes things differently: one person puts business logic inside route handlers, another `require`s the database connection directly, a third hand-rolls singletons. The result is code that is hard to test, hard to hand over, and every new feature breaks an old one.',
        ),
        ul(
          ['**Structure ثابتة:** أي developer Nest يفتح أي مشروع Nest يعرف يلاقي الحاجة فين.', '**Consistent structure:** any Nest developer can open any Nest project and know where things live.'],
          ['**Dependency Injection:** الـ classes مش بتعمل dependencies بتاعتها بنفسها، فتقدر تبدلها بـ mocks في الـ tests بسطر واحد.', '**Dependency injection:** classes never construct their own dependencies, so you can swap them for mocks in tests with one line.'],
          ['**Separation of concerns مفروضة:** validation في pipes، authorization في guards، logging في interceptors، errors في filters.', '**Enforced separation of concerns:** validation in pipes, authorization in guards, logging in interceptors, errors in filters.'],
          ['**Modularity:** كل feature (users، orders، payments) module مستقل بـ public API (exports)، فالمشروع يكبر من غير ما يبقى spaghetti — وتقدر بعدين تفصل module لـ microservice.', '**Modularity:** each feature (users, orders, payments) is an isolated module with a public API (exports), so the project grows without becoming spaghetti — and a module can later be extracted into a microservice.'],
          ['**Ecosystem رسمي:** config، JWT، TypeORM، Prisma recipes، Swagger، queues، WebSockets، microservices — كله بنفس الأسلوب.', '**Official ecosystem:** config, JWT, TypeORM, Prisma recipes, Swagger, queues, WebSockets, microservices — all in the same style.'],
        ),
        info(
          'الفكرة الأساسية: Nest بيبيعلك **قيود**. القيود دي هي اللي بتخلي فريق كبير يشتغل على codebase واحد لسنين من غير ما يتخانقوا.',
          'The core idea: Nest sells you **constraints**. Those constraints are what let a large team work on one codebase for years without chaos.',
        ),
      ]),
      sec('architecture', t('الـ architecture العامة', 'The overall architecture'), [
        p(
          'التطبيق في Nest عبارة عن **شجرة modules** جذرها `AppModule`. كل module فيه controllers (بتستقبل HTTP) و providers (فيها الـ logic). الـ IoC container بيقرا الشجرة دي وقت الـ bootstrap ويعمل كل الـ instances ويربطها ببعض.',
          'A Nest application is a **tree of modules** rooted at `AppModule`. Each module holds controllers (which receive HTTP) and providers (which hold logic). At bootstrap the IoC container reads this tree, creates every instance, and wires them together.',
        ),
        diagram(`
          flowchart TB
            Client["HTTP Client"] --> Adapter["HTTP Adapter: Express 5 or Fastify"]
            Adapter --> Pipeline["Middleware, Guards, Interceptors, Pipes"]
            Pipeline --> UC["UsersController"]
            Pipeline --> OC["OrdersController"]
            subgraph AppModule
              subgraph UsersModule
                UC --> US["UsersService"]
                US --> UR["UsersRepository"]
              end
              subgraph OrdersModule
                OC --> OS["OrdersService"]
              end
              subgraph DatabaseModule
                DB["DataSource / PrismaService"]
              end
            end
            OS -->|"imports UsersModule, uses exported UsersService"| US
            UR --> DB
            Container["IoC Container"] -.->|"creates and injects"| US
            Container -.-> OS
        `, t('الـ modules بتعزل الـ features، والـ container بيحقن الـ dependencies عبر حدود الـ modules المسموحة بس.', 'Modules isolate features; the container injects dependencies only across permitted module boundaries.')),
        table(
          [t('الطبقة', 'Layer'), t('المسؤولية', 'Responsibility'), t('المقابل في Laravel', 'Laravel equivalent')],
          ['Module', t('يجمع feature واحدة ويحدد إيه اللي public', 'Groups one feature and declares what is public'), 'Service Provider'],
          ['Controller', t('يستقبل الـ request ويرجع response، من غير business logic', 'Receives the request and returns a response — no business logic'), 'Controller'],
          ['Provider / Service', t('الـ business logic والـ data access', 'Business logic and data access'), t('Service class مربوطة في الـ container', 'Service class bound in the container')],
          ['Pipe', t('validation و transformation للـ input', 'Input validation and transformation'), 'Form Request'],
          ['Guard', t('هل مسموح للـ request يكمل؟', 'May this request proceed?'), 'Middleware auth / Policy / Gate'],
          ['Interceptor', t('logic قبل وبعد الـ handler', 'Logic before and after the handler'), t('Middleware (terminable)', 'Middleware (terminable)')],
          ['Exception Filter', t('تحويل الـ errors لـ responses', 'Turning errors into responses'), 'Exception Handler'],
        ),
      ]),
      sec('comparison', t('Nest مقابل Express و Fastify و Laravel', 'Nest vs Express, Fastify, and Laravel'), [
        table(
          [t('المعيار', 'Criterion'), 'Express', 'Fastify', 'NestJS', 'Laravel'],
          [t('النوع', 'Type'), t('micro-framework', 'Micro-framework'), t('micro-framework سريع', 'Fast micro-framework'), t('full framework فوق Express/Fastify', 'Full framework on top of Express/Fastify'), t('full framework لـ PHP', 'Full PHP framework')],
          ['Architecture', t('إنت اللي بتقرر', 'You decide'), t('plugins + encapsulation', 'Plugins + encapsulation'), t('Modules + DI مفروضة', 'Enforced modules + DI'), t('MVC + Service Container', 'MVC + Service Container')],
          ['DI', t('مفيش', 'None'), t('decorate بس، مش DI حقيقي', 'Decorators only, no real DI'), t('IoC container كامل', 'Full IoC container'), t('Service Container كامل', 'Full Service Container')],
          ['Validation', t('مكتبة خارجية (zod/joi)', 'External library (zod/joi)'), t('JSON Schema مدمج', 'Built-in JSON Schema'), t('Pipes + class-validator', 'Pipes + class-validator'), 'Form Requests'],
          [t('الأداء', 'Performance'), t('كويس', 'Good'), t('الأسرع', 'Fastest'), t('Express أو Fastify + overhead بسيط', 'Express or Fastify plus small overhead'), t('أبطأ (PHP-FPM لكل request)', 'Slower (PHP-FPM per request)')],
          [t('منحنى التعلم', 'Learning curve'), t('سهل', 'Easy'), t('سهل', 'Easy'), t('متوسط-عالي', 'Medium-high'), t('متوسط', 'Medium')],
          [t('أنسب لـ', 'Best for'), t('APIs صغيرة، prototypes', 'Small APIs, prototypes'), t('services محتاجة throughput عالي', 'High-throughput services'), t('backends كبيرة لفرق كبيرة', 'Large backends, large teams'), t('مشاريع full-stack بسرعة', 'Fast full-stack products')],
        ),
        p(
          'نقطة مهمة: Nest vs Fastify **مش اختيار حقيقي** — تقدر تشغل Nest **على** Fastify بتغيير الـ adapter. السؤال الحقيقي: محتاج structure ولا لأ؟',
          'Important: Nest vs Fastify is **not a real either/or** — you can run Nest **on** Fastify by switching the adapter. The real question is whether you need the structure.',
        ),
      ]),
      sec('typescript', t('دور TypeScript والـ decorators', 'The role of TypeScript and decorators'), [
        p(
          'Nest بيعتمد على حاجتين في TypeScript: الـ **decorators** (`@Controller`، `@Get`، `@Injectable`) اللي بتلزق metadata على الـ classes، والـ `emitDecoratorMetadata` اللي بيخلي الـ compiler يكتب أنواع الـ constructor parameters في الـ runtime. من غير الـ option ده، الـ DI مش هيعرف يحقن إيه.',
          'Nest relies on two TypeScript features: **decorators** (`@Controller`, `@Get`, `@Injectable`) that attach metadata to classes, and `emitDecoratorMetadata`, which makes the compiler emit constructor parameter types at runtime. Without that option, DI cannot know what to inject.',
        ),
        code('json', `
          {
            "compilerOptions": {
              "module": "nodenext",
              "target": "ES2023",
              "experimentalDecorators": true,
              "emitDecoratorMetadata": true,
              "strictNullChecks": true,
              "outDir": "./dist"
            }
          }
        `, {
          title: t('الإعدادات المهمة في tsconfig.json', 'Key tsconfig.json settings'),
          notes: [
            [5, 'Nest بيستخدم الـ legacy (experimental) decorators، مش الـ TC39 decorators الجديدة.', 'Nest uses legacy (experimental) decorators, not the newer TC39 standard decorators.'],
            [6, 'ده اللي بيطلع `design:paramtypes` — أساس الـ constructor injection.', 'This emits `design:paramtypes` — the foundation of constructor injection.'],
          ],
        }),
        warn(
          'لو شغلت الكود بأداة بتعمل type-stripping بس (زي `node --experimental-strip-types` أو esbuild من غير plugin)، الـ `design:paramtypes` مش هيتكتب والـ DI هيفشل بـ error زي «Nest can\'t resolve dependencies». استخدم `tsc` أو SWC (`nest start -b swc`).',
          'If you run code with a tool that only strips types (such as `node --experimental-strip-types` or esbuild without a plugin), `design:paramtypes` is not emitted and DI fails with an error like "Nest can\'t resolve dependencies". Use `tsc` or SWC (`nest start -b swc`).',
        ),
      ]),
      sec('when', t('امتى تستخدمه وامتى لأ', 'When to use it and when not to'), [
        ul(
          ['✅ API هيعيش سنين ويشتغل عليه أكتر من 3 developers.', '✅ An API that will live for years with more than 3 developers.'],
          ['✅ domain فيه business rules كتير (e-commerce، fintech، SaaS).', '✅ Domains with many business rules (e-commerce, fintech, SaaS).'],
          ['✅ محتاج REST + WebSockets + queues + microservices بنفس الأسلوب.', '✅ You need REST + WebSockets + queues + microservices in one consistent style.'],
          ['❌ serverless function واحدة أو webhook صغير — الـ bootstrap والـ abstractions overkill.', '❌ A single serverless function or small webhook — the bootstrap and abstractions are overkill.'],
          ['❌ فريق مش مرتاح للـ OOP والـ decorators ومش ناوي يتعلم.', '❌ A team uncomfortable with OOP and decorators and unwilling to learn.'],
        ),
        mistake(
          'غلطة شائعة إنك تكتب Nest بعقلية Express: كل الـ logic جوه الـ controller، و `new` للـ services بإيدك. كده خدت تكلفة Nest من غير أي فايدة.',
          'A common mistake is writing Nest with an Express mindset: all logic in the controller and `new`-ing services by hand. You pay Nest\'s cost without getting any benefit.',
        ),
        best(
          'ابدأ بـ module لكل feature (مش لكل layer)، خلي الـ controllers رفيعة، وكل حاجة قابلة للتبديل تيجي عن طريق الـ DI.',
          'Start with one module per feature (not per layer), keep controllers thin, and inject everything that might need to be swapped.',
        ),
        version('Nest 11 (يناير 2025) بيستخدم Express 5 كـ default adapter وبيحتاج Node.js 20 أو أحدث.', 'Nest 11 (January 2025) uses Express 5 as the default adapter and requires Node.js 20 or newer.'),
      ]),
    ],
    quiz: [
      {
        q: t('العلاقة بين NestJS و Express إيه؟', 'What is the relationship between NestJS and Express?'),
        options: [t('Nest بديل كامل لـ Express ومش بيستخدمه', 'Nest fully replaces Express and does not use it'), t('Nest بيشتغل فوق Express (أو Fastify) كـ HTTP adapter', 'Nest runs on top of Express (or Fastify) as an HTTP adapter'), t('Express مبني فوق Nest', 'Express is built on top of Nest'), t('مالهمش علاقة', 'They are unrelated')],
        answer: 1,
        explanation: t('Nest بيستخدم Express 5 افتراضيًا كـ HTTP layer وبيضيف فوقه DI و modules.', 'Nest uses Express 5 by default as its HTTP layer and adds DI and modules on top.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي tsconfig option ضروري عشان constructor injection يشتغل؟', 'Which tsconfig option is essential for constructor injection?'),
        options: [t('`strict`', '`strict`'), t('`emitDecoratorMetadata`', '`emitDecoratorMetadata`'), t('`esModuleInterop`', '`esModuleInterop`'), t('`sourceMap`', '`sourceMap`')],
        answer: 1,
        explanation: t('بيكتب `design:paramtypes` اللي الـ container بيقرا منه أنواع الـ dependencies.', 'It emits `design:paramtypes`, which the container reads to learn dependency types.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في Nest، فين المكان الصح للـ authorization check؟', 'Where does an authorization check belong in Nest?'),
        options: [t('Pipe', 'Pipe'), t('Guard', 'Guard'), t('Exception filter', 'Exception filter'), t('Entity', 'Entity')],
        answer: 1,
        explanation: t('الـ guard وظيفته يقرر هل الـ request يكمل للـ handler ولا لأ.', 'A guard decides whether the request may proceed to the handler.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('حوّل Express route لـ Nest', 'Convert an Express route to Nest'),
        difficulty: 'beginner',
        requirements: [
          t('عندك `app.get(\'/products\', (req, res) => res.json(db.findAll()))` في Express', 'You have `app.get(\'/products\', (req, res) => res.json(db.findAll()))` in Express'),
          t('اكتب `ProductsService` و `ProductsController` و `ProductsModule` في Nest', 'Write `ProductsService`, `ProductsController`, and `ProductsModule` in Nest'),
          t('الـ service يرجع array ثابتة من منتجين', 'The service returns a fixed array of two products'),
        ],
        hints: [t('الـ controller ياخد الـ service في الـ constructor', 'The controller receives the service through its constructor')],
        expected: t('`GET /products` يرجع JSON array فيها منتجين', '`GET /products` returns a JSON array with two products'),
        solution: {
          lang: 'typescript',
          code: `@Injectable()
export class ProductsService {
  private products = [{ id: 1, name: 'Laptop' }, { id: 2, name: 'Phone' }];
  findAll() { return this.products; }
}

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get() findAll() { return this.products.findAll(); }
}

@Module({ controllers: [ProductsController], providers: [ProductsService] })
export class ProductsModule {}`,
        },
        explanation: t('الـ data access اتنقل للـ service، والـ controller بقى بس بيوصل HTTP بالـ logic — وده اللي يخلي الـ service يتختبر لوحده.', 'Data access moved into the service; the controller only bridges HTTP to logic — which makes the service testable on its own.'),
      },
    ],
    interview: [
      {
        q: t('ليه تختار NestJS بدل Express لمشروع جديد؟', 'Why would you choose NestJS over Express for a new project?'),
        a: t(
          'لو المشروع هيكبر وفيه فريق: Nest بيدي structure ثابتة، DI بيسهل الـ testing والتبديل، وفصل واضح بين validation (pipes) و auth (guards) و cross-cutting (interceptors). Express أنسب لـ service صغيرة أو prototype. وفي الآخر Nest بيشغل Express تحته، فمش بتخسر الـ ecosystem.',
          'For a growing project with a team: Nest provides consistent structure, DI that simplifies testing and swapping implementations, and a clear split between validation (pipes), auth (guards), and cross-cutting concerns (interceptors). Express fits a small service or prototype. And Nest runs Express underneath, so you keep its ecosystem.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه تكلفة Nest؟', 'What does Nest cost you?')],
        mistakes: [t('إنك تقول Nest أسرع من Express — هو فوقه فبالعكس فيه overhead بسيط.', 'Claiming Nest is faster than Express — it runs on top of it, so it adds slight overhead.')],
      },
      {
        q: t('Nest بيشبه Angular في إيه؟', 'How is Nest similar to Angular?'),
        a: t(
          'نفس الـ building blocks: `@Module` بـ imports/exports/providers، `@Injectable` providers، constructor injection بالـ types، hierarchical injectors على مستوى الـ modules، و decorators كـ metadata. الفرق إن Nest على السيرفر فمفيش components/templates، وبدلهم controllers و request pipeline.',
          'The same building blocks: `@Module` with imports/exports/providers, `@Injectable` providers, type-based constructor injection, module-level injector hierarchy, and decorators as metadata. The difference is that Nest runs on the server — no components or templates, but controllers and a request pipeline instead.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['nestjs-setup-cli', 'nestjs-internals-lifecycle', 'express', 'angular', 'laravel'],
    realWorld: [
      t('شركات زي Adidas و Roche و Decathlon بتستخدم Nest لـ backends كبيرة متعددة الفرق.', 'Companies such as Adidas, Roche, and Decathlon use Nest for large multi-team backends.'),
      t('SaaS backends بتبدأ modular monolith بـ Nest وتفصل modules لـ microservices لما تكبر.', 'SaaS backends start as a Nest modular monolith and extract modules into microservices as they grow.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────── 2
  {
    id: 'nestjs-setup-cli',
    title: t('التثبيت والـ CLI وهيكل المشروع و main.ts', 'Installation, CLI, Project Structure, and main.ts'),
    summary: t(
      'إزاي تعمل مشروع Nest بالـ CLI، كل ملف في المشروع وظيفته إيه، وإيه اللي بيحصل في `main.ts` وقت الـ bootstrap.',
      'How to create a Nest project with the CLI, what every generated file does, and what happens in `main.ts` during bootstrap.',
    ),
    difficulty: 'beginner',
    minutes: 15,
    group: G,
    prerequisites: ['nestjs-introduction'],
    objectives: [
      t('تعمل مشروع جديد وتشغله في watch mode', 'Create a new project and run it in watch mode'),
      t('تستخدم `nest generate` عشان تعمل resources و modules', 'Use `nest generate` to scaffold resources and modules'),
      t('تفهم كل سطر في `main.ts` وخيارات `NestFactory.create`', 'Understand every line of `main.ts` and the `NestFactory.create` options'),
      t('تنظم المشروع feature-based', 'Organize the project by feature'),
    ],
    sections: [
      sec('install', t('التثبيت وإنشاء المشروع', 'Installing and creating a project'), [
        code('bash', `
          npm i -g @nestjs/cli
          nest new shop-api --package-manager npm --strict
          cd shop-api
          npm run start:dev
        `, {
          notes: [
            [1, 'الـ CLI بيعمل scaffolding و build و watch.', 'The CLI handles scaffolding, building, and watching.'],
            [2, '`--strict` بيفعّل TypeScript strict mode من الأول — اعملها دايمًا.', '`--strict` enables TypeScript strict mode from day one — always use it.'],
            [4, 'بيشغل `nest start --watch`: compile + restart مع كل تعديل.', 'Runs `nest start --watch`: compile and restart on every change.'],
          ],
          output: `
            [Nest] 41213  - LOG [NestFactory] Starting Nest application...
            [Nest] 41213  - LOG [InstanceLoader] AppModule dependencies initialized +8ms
            [Nest] 41213  - LOG [RoutesResolver] AppController {/}: +3ms
            [Nest] 41213  - LOG [RouterExplorer] Mapped {/, GET} route +2ms
            [Nest] 41213  - LOG [NestApplication] Nest application successfully started +1ms
          `,
        }),
        tip(
          'بص على الـ log ده كويس: `InstanceLoader` و `RoutesResolver` و `RouterExplorer` هما الـ internals اللي هنشرحها في [[nestjs-internals-lifecycle]]. الـ log نفسه بيحكيلك الـ bootstrap حصل إزاي.',
          'Read that log carefully: `InstanceLoader`, `RoutesResolver`, and `RouterExplorer` are the internals covered in [[nestjs-internals-lifecycle]]. The log itself narrates how bootstrap happened.',
        ),
        version('Nest 11 بيحتاج Node 20+. لـ builds أسرع استخدم SWC: `nest start -b swc --watch` (أسرع من tsc بحوالي 20 مرة).', 'Nest 11 requires Node 20+. For faster builds use SWC: `nest start -b swc --watch` (roughly 20x faster than tsc).'),
      ]),
      sec('structure', t('هيكل المشروع', 'Project structure'), [
        code('text', `
          shop-api/
          ├── src/
          │   ├── main.ts                 # entry point: bootstrap
          │   ├── app.module.ts           # root module
          │   ├── app.controller.ts
          │   ├── app.service.ts
          │   └── app.controller.spec.ts  # unit test
          ├── test/
          │   └── app.e2e-spec.ts         # e2e test (supertest)
          ├── nest-cli.json               # CLI config (sourceRoot, builder, plugins)
          ├── tsconfig.json
          └── tsconfig.build.json         # excludes tests from the build
        `),
        p(
          'الـ scaffold الافتراضي بسيط. لما المشروع يكبر، اتجه للـ **feature-based structure**: folder لكل feature فيه الـ module والـ controller والـ service والـ DTOs والـ entities بتوعه. الـ folder ده هو حدود الـ module.',
          'The default scaffold is minimal. As the project grows, move to a **feature-based structure**: one folder per feature containing its module, controller, service, DTOs, and entities. That folder is the module boundary.',
        ),
        code('text', `
          src/
          ├── main.ts
          ├── app.module.ts
          ├── common/            # shared guards, filters, interceptors, decorators
          ├── config/            # registerAs() namespaces + env validation
          ├── database/          # DatabaseModule / PrismaModule
          ├── users/
          │   ├── dto/create-user.dto.ts
          │   ├── entities/user.entity.ts
          │   ├── users.controller.ts
          │   ├── users.service.ts
          │   └── users.module.ts
          └── orders/
              └── ...
        `, { title: t('هيكل feature-based لمشروع حقيقي', 'Feature-based structure for a real project') }),
        mistake(
          'تقسيم المشروع لـ `controllers/` و `services/` و `entities/` على مستوى الـ root (layer-based). ده بيبعتر الـ feature الواحدة على 5 folders ويقتل فكرة الـ modules.',
          'Splitting the project into root-level `controllers/`, `services/`, and `entities/` folders (layer-based). That scatters one feature across five folders and defeats the point of modules.',
        ),
      ]),
      sec('cli', t('أوامر الـ CLI', 'CLI commands'), [
        code('bash', `
          nest g resource users          # module + controller + service + DTOs + entity (CRUD)
          nest g module orders
          nest g controller orders --no-spec
          nest g service orders
          nest g guard common/guards/roles
          nest g interceptor common/interceptors/logging
          nest g resource products --dry-run   # preview without writing files
        `, {
          notes: [
            [1, '`resource` بيسألك REST ولا GraphQL ولا microservice وبيعمل CRUD skeleton كامل ويضيفه لـ `AppModule`.', '`resource` asks REST/GraphQL/microservice and generates a full CRUD skeleton, registering it in `AppModule`.'],
            [7, '`--dry-run` بيوريك الملفات اللي هتتعمل من غير ما يكتبها.', '`--dry-run` lists the files it would create without writing them.'],
          ],
        }),
        table(
          [t('الأمر', 'Command'), t('بيعمل إيه', 'What it does')],
          ['nest build', t('compile لـ `dist/` (tsc أو swc أو webpack حسب `nest-cli.json`)', 'Compiles to `dist/` (tsc, swc, or webpack per `nest-cli.json`)')],
          ['nest start --watch', t('build + run + restart مع التعديل', 'Build, run, and restart on change')],
          ['nest start --debug', t('بيشغل الـ Node inspector عشان تعمل debug', 'Starts the Node inspector for debugging')],
          ['nest info', t('versions الـ packages والـ Node — مفيد في bug reports', 'Package and Node versions — useful for bug reports')],
        ),
      ]),
      sec('main-ts', t('main.ts خطوة بخطوة', 'main.ts step by step'), [
        code('typescript', `
          import { NestFactory } from '@nestjs/core';
          import { ValidationPipe, Logger } from '@nestjs/common';
          import { NestExpressApplication } from '@nestjs/platform-express';
          import { AppModule } from './app.module';

          async function bootstrap() {
            const app = await NestFactory.create<NestExpressApplication>(AppModule, {
              bufferLogs: true,
              abortOnError: false,
            });

            app.setGlobalPrefix('api', { exclude: ['health'] });
            app.enableCors({ origin: ['https://shop.example.com'], credentials: true });
            app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
            app.enableShutdownHooks();
            app.set('trust proxy', 1);

            const port = Number(process.env.PORT ?? 3000);
            await app.listen(port, '0.0.0.0');
            Logger.log('API listening on ' + (await app.getUrl()), 'Bootstrap');
          }
          void bootstrap();
        `, {
          notes: [
            [7, '`create` هنا بيعمل scan للـ modules وينشئ كل الـ providers قبل ما يرجع — لو في DI error هيقع هنا.', '`create` scans the modules and instantiates all providers before returning — DI errors surface here.'],
            [8, '`bufferLogs` بيحتفظ بالـ logs لحد ما تركب logger مخصص (زي pino) بـ `app.useLogger()`.', '`bufferLogs` holds logs until you attach a custom logger (e.g. pino) via `app.useLogger()`.'],
            [9, '`abortOnError: false` بيخلي الـ error يتعمله throw بدل `process.exit(1)` — مفيد في الـ tests.', '`abortOnError: false` throws the error instead of `process.exit(1)` — handy in tests.'],
            [12, 'كل الـ routes تبقى `/api/...` ما عدا `/health`.', 'All routes become `/api/...` except `/health`.'],
            [14, 'Global pipe: الـ validation على كل endpoint.', 'Global pipe: validation on every endpoint.'],
            [15, 'بيخلي `SIGTERM` يشغل `onModuleDestroy` و `onApplicationShutdown` — مهم في Docker/Kubernetes.', 'Lets `SIGTERM` trigger `onModuleDestroy` and `onApplicationShutdown` — essential in Docker/Kubernetes.'],
            [16, 'الـ type `NestExpressApplication` هو اللي بيسمحلك تستخدم `app.set` بتاع Express.', 'The `NestExpressApplication` type is what allows Express-specific `app.set`.'],
            [19, 'الـ `0.0.0.0` ضروري جوه container عشان الـ server يسمع من بره.', '`0.0.0.0` is required inside a container so the server is reachable from outside.'],
          ],
          output: '[Nest] LOG [Bootstrap] API listening on http://[::1]:3000',
        }),
        warn(
          '`useGlobalPipes/Guards/Interceptors` في `main.ts` بتتسجل **بره** الـ DI container، فمش هتقدر تحقن فيها services، ومش بتشتغل في الـ e2e tests لو مكررتهاش. البديل: سجلها كـ provider بـ `APP_PIPE` / `APP_GUARD` جوه module (هنشوفه في [[nestjs-request-pipeline]]).',
          '`useGlobalPipes/Guards/Interceptors` in `main.ts` register **outside** the DI container, so they cannot inject services and are not applied in e2e tests unless repeated. The alternative is registering them as `APP_PIPE` / `APP_GUARD` providers inside a module (see [[nestjs-request-pipeline]]).',
        ),
      ]),
      sec('real-world', t('في المشاريع الحقيقية', 'In real projects'), [
        ol(
          ['اعمل `nest new` بـ `--strict` واختار package manager واحد للفريق.', 'Run `nest new` with `--strict` and standardize on one package manager.'],
          ['ضيف `@nestjs/config` و validation للـ env من أول يوم ([[nestjs-config-module]]).', 'Add `@nestjs/config` with env validation from day one ([[nestjs-config-module]]).'],
          ['فعّل SWC في `nest-cli.json` (`"builder": "swc"`) لو المشروع كبير.', 'Enable SWC in `nest-cli.json` (`"builder": "swc"`) for large projects.'],
          ['حط global pipe/filter/guard في `AppModule` بـ `APP_*` tokens بدل `main.ts`.', 'Register global pipes/filters/guards in `AppModule` with `APP_*` tokens instead of `main.ts`.'],
        ),
        best(
          'خلي `main.ts` قصير: إعدادات الـ HTTP adapter بس (CORS، prefix، shutdown hooks، Swagger). أي logic تانية مكانها module.',
          'Keep `main.ts` short: only HTTP-adapter setup (CORS, prefix, shutdown hooks, Swagger). Anything else belongs in a module.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`nest g resource users` بيعمل إيه؟', 'What does `nest g resource users` generate?'),
        options: [t('controller بس', 'Only a controller'), t('module و controller و service و DTOs و entity', 'A module, controller, service, DTOs, and entity'), t('migration للـ database', 'A database migration'), t('Dockerfile', 'A Dockerfile')],
        answer: 1,
        explanation: t('بيعمل CRUD skeleton كامل ويسجل الـ module في الـ AppModule.', 'It generates a full CRUD skeleton and registers the module in AppModule.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `app.enableShutdownHooks()` مهم في production؟', 'Why is `app.enableShutdownHooks()` important in production?'),
        options: [t('بيسرّع الـ startup', 'It speeds up startup'), t('بيخلي signals زي SIGTERM تشغل الـ shutdown lifecycle hooks', 'It makes signals like SIGTERM run the shutdown lifecycle hooks'), t('بيقفل الـ CORS', 'It disables CORS'), t('بيعمل restart تلقائي', 'It restarts automatically')],
        answer: 1,
        explanation: t('من غيره الـ process بتموت من غير ما تقفل الـ DB connections أو تخلص الـ jobs.', 'Without it, the process dies without closing DB connections or finishing jobs.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه الأفضل تسجل global guard بـ `APP_GUARD` بدل `app.useGlobalGuards()`؟', 'Why prefer registering a global guard with `APP_GUARD` over `app.useGlobalGuards()`?'),
        options: [t('أسرع في الـ runtime', 'It is faster at runtime'), t('عشان يبقى جوه الـ DI ويقدر يحقن dependencies', 'It lives inside DI and can inject dependencies'), t('`useGlobalGuards` deprecated', '`useGlobalGuards` is deprecated'), t('مفيش فرق', 'There is no difference')],
        answer: 1,
        explanation: t('الـ instance اللي بتعمله بـ `new` في main.ts بره الـ container.', 'An instance created with `new` in main.ts is outside the container.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('جهّز main.ts لـ production', 'Prepare main.ts for production'),
        difficulty: 'beginner',
        requirements: [
          t('global prefix `api/v1` مع استثناء `health`', 'Global prefix `api/v1` excluding `health`'),
          t('CORS لـ origin واحد من env variable اسمه `WEB_ORIGIN`', 'CORS for a single origin from the `WEB_ORIGIN` env variable'),
          t('shutdown hooks والـ port من `PORT`', 'Shutdown hooks and the port from `PORT`'),
        ],
        solution: {
          lang: 'typescript',
          code: `async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });
  app.enableCors({ origin: process.env.WEB_ORIGIN, credentials: true });
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
}
void bootstrap();`,
        },
        explanation: t('الإعدادات دي بتخص الـ HTTP layer فمكانها main.ts؛ في مشروع حقيقي هتقرا القيم من `ConfigService` بـ `app.get(ConfigService)`.', 'These settings concern the HTTP layer so they belong in main.ts; in a real project read the values via `app.get(ConfigService)`.'),
      },
    ],
    interview: [
      {
        q: t('إيه اللي بيحصل لما تنادي `NestFactory.create(AppModule)`؟', 'What happens when you call `NestFactory.create(AppModule)`?'),
        a: t(
          'بيعمل `NestContainer`، الـ `DependenciesScanner` بيمشي على شجرة الـ modules من `AppModule` ويسجل الـ providers والـ controllers، الـ `InstanceLoader` ينشئ الـ instances بترتيب الـ dependencies، وبعدين بيرجع `NestApplication` ملفوف حوالين الـ HTTP adapter. الـ routes بتتسجل فعليًا في `app.init()` اللي `listen()` بينادي عليه.',
          'It creates a `NestContainer`; the `DependenciesScanner` walks the module tree from `AppModule` registering providers and controllers; the `InstanceLoader` instantiates them in dependency order; then it returns a `NestApplication` wrapping the HTTP adapter. Routes are actually registered during `app.init()`, which `listen()` calls.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('هتنظم مشروع Nest كبير إزاي؟', 'How would you structure a large Nest project?'),
        a: t(
          'Feature-based: folder لكل bounded context (users، orders، billing) فيه module و controller و service و DTOs و persistence. حاجات مشتركة في `common/`، والـ infrastructure (database، config، queues) في modules خاصة بيها. الـ modules تتكلم مع بعض عن طريق الـ exports بس.',
          'Feature-based: one folder per bounded context (users, orders, billing) with its module, controller, service, DTOs, and persistence. Shared pieces go in `common/`, infrastructure (database, config, queues) in dedicated modules. Modules talk only through exports.',
        ),
        level: 'junior',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-introduction', 'nestjs-internals-lifecycle', 'nestjs-modules-controllers-providers', 'nestjs-config-module'],
    realWorld: [
      t('الـ CLI generators بتوحد شكل الكود في الفريق وتقلل الـ code review على الـ boilerplate.', 'CLI generators standardize code shape across the team and reduce boilerplate review.'),
      t('SWC builder بيقلل وقت الـ restart في monorepos كبيرة من ثواني لأجزاء من الثانية.', 'The SWC builder cuts restart time in large monorepos from seconds to fractions of a second.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────── 3
  {
    id: 'nestjs-internals-lifecycle',
    title: t('Nest من جوه: الـ Bootstrap والـ Lifecycle والـ Adapters', 'Nest Internals: Bootstrap, Lifecycle, and Adapters'),
    summary: t(
      'إزاي Nest بيعمل scan للـ modules وينشئ الـ instances ويسجل الـ routes، الـ lifecycle hooks بترتيبها، رحلة الـ request، والفرق بين Express و Fastify adapters.',
      'How Nest scans modules, instantiates providers, and registers routes; the lifecycle hooks in order; the request journey; and the Express vs Fastify adapters.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: G,
    prerequisites: ['nestjs-setup-cli'],
    objectives: [
      t('تشرح دور `NestContainer` و `DependenciesScanner` و `InstanceLoader` و `RouterExplorer`', 'Explain the roles of `NestContainer`, `DependenciesScanner`, `InstanceLoader`, and `RouterExplorer`'),
      t('تستخدم الـ lifecycle hooks صح (`onModuleInit`، `onApplicationShutdown`...)', 'Use lifecycle hooks correctly (`onModuleInit`, `onApplicationShutdown`, ...)'),
      t('ترسم ترتيب الـ request lifecycle كامل', 'Draw the full request lifecycle order'),
      t('تختار بين Express و Fastify adapters', 'Choose between the Express and Fastify adapters'),
    ],
    sections: [
      sec('bootstrap-internals', t('الـ bootstrap من جوه', 'Bootstrap internals'), [
        p(
          'لما تنادي `NestFactory.create(AppModule)` بيحصل 4 مراحل. فهمهم بيخليك تفهم كل error بتشوفه وقت الـ startup.',
          'Calling `NestFactory.create(AppModule)` goes through four phases. Understanding them explains every startup error you will see.',
        ),
        ol(
          ['**Scanning:** الـ `DependenciesScanner` بيبدأ من `AppModule` ويقرا الـ metadata اللي `@Module()` حطها (`imports`، `providers`، `controllers`، `exports`) بـ `Reflect.getMetadata`، ويمشي recursive على كل الـ imports. كل module بياخد token فريد ويتسجل في الـ `NestContainer` كـ `Module` object فيه `Map` للـ providers.', '**Scanning:** the `DependenciesScanner` starts at `AppModule`, reads the metadata `@Module()` stored (`imports`, `providers`, `controllers`, `exports`) via `Reflect.getMetadata`, and recursively walks every import. Each module gets a unique token and is registered in the `NestContainer` as a `Module` object holding a `Map` of providers.'],
          ['**Linking:** بيربط كل module بالـ modules اللي عمل لها import، وبيضيف الـ global modules لكل الـ modules.', '**Linking:** each module is linked to the modules it imports, and global modules are linked to every module.'],
          ['**Instantiation:** الـ `InstanceLoader` بيمشي على كل الـ providers. لكل واحد بيقرا `design:paramtypes` (أنواع الـ constructor params) ويحل كل dependency: يدور في نفس الـ module، بعدين في الـ exports بتاعة الـ imported modules. بيعمل الـ dependencies الأول (depth-first) وبعدين `new` للـ class. الـ default scope هو singleton، فكل instance بتتعمل مرة واحدة وتتخزن.', '**Instantiation:** the `InstanceLoader` walks every provider. For each one it reads `design:paramtypes` (constructor param types) and resolves each dependency: first in the same module, then in the exports of imported modules. It builds dependencies first (depth-first), then calls `new` on the class. The default scope is singleton, so each instance is created once and cached.'],
          ['**Route registration (في `init()`):** الـ `RoutesResolver` بيلف على الـ controllers، والـ `RouterExplorer` بيقرا metadata الـ `@Get/@Post` (path + method) لكل method، ويبني handler ملفوف بالـ guards والـ interceptors والـ pipes والـ filters، ويسجله على الـ HTTP adapter (`router.get(path, handler)` في Express).', '**Route registration (in `init()`):** the `RoutesResolver` iterates controllers, and the `RouterExplorer` reads `@Get/@Post` metadata (path + method) on each method, builds a handler wrapped with guards, interceptors, pipes, and filters, and registers it on the HTTP adapter (`router.get(path, handler)` on Express).'],
        ),
        diagram(`
          flowchart LR
            A["NestFactory.create AppModule"] --> B["NestContainer"]
            B --> C["DependenciesScanner: read @Module metadata recursively"]
            C --> D["Link imports and global modules"]
            D --> E["InstanceLoader: read design:paramtypes, resolve, new"]
            E --> F["onModuleInit hooks"]
            F --> G["RoutesResolver + RouterExplorer: map routes on adapter"]
            G --> H["onApplicationBootstrap hooks"]
            H --> I["adapter.listen port"]
        `, t('مراحل الـ bootstrap بالترتيب — دي نفس سطور الـ log اللي بتشوفها وقت التشغيل.', 'Bootstrap phases in order — the same lines you see in the startup log.')),
        code('typescript', `
          // What @Injectable + emitDecoratorMetadata produce (simplified compiled JS)
          let OrdersService = class OrdersService {
            constructor(users, payments) { this.users = users; this.payments = payments; }
          };
          OrdersService = __decorate([
            Injectable(),
            __metadata('design:paramtypes', [UsersService, PaymentsService]),
          ], OrdersService);

          // Roughly what the InstanceLoader does:
          const deps = Reflect.getMetadata('design:paramtypes', OrdersService); // [UsersService, PaymentsService]
          const args = deps.map((token) => moduleRef.resolve(token));           // look up / create
          const instance = new OrdersService(...args);
        `, {
          title: t('الـ reflect-metadata في الـ compiled output', 'reflect-metadata in the compiled output'),
          notes: [
            [7, 'الـ compiler كتب أنواع الـ constructor params كـ class references حقيقية في الـ runtime.', 'The compiler wrote the constructor parameter types as real class references at runtime.'],
            [11, 'الـ class نفسه هو الـ injection token — عشان كده interfaces ماينفعش تبقى tokens (مش موجودة في الـ runtime).', 'The class itself is the injection token — which is why interfaces cannot be tokens (they do not exist at runtime).'],
          ],
        }),
        info(
          'مقارنة بـ Express: في Express الـ "module system" هو `require` cache — كل ملف singleton بالـ path بتاعه، والـ wiring بإيدك. في Nest الـ singleton بالـ **token** جوه module، والـ container هو اللي بيعمل الـ wiring. ده اللي بيخلي تبديل implementation (mock، Redis بدل memory) سطر واحد بدل تعديل كل الـ imports.',
          'Compared with Express: in Express the "module system" is the `require` cache — each file is a singleton keyed by its path, and you wire things by hand. In Nest, singletons are keyed by **token** inside a module and the container does the wiring. That is why swapping an implementation (a mock, Redis instead of memory) is one line instead of editing every import.',
        ),
        version('Nest 11 غيّر طريقة توليد الـ module tokens (بقت بتعتمد على object references بدل hashing الـ metadata) وده سرّع الـ startup بشكل ملحوظ في التطبيقات الكبيرة اللي فيها dynamic modules كتير.', 'Nest 11 changed how module tokens are generated (object references instead of hashing metadata), noticeably speeding up startup in large apps with many dynamic modules.'),
      ]),
      sec('app-lifecycle', t('الـ application lifecycle hooks', 'Application lifecycle hooks'), [
        table(
          ['Hook', t('امتى بيتنادى', 'When it runs'), t('استخدام نموذجي', 'Typical use')],
          ['onModuleInit()', t('بعد ما dependencies الـ module تتحل', 'After the module\'s dependencies are resolved'), t('connect لـ DB، تسخين cache', 'Connect to the DB, warm a cache')],
          ['onApplicationBootstrap()', t('بعد ما كل الـ modules تعمل init، قبل الـ listen', 'After all modules initialize, before listening'), t('تسجيل cron jobs، التأكد من الـ config', 'Register cron jobs, verify config')],
          ['onModuleDestroy()', t('أول ما يجي shutdown signal', 'When a shutdown signal arrives'), t('وقف استقبال jobs جديدة', 'Stop accepting new jobs')],
          ['beforeApplicationShutdown(signal)', t('بعد ما كل الـ onModuleDestroy تخلص', 'After all onModuleDestroy hooks finish'), t('استنى الـ requests الشغالة', 'Wait for in-flight requests')],
          ['onApplicationShutdown(signal)', t('بعد ما الـ connections تتقفل', 'After connections are closed'), t('قفل الـ DB pool والـ Redis', 'Close the DB pool and Redis')],
        ),
        code('typescript', `
          @Injectable()
          export class RedisService implements OnModuleInit, OnApplicationShutdown {
            private client!: Redis;
            private readonly logger = new Logger(RedisService.name);

            async onModuleInit() {
              this.client = new Redis(process.env.REDIS_URL!);
              await this.client.ping();
              this.logger.log('Redis connected');
            }

            async onApplicationShutdown(signal?: string) {
              this.logger.log('Closing Redis because of ' + signal);
              await this.client.quit();
            }
          }
        `, {
          notes: [
            [6, 'لو الـ hook رجع Promise، Nest بيستنى قبل ما يكمل الـ bootstrap.', 'If the hook returns a Promise, Nest awaits it before continuing bootstrap.'],
            [13, 'بيشتغل بس لو عملت `app.enableShutdownHooks()` أو `app.close()`.', 'Runs only if you called `app.enableShutdownHooks()` or `app.close()`.'],
          ],
          output: `
            [RedisService] Redis connected
            ^C
            [RedisService] Closing Redis because of SIGINT
          `,
        }),
        version('من Nest 11 الـ termination hooks (`onModuleDestroy`، `beforeApplicationShutdown`، `onApplicationShutdown`) بتتنفذ بترتيب **عكسي** للـ init: الـ module اللي اتعمل الأول بيتقفل الآخر — زي ما الـ DB لازم يفضل مفتوح لحد ما الـ services اللي بتستخدمه تخلص.', 'Since Nest 11 the termination hooks (`onModuleDestroy`, `beforeApplicationShutdown`, `onApplicationShutdown`) run in **reverse** init order: the module initialized first shuts down last — just as the DB must stay open until the services using it finish.'),
        warn('الـ lifecycle hooks مش بتتنادى على الـ request-scoped providers.', 'Lifecycle hooks are not called on request-scoped providers.'),
      ]),
      sec('request-lifecycle', t('رحلة الـ request', 'The request lifecycle'), [
        p(
          'كل request بيعدي على نفس الطابور بالترتيب ده. افتكره زي طابور البنك: الأمن على الباب (middleware)، بعدين موظف الاستقبال يتأكد إنك عميل (guard)، بعدين حد بيسجل وقت دخولك (interceptor)، بعدين يراجع الورق (pipe)، وبعدين الموظف المختص (handler).',
          'Every request passes through the same queue in this order. Picture a bank: security at the door (middleware), reception checks you are a customer (guard), someone records your arrival time (interceptor), your paperwork is checked (pipe), then the clerk serves you (handler).',
        ),
        diagram(`
          flowchart TB
            R["Incoming request"] --> M1["Global middleware"]
            M1 --> M2["Module-bound middleware"]
            M2 --> G1["Guards: global, controller, route"]
            G1 --> I1["Interceptors BEFORE: global, controller, route"]
            I1 --> P1["Pipes: global, controller, route, param"]
            P1 --> H["Route handler"]
            H --> S["Service / Repository"]
            S --> H
            H --> I2["Interceptors AFTER: route, controller, global"]
            I2 --> F["Exception filters if anything threw: route, controller, global"]
            F --> RES["Response"]
            I2 --> RES
        `, t('ترتيب الـ request lifecycle في Nest. الـ filters بتشتغل بس لو حصل exception في أي مرحلة بعد الـ middleware.', 'Nest request lifecycle order. Filters run only if an exception is thrown in any stage after middleware.')),
        p(
          'التفاصيل الكاملة لكل مرحلة في [[nestjs-request-pipeline]]. الخلاصة دلوقتي: الـ middleware ما يعرفش هيتنادى أنهي handler، لكن الـ guards والـ interceptors بيعرفوا (عن طريق `ExecutionContext`)، وده سبب إن الـ authorization في guard مش middleware.',
          'Each stage is covered in depth in [[nestjs-request-pipeline]]. Key point for now: middleware does not know which handler will run, but guards and interceptors do (via `ExecutionContext`) — which is why authorization belongs in a guard, not middleware.',
        ),
      ]),
      sec('adapters', t('Express adapter مقابل Fastify adapter', 'Express adapter vs Fastify adapter'), [
        p(
          'Nest مش بيكلم Express مباشرة؛ بيكلم `AbstractHttpAdapter`. فيه implementation لـ Express (`@nestjs/platform-express`، الـ default) وواحد لـ Fastify (`@nestjs/platform-fastify`). كودك (controllers، guards...) مش بيتغير — إلا لو استخدمت `@Req()` / `@Res()` واعتمدت على API خاص بـ Express.',
          'Nest never talks to Express directly; it talks to an `AbstractHttpAdapter`. There is an Express implementation (`@nestjs/platform-express`, the default) and a Fastify one (`@nestjs/platform-fastify`). Your code (controllers, guards, ...) does not change — unless you use `@Req()` / `@Res()` and rely on Express-specific APIs.',
        ),
        code('typescript', `
          import { NestFactory } from '@nestjs/core';
          import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
          import { AppModule } from './app.module';

          async function bootstrap() {
            const app = await NestFactory.create<NestFastifyApplication>(
              AppModule,
              new FastifyAdapter({ logger: false, trustProxy: true }),
            );
            await app.listen({ port: 3000, host: '0.0.0.0' });
          }
          void bootstrap();
        `, {
          title: t('التحويل لـ Fastify', 'Switching to Fastify'),
          notes: [
            [8, 'الـ adapter بياخد options بتاعة Fastify نفسه.', 'The adapter accepts Fastify\'s own options.'],
            [10, 'Fastify بيسمع على `127.0.0.1` افتراضيًا — لازم `0.0.0.0` في Docker.', 'Fastify listens on `127.0.0.1` by default — `0.0.0.0` is required in Docker.'],
          ],
        }),
        table(
          [t('المعيار', 'Criterion'), 'Express 5 (default)', 'Fastify 5'],
          [t('الـ throughput', 'Throughput'), t('كويس', 'Good'), t('تقريبًا ضعف Express في benchmarks بسيطة', 'Roughly 2x Express in simple benchmarks')],
          [t('الـ middleware ecosystem', 'Middleware ecosystem'), t('ضخم (passport، multer، helmet...)', 'Huge (passport, multer, helmet, ...)'), t('plugins خاصة (`@fastify/*`)، والـ Express middleware محتاج `@fastify/middie`', 'Dedicated plugins (`@fastify/*`); Express middleware needs `@fastify/middie`')],
          [t('رفع الملفات', 'File uploads'), t('`FileInterceptor` (multer) built-in', '`FileInterceptor` (multer) built in'), t('محتاج `@fastify/multipart`', 'Needs `@fastify/multipart`')],
          [t('صيغة الـ wildcard', 'Wildcard syntax'), t('path-to-regexp v8: `*splat`', 'path-to-regexp v8: `*splat`'), t('find-my-way: `*`', 'find-my-way: `*`')],
          [t('امتى تختاره', 'When to choose'), t('الـ default لمعظم المشاريع', 'Default for most projects'), t('APIs throughput عالي، latency حساسة', 'High-throughput, latency-sensitive APIs')],
        ),
        version('Nest 11 = Express 5: الـ wildcards لازم يبقى ليها اسم (`/files/*path`)، الـ optional params بقت `{/:id}`، والـ query parser الافتراضي بقى `simple` (لو محتاج nested objects زي `?filter[a]=1` اعمل `app.set(\'query parser\', \'extended\')`).', 'Nest 11 = Express 5: wildcards must be named (`/files/*path`), optional params become `{/:id}`, and the default query parser is now `simple` (for nested objects like `?filter[a]=1`, call `app.set(\'query parser\', \'extended\')`).'),
        mistake(
          'إنك تستخدم `@Res()` و `res.json()` في كل حتة: ده بيربطك بـ Express ويوقف الـ interceptors من إنها تعدل الـ response. خليك على `return` للـ data.',
          'Using `@Res()` and `res.json()` everywhere: it ties you to Express and stops interceptors from transforming the response. Prefer returning data.',
        ),
        best(
          'ابدأ بـ Express. انقل لـ Fastify بس لما الـ profiling يثبت إن الـ HTTP layer هو الـ bottleneck — غالبًا الـ DB هو اللي بطيء مش الـ framework.',
          'Start with Express. Move to Fastify only when profiling proves the HTTP layer is the bottleneck — usually the database is slow, not the framework.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('مين المسؤول عن قراءة `design:paramtypes` وإنشاء الـ providers؟', 'Which component reads `design:paramtypes` and instantiates providers?'),
        options: [t('RouterExplorer', 'RouterExplorer'), t('InstanceLoader (بمساعدة الـ Injector)', 'InstanceLoader (with the Injector)'), t('HttpAdapter', 'HttpAdapter'), t('ValidationPipe', 'ValidationPipe')],
        answer: 1,
        explanation: t('الـ InstanceLoader بيلف على الـ modules والـ Injector بيحل الـ constructor params ويعمل `new`.', 'The InstanceLoader iterates modules and the Injector resolves constructor params and calls `new`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي ترتيب صح؟', 'Which order is correct?'),
        options: [t('Guard ← Middleware ← Pipe ← Interceptor', 'Guard → Middleware → Pipe → Interceptor'), t('Middleware ← Guard ← Interceptor ← Pipe ← Handler', 'Middleware → Guard → Interceptor → Pipe → Handler'), t('Pipe ← Guard ← Handler ← Middleware', 'Pipe → Guard → Handler → Middleware'), t('Interceptor ← Middleware ← Guard ← Handler', 'Interceptor → Middleware → Guard → Handler')],
        answer: 1,
        explanation: t('Middleware الأول، بعدين guards، بعدين interceptors (before)، بعدين pipes، بعدين الـ handler.', 'Middleware first, then guards, then interceptors (before), then pipes, then the handler.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في Nest 11، ترتيب `onApplicationShutdown` بالنسبة لترتيب الـ init؟', 'In Nest 11, how are `onApplicationShutdown` hooks ordered relative to init?'),
        options: [t('نفس الترتيب', 'Same order'), t('عكس الترتيب', 'Reverse order'), t('عشوائي', 'Random'), t('بالتوازي كلهم', 'All in parallel')],
        answer: 1,
        explanation: t('Nest 11 عكس ترتيب الـ termination hooks عشان الـ dependencies تتقفل بعد اللي بيستخدمها.', 'Nest 11 reversed termination order so dependencies close after their consumers.'),
        difficulty: 'advanced',
      },
      {
        q: t('ليه interface ماينفعش تبقى injection token من غير `@Inject()`؟', 'Why can an interface not be an injection token without `@Inject()`?'),
        options: [t('عشان Nest مش بيدعم interfaces', 'Because Nest does not support interfaces'), t('عشان الـ interfaces بتتمسح وقت الـ compile ومش موجودة في `design:paramtypes`', 'Because interfaces are erased at compile time and absent from `design:paramtypes`'), t('عشان الـ interfaces بطيئة', 'Because interfaces are slow'), t('ينفع عادي', 'It works fine')],
        answer: 1,
        explanation: t('الـ metadata بيكتب `Object` مكان الـ interface، فالـ container مش هيعرف يحقن إيه.', 'The metadata records `Object` for an interface, so the container cannot know what to inject.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('service بـ graceful shutdown', 'A service with graceful shutdown'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل `JobsService` عنده `setInterval` بيطبع "tick" كل ثانية', 'Create `JobsService` with a `setInterval` that logs "tick" every second'),
          t('يبدأ في `onApplicationBootstrap` ويتوقف في `onModuleDestroy`', 'Start it in `onApplicationBootstrap` and stop it in `onModuleDestroy`'),
          t('اتأكد إن Ctrl+C بيوقفه بشكل نظيف', 'Ensure Ctrl+C stops it cleanly'),
        ],
        hints: [t('من غير `enableShutdownHooks()` الـ hook مش هيتنادى', 'Without `enableShutdownHooks()` the hook is never called')],
        solution: {
          lang: 'typescript',
          code: `@Injectable()
export class JobsService implements OnApplicationBootstrap, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  private readonly logger = new Logger(JobsService.name);

  onApplicationBootstrap() {
    this.timer = setInterval(() => this.logger.log('tick'), 1000);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
    this.logger.log('jobs stopped');
  }
}
// main.ts: app.enableShutdownHooks();`,
        },
        explanation: t('`onApplicationBootstrap` بيضمن إن كل الـ modules جاهزة قبل البداية، و`onModuleDestroy` أول hook في الـ shutdown فبيوقف الشغل الجديد بدري.', '`onApplicationBootstrap` guarantees all modules are ready before starting, and `onModuleDestroy` is the first shutdown hook, so new work stops early.'),
      },
    ],
    interview: [
      {
        q: t('اشرح إزاي Nest بيعرف يحقن `UsersService` في constructor الـ controller.', 'Explain how Nest knows to inject `UsersService` into a controller constructor.'),
        a: t(
          'الـ TypeScript compiler مع `emitDecoratorMetadata` بيكتب `design:paramtypes = [UsersService]` على الـ class لأن عليه decorator. وقت الـ bootstrap الـ Injector بيقرا الـ metadata دي بـ `Reflect.getMetadata`، يدور على provider بالـ token `UsersService` في نفس الـ module أو في exports الـ imported modules، ينشئه لو مش موجود (singleton)، ويعمل `new UsersController(usersServiceInstance)`.',
          'With `emitDecoratorMetadata`, the TypeScript compiler writes `design:paramtypes = [UsersService]` onto the class because it is decorated. At bootstrap the Injector reads that metadata via `Reflect.getMetadata`, looks for a provider with the `UsersService` token in the same module or in imported modules\' exports, creates it if needed (singleton), and calls `new UsersController(usersServiceInstance)`.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه اللي يحصل لو الـ service مش exported؟', 'What happens if the service is not exported?')],
      },
      {
        q: t('امتى تنقل من Express لـ Fastify adapter؟', 'When would you switch from the Express to the Fastify adapter?'),
        a: t(
          'لما الـ profiling يوري إن الـ overhead بتاع الـ HTTP layer مهم (endpoints خفيفة جدًا بـ RPS عالي) وأنا مش معتمد على Express middleware معين. لازم أراجع: `@Req/@Res` usage، رفع الملفات (multipart)، الـ wildcard routes، و passport.',
          'When profiling shows HTTP-layer overhead matters (very light endpoints at high RPS) and I do not depend on specific Express middleware. I would audit `@Req/@Res` usage, file uploads (multipart), wildcard routes, and passport.',
        ),
        level: 'advanced',
        kind: 'scenario',
      },
      {
        q: t('`onModuleInit` و `onApplicationBootstrap` الفرق بينهم إيه؟', 'What is the difference between `onModuleInit` and `onApplicationBootstrap`?'),
        a: t(
          '`onModuleInit` بيتنادى لكل module أول ما الـ dependencies بتاعته تجهز، فممكن modules تانية لسه ماعملتش init. `onApplicationBootstrap` بيتنادى بعد ما **كل** الـ modules تعمل init، فهو المكان الآمن لأي حاجة محتاجة التطبيق كله جاهز.',
          '`onModuleInit` runs per module as soon as its dependencies are ready, so other modules may not be initialized yet. `onApplicationBootstrap` runs after **all** modules initialize, making it the safe place for anything that needs the whole app ready.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['nestjs-dependency-injection', 'nestjs-request-pipeline', 'nestjs-setup-cli', 'node'],
    realWorld: [
      t('Kubernetes بيبعت SIGTERM قبل ما يقتل الـ pod؛ الـ shutdown hooks هي اللي بتمنع ضياع الـ requests والـ jobs.', 'Kubernetes sends SIGTERM before killing a pod; shutdown hooks prevent lost requests and jobs.'),
      t('فهم سطور `InstanceLoader` في الـ log بيخليك تحل أخطاء «can\'t resolve dependencies» في دقيقة.', 'Understanding the `InstanceLoader` log lines lets you fix "can\'t resolve dependencies" errors in a minute.'),
    ],
  },
];

export default lessons;
