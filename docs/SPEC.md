# Curriculum Topic Specification

Every topic listed for a module MUST be covered by that module's lessons (group related topics into lessons;
a typical module has 5–10 lessons, big ones like Angular/Laravel 15–25). Module ids in parentheses.

## Stage 1 — Web Development Foundations

### 1. How the Web Works (`web`)
Internet; World Wide Web; how websites work; client vs server; browser vs web server; DNS; IP addresses; domain names;
HTTP vs HTTPS; request and response; HTTP methods; status codes; headers; request body; cookies; web hosting;
frontend vs backend; static vs dynamic websites; how a browser loads a page; basic rendering process (DOM, CSSOM,
render tree, layout, paint, composite). MUST include a complete step-by-step "what happens when you type a URL" walkthrough with diagram.

### 2. HTML (`html`)
What is HTML; document structure; DOCTYPE; head and body; elements and attributes; semantic vs non-semantic; headings,
paragraphs; links; images; lists; tables; forms; input types; labels and validation; buttons; audio and video; iframes;
entities; meta tags; SEO fundamentals; accessibility; HTML5 features; data attributes; block vs inline; void elements;
script loading async vs defer. Practical examples + interview questions. Diagram of document structure.

### 3. CSS (`css`)
Syntax; selectors; specificity; cascade; inheritance; box model (content, padding, border, margin); box-sizing; display
(block, inline, inline-block); positioning static/relative/absolute/fixed/sticky; z-index; stacking context; overflow;
units px % em rem vh vw fr; colors and backgrounds; typography; borders and shadows; pseudo-classes; pseudo-elements;
combinators; attribute selectors; Flexbox; Grid; auto-fit vs auto-fill; minmax(); responsive design & media queries
(brief, link to responsive); mobile-first; CSS variables; transitions; animations; transforms; CSS functions (calc,
clamp, min, max, var); BEM; CSS Modules; accessibility; best practices. Flexbox and Grid with visual examples + playgrounds. Box model diagram.

### 4. Responsive Web Design (`responsive`)
What is responsive design; mobile-first vs desktop-first; breakpoints; media queries; fluid layouts; relative units;
responsive typography (clamp); responsive images (srcset, sizes, picture); Flexbox & Grid for responsive layouts;
container queries; common problems; testing across devices. Practical responsive layouts (playgrounds).

### 5. JavaScript Fundamentals (`js-basics`)
What is JS; runtime; var/let/const; data types; primitive vs reference; type coercion; operators; conditionals; loops;
functions; declarations vs expressions; arrow functions; parameters/return; arrays; objects; array methods; object
methods; destructuring; spread/rest; template literals; optional chaining; nullish coalescing; error handling; modules import/export.

### 6. Advanced JavaScript (`js-advanced`)
Scope (global, function, block); hoisting; TDZ; closures; lexical environment; execution context; call stack; `this`;
regular vs arrow functions; bind/call/apply; higher-order functions; callbacks; map/filter/reduce/find/some/every;
prototypes; prototype chain; classes; inheritance; encapsulation (#private); getters/setters; memory management; garbage
collection. Step-by-step internal behavior; diagrams for execution context, call stack, closures.

### 7. Async JavaScript and Browser APIs (`browser`)
Sync vs async; callbacks; callback hell; promises; promise states; then/catch/finally; async/await; Promise.all,
allSettled, race, any; event loop; microtasks vs macrotasks; setTimeout; setInterval; Fetch API; AbortController; DOM;
DOM manipulation; event handling; bubbling and capturing; event delegation; localStorage; sessionStorage; cookies; browser
rendering; reflow and repaint; debouncing; throttling. Event-loop examples with OUTPUT PREDICTIONS; promise lifecycle diagram; event loop diagram.

### 8. Git and GitHub (`git`)
Version control; Git vs GitHub; repositories; working directory; staging area; commits; branches; merge; rebase; merge
conflicts; pull requests; code reviews; Git workflow (GitHub flow / trunk-based); .gitignore; useful commands; conventional commits; team collaboration.

## Stage 2 — Modern Frontend

### 9. TypeScript (`typescript`)
What/why; TS vs JS; annotations; inference; primitives; arrays; tuples; enums (and `as const` alternative); any vs
unknown; never; void; union; intersection; literal types; type aliases; interfaces; type vs interface; optional;
readonly; function types; overloading; generics; constraints; keyof; typeof; indexed access; Partial, Required, Pick,
Omit, Record, Exclude, Extract, ReturnType, Parameters; narrowing; type guards; discriminated unions; mapped types;
conditional types (infer); declaration files; modules; strict mode / tsconfig.

### 10. Tailwind CSS (`tailwind`)
Utility-first; installation (Tailwind v4 with `@import "tailwindcss"` and Vite plugin; mention v3 config differences);
configuration (`@theme` in v4, tailwind.config.js in v3); utility classes; responsive & breakpoints; flex; grid; spacing;
typography; colors; borders; shadows; positioning; sizing; hover/focus states; dark mode; customization; theme config;
arbitrary values; reusable components (@apply vs components); conditional classes (clsx/tailwind-merge); Tailwind with
Angular; Tailwind with React; Tailwind vs Bootstrap vs plain CSS. Real UI examples (cards, navbars, forms).

### 11. Angular (`angular`) — in-depth, target Angular 19/20 (mark version features)
Fundamentals: what is Angular; history; Angular vs AngularJS; architecture; CLI; project structure; components;
templates; data binding; interpolation; property binding; event binding; two-way binding; directives; structural vs
attribute; pipes; services; DI; providers; hierarchical injectors; lifecycle hooks; component communication; input &
output; ViewChild & ContentChild.
Modern Angular: standalone components & APIs; signals; signal(); computed(); effect(); linkedSignal(); signal inputs;
model inputs; outputs (output()); RxJS interop (toSignal/toObservable); afterNextRender; afterEveryRender (formerly
afterRender); change detection; OnPush; zoneless; deferrable views; @if; @for; @switch; @defer.
RxJS: observables; observers; subscriptions; Subject; BehaviorSubject; ReplaySubject; AsyncSubject; operators: map,
filter, tap, switchMap, mergeMap, concatMap, exhaustMap, combineLatest, forkJoin, debounceTime, distinctUntilChanged,
catchError, retry, takeUntil (and takeUntilDestroyed); subscription management; memory leaks; Observable vs Promise;
Signals vs RxJS. Explain when & why for each operator with practical scenarios (search box, save button, etc.).
Advanced: routing; lazy loading; guards (functional); resolvers; HttpClient; interceptors (functional); error handling;
template-driven forms; reactive forms (typed); custom validators; dynamic forms; state management; NgRx (incl. SignalStore
mention); SSR; hydration (incremental hydration); SEO; performance; dynamic components; content projection; view
encapsulation; custom directives; custom pipes; i18n; testing; Nx monorepo; libraries; shared code; feature-based
architecture; best practices. Diagrams: architecture, change detection, RxJS flattening operators. Realistic app examples.
Use `group` for: Fundamentals / Modern Angular / RxJS / Advanced.

### 12. React (`react`) — target React 19
Fundamentals; components; JSX; props; state; events; conditional rendering; lists & keys; forms; controlled vs
uncontrolled; lifecycle (in hooks terms); useState; useEffect; useRef; useMemo; useCallback; useContext; useReducer;
custom hooks; React Router; Context API; Redux (Redux Toolkit); Zustand; TanStack Query; virtual DOM; reconciliation;
rendering; React.memo; memoization (and React Compiler note); concurrent rendering (useTransition, useDeferredValue);
error boundaries; Suspense; lazy loading; code splitting; Server Components fundamentals; React 19 actions/use();
testing; performance; architecture; best practices. Angular vs React comparisons. Rendering diagram.

### 13. Next.js (`nextjs`) — target Next.js 15/16 App Router
What/why; React vs Next.js; project structure; App Router; Pages Router overview; file-based routing; layouts; pages;
nested routes; dynamic routes; route groups; loading UI; error handling; not-found; Server Components; Client
Components; Server Actions; data fetching; SSR; SSG; ISR; CSR; hydration; Metadata API; SEO; next/image; next/font;
middleware; API routes (pages) vs route handlers (app); authentication; caching (note caching defaults changed in v15);
revalidation; deployment; performance. Rendering strategy comparison table + diagram.

### 14. Frontend Architecture and Performance (`fe-arch`)
Component architecture; feature-based architecture; reusable components; separation of concerns; state management;
API layer; folder structure; design systems; micro frontends; code splitting; lazy loading; bundle optimization; tree
shaking; memoization; rendering optimization; Web Vitals (LCP, INP, CLS); accessibility; SEO; frontend security (XSS,
CSP); testing strategies.

## Stage 3 — Backend Foundations

### 15. Backend Fundamentals (`backend-basics`)
What is backend; frontend vs backend; client-server architecture; request lifecycle; HTTP; HTTPS; methods; status
codes; headers; body; REST APIs; JSON; authentication vs authorization; sessions; cookies; JWT; middleware; routing;
controllers; services; data access layer; environment variables; error handling; logging. Explain how backend apps
work internally (diagram of the layered request lifecycle).

### 16. HTTP and Networking (`http`)
OSI/TCP-IP model simplified; TCP vs UDP; 3-way handshake; TLS handshake & certificates; HTTP/1.1 vs HTTP/2 vs HTTP/3
(QUIC); persistent connections; anatomy of request/response; important headers (Content-Type, Authorization, Cache-Control,
ETag, Accept, User-Agent, Set-Cookie); cookies attributes (HttpOnly, Secure, SameSite); CORS & preflight; HTTP caching
(Cache-Control, ETag, 304); content negotiation & compression; WebSockets & SSE vs polling; proxies, reverse proxies; curl/devtools for debugging.

### 17. Node.js (`node`) — Node 22/24 LTS
What is Node; V8; architecture; event loop phases; libuv & thread pool; single-threaded model; non-blocking I/O;
CommonJS vs ES modules; npm; package.json; dependencies vs devDependencies; fs; path; http module; events
(EventEmitter); streams; buffers; process; env vars (incl. --env-file); error handling; worker threads; child
processes; clustering; performance; security. Node architecture diagram.

### 18. Express.js (`express`) — Express 5
What is Express; server; routing; route params; query params; req/res; middleware; built-in; custom; error-handling
middleware (Express 5 async errors); controllers; services; routes; models; MVC; REST APIs; status codes; validation
(zod); authentication; authorization; JWT; password hashing (bcrypt/argon2); cookies; CORS; rate limiting; file upload
(multer); pagination; filtering; sorting; logging (pino); Express with MongoDB & Mongoose; API testing (supertest);
project structure; security best practices (helmet). Build a practical REST API step by step. Request lifecycle diagram.

### 19. PHP Fundamentals (`php`) — PHP 8.3/8.4
Basics: what is PHP; history & versions; how PHP works (request lifecycle, PHP-FPM); PHP vs JS vs Node; client vs
server side; setup; syntax; variables & constants; types; casting; operators; conditions (match); loops; functions;
params & return types; anonymous functions; arrow functions; closures; scope; superglobals; arrays; array functions;
strings; date/time; include vs require; error handling; exceptions.
Advanced: sessions & cookies; form handling; file uploads; filesystem; JSON; HTTP requests; cURL; PDO; MySQLi;
prepared statements; SQL injection prevention; password_hash; authentication; Composer; PSR standards; PSR-4; env vars;
php.ini; PHP-FPM; OPcache; performance; security.
DB integration: connecting to MySQL; CRUD; relationships; transactions; prepared statements; pagination; query
optimization; repository pattern. Build a practical REST API with core PHP + MySQL. PHP request lifecycle diagram.

### 20. Object-Oriented PHP (`php-oop`)
Classes & objects; properties & methods; constructors (promotion) & destructors; access modifiers; encapsulation;
readonly properties/classes; inheritance; polymorphism; abstraction; interfaces; abstract classes; traits; static
members; namespaces; autoloading; magic methods; enums (8.1); dependency injection; SOLID principles in PHP.

### 21. Laravel (`laravel`) — Laravel 12 (mark 11+ structure changes, e.g. bootstrap/app.php)
Comprehensive. Use `group` for: Fundamentals / Routing & Controllers / Blade / Database & Eloquent / API Development /
Auth & Authorization / Advanced / Architecture & Testing / Security / Performance & Deployment / Projects.
Fundamentals: what/why; vs core PHP; vs Express; architecture; structure; installation; Composer; Artisan; .env; service
container; service providers; facades; request lifecycle (diagram); MVC.
Routing: basic; params; optional; named; groups; middleware; resource controllers; invokable; route model binding; API routes; route caching.
Blade: syntax; inheritance; layouts; components; slots; directives; conditionals; loops; includes.
DB/Eloquent: config; migrations; seeders; factories; models; CRUD; mass assignment; 1-1; 1-many; many-many; has-one-through;
has-many-through; polymorphic; eager loading; lazy loading; N+1; query builder; scopes; accessors/mutators (Attribute);
casts; soft deletes; transactions; indexes; query optimization.
API: REST; API resources; resource collections; validation; form requests; responses; status codes; pagination;
filtering; sorting; versioning; error/exception handling; documentation; rate limiting.
Auth: authn vs authz; Laravel auth (starter kits); Sanctum; Passport; token vs session auth; middleware; gates; policies;
roles & permissions (spatie/laravel-permission); hashing; email verification; password reset; secure API auth. Sanctum vs Passport and when to use each.
Advanced: container; DI; providers; events & listeners; observers; jobs & queues; workers; failed jobs; scheduling;
notifications; mail; storage; caching; Redis; broadcasting; WebSockets (Reverb); transactions; locks; HTTP client; API
integration; localization; logging; config caching.
Architecture: MVC; service layer; repository; DTOs; actions; form requests; resources; DI; SOLID; clean architecture;
modular apps; testing (unit, feature, database, mocking, factories — Pest & PHPUnit).
Security: CSRF; XSS; SQLi; mass assignment; auth security; authorization; rate limiting; secure uploads; CORS; secrets; OWASP Top 10.
Performance/deploy: query optimization; eager loading; caching; Redis; queues; config/route/view caching; OPcache;
Octane; PHP-FPM; Nginx; Docker; deployment; production config; monitoring & logging.
Projects walkthroughs: 1 Auth REST API; 2 E-commerce backend; 3 Blog management API; 4 Role & permission system; 5 File
upload system; 6 Notification system; 7 Background job processing — each explaining DB design, models, relationships,
controllers, services, validation, security, testing, deployment.

## Stage 4 — Databases

### 22. Database Fundamentals (`db-basics`)
What is a database; DBMS; relational vs non-relational; tables/rows/columns; schema; primary keys; foreign keys;
relationships; design; normalization (1NF–3NF, BCNF brief); denormalization; indexes (B-tree intuition); transactions;
ACID; consistency; isolation; query optimization basics. ER diagram examples.

### 23. SQL and Relational Databases (`sql`)
Syntax; SELECT; INSERT; UPDATE; DELETE; WHERE; ORDER BY; GROUP BY; HAVING; JOINs (INNER, LEFT, RIGHT, FULL); subqueries;
aggregates; constraints; indexes; views; stored procedures; transactions; isolation levels (with anomalies); deadlocks;
migrations; MySQL; PostgreSQL (differences); window functions & CTEs as bonus. Practical queries with sample tables & outputs; design exercises.

### 24. MongoDB and NoSQL (`mongodb`)
Fundamentals: what; vs SQL; documents/collections; BSON vs JSON; Atlas; local setup; structure.
CRUD: insertOne, insertMany, find, findOne, updateOne, updateMany, replaceOne, deleteOne, deleteMany; query operators; projection; sorting; pagination.
Modeling: embedded; references; 1-1; 1-many; many-many; normalization vs denormalization.
Aggregation: pipeline; $match $group $project $sort $limit $skip $lookup $unwind $addFields $count $facet (pipeline diagram).
Indexing: single, compound (ESR rule), unique, text, TTL, multikey; explain(); optimization.
Advanced: atomic ops; transactions; replica sets; replication; sharding; read concern; write concern; read preferences;
change streams; connection pooling; security; backup & recovery.
Mongoose: schemas; models; documents; validation; middleware; virtuals; instance methods; statics; populate; lean; timestamps; native driver vs Mongoose.
Build an e-commerce database design: Users, Products, Categories, Cart, Orders, Reviews, Payments.

### 25. Database Design and Optimization (`db-design`)
Choosing a database; relational modeling; document modeling; schema design; indexing strategies; query optimization
(EXPLAIN ANALYZE); transactions; replication; sharding; partitioning; connection pooling; caching; migrations (zero-downtime); backup & recovery; security.

## Stage 5 — Professional Software Engineering

### 26. Software Engineering Principles (`se-principles`)
Clean code; SOLID; DRY; KISS; YAGNI; separation of concerns; single responsibility; coupling & cohesion; modularity;
maintainability; readability; refactoring; code reviews; technical debt; Agile; Scrum; SDLC.

### 27. Design Patterns (`patterns`)
What are patterns; creational: Singleton, Factory, Builder; structural: Adapter, Decorator, Facade, Proxy; behavioral:
Observer, Strategy, Command; Repository; Dependency Injection. Practical applications in JS, TS, Angular, React, PHP, Laravel. Class diagrams.

### 28. Testing (`testing`)
Why testing; unit; integration; e2e; component testing; TDD; mocking; stubbing; coverage; testing APIs; testing Angular
(Vitest/Jest + TestBed, Angular 20+ notes); testing React (Vitest + Testing Library); testing Node (node:test / Vitest + supertest);
testing Laravel (Pest/PHPUnit); Playwright for e2e. Testing pyramid diagram. Practical tests.

### 29. Authentication and Application Security (`security`)
Authn vs authz; sessions; cookies; JWT; access tokens; refresh tokens (rotation); OAuth 2.0 (auth code + PKCE); OpenID
Connect; password hashing; encryption (symmetric/asymmetric, at rest/in transit); RBAC; permissions; SQL injection; XSS;
CSRF; CORS; rate limiting; OWASP Top 10 (2021/2025); secure API design; secure file uploads. Auth flow sequence diagrams.

### 30. API Design and Frontend-Backend Integration (`api-design`)
REST; GraphQL fundamentals; gRPC fundamentals; methods; status codes; request/response; versioning; pagination
(offset vs cursor); filtering; sorting; validation; error handling (RFC 9457 problem details); documentation; OpenAPI/
Swagger; frontend integration; fetch; Axios; Angular HttpClient; React API integration (TanStack Query); auth flow;
interceptors; loading states; error states; file upload; WebSockets; API contracts; env variables. Complete examples
integrating Angular, React and Next.js with Express and Laravel backends. REST lifecycle diagram.

## Stage 6 — Advanced Backend & System Design

### 31. Backend Architecture (`backend-arch`)
Monolith; modular monolith; microservices; layered; MVC; clean architecture; hexagonal; event-driven; SOA; CQRS;
repository; DI; DDD fundamentals (entities, value objects, aggregates, bounded contexts). Compare & when to use (table). Diagrams.

### 32. System Design Fundamentals (`sd-basics`)
What/why; HLD vs LLD; functional & non-functional requirements; scalability; availability (nines); reliability; fault
tolerance; latency; throughput; bottlenecks; capacity estimation (worked example); trade-offs; performance vs cost; SPOF.
A repeatable step-by-step approach to solving system design problems.

### 33. Scalability, Performance and API Systems (`scalability`)
Vertical vs horizontal scaling; stateless services; load balancing (algorithms, L4 vs L7, health checks; diagram);
database scaling (read replicas, sharding preview); API gateway; REST/GraphQL/gRPC at scale; API versioning; rate
limiting algorithms (token bucket, sliding window); idempotency (keys); webhooks (signing, retries); pagination at scale;
API documentation; service communication; sync vs async communication; performance profiling; CDN basics.

### 34. Caching and Messaging (`caching-messaging`)
Caching: what/why; Redis (data structures); cache-aside; write-through; write-behind; invalidation; TTL; CDN; browser
caching; HTTP caching; consistency; stampede protection. Practical caching architecture examples.
Messaging: message queues; RabbitMQ; Kafka; Redis Pub/Sub; event-driven communication; background jobs; retry strategies
(exponential backoff + jitter); dead letter queues; eventual consistency; ordering; duplicates; idempotent consumers;
outbox pattern. Compare Laravel Queues with Node.js job systems (BullMQ). Diagrams.

### 35. Distributed Systems (`distributed`)
Fundamentals (fallacies); CAP; consistency; availability; partition tolerance; strong vs eventual; PACELC; service
discovery; circuit breaker; retry & timeout; saga (choreography vs orchestration); distributed transactions (2PC);
fault tolerance; replication (leader/follower, quorum); sharding (consistent hashing); distributed caching; observability. Diagrams.

### 36. Infrastructure and Deployment (`infra`)
Servers; Linux fundamentals; Nginx; reverse proxy; load balancers; horizontal vs vertical scaling; Docker; containers;
Docker Compose; Kubernetes fundamentals; CI/CD (GitHub Actions); environment configuration; cloud fundamentals; logging;
monitoring; metrics; distributed tracing (OpenTelemetry); observability; production deployment. Deployment
considerations for Node.js (PM2/containers), PHP (FPM+Nginx) and Laravel (queues, scheduler, caching, migrations).

### 37. Real-World System Design Case Studies (`case-studies`)
One lesson each: URL shortener; e-commerce platform; real-time chat; authentication system; notification system; file
upload & storage; food delivery; social media feed; video streaming; booking & reservation. EACH must include: problem,
functional req, non-functional req, high-level architecture (mermaid), component responsibilities, DB schema, API
design, data flow, authentication, caching, scalability, performance, bottlenecks, failure scenarios, trade-offs, future improvements.

## Stage 7 — Projects & Interview Prep

### 38. Full-Stack Projects (`projects`)
Project 1 Personal Portfolio (HTML, CSS, JS, responsive). Project 2 Interactive Dashboard (TS, Angular or React, API
integration, state mgmt). Project 3 Task Management App (Angular/React, Node, Express, MongoDB, auth). Project 4
E-commerce Platform (frontend Angular/React; backend Express or Laravel; SQL or Mongo; auth; products; categories; cart;
orders; payments integration (Stripe test mode); admin dashboard). Project 5 Laravel REST API (Eloquent, MySQL, Sanctum,
validation, authorization, testing). Project 6 Real-time App (WebSockets, notifications, DB, auth).
Each: requirements, architecture, folder structure, DB design, implementation steps, important code, testing,
deployment, engineering decisions — teach the reasoning, not just final code.

### 39. Technical Interview Preparation (`interview-prep`)
How tech interviews work; preparing; communicating; behavioral (STAR); then rich question banks with `interview` arrays
covering categories: Web Fundamentals, HTML, CSS, JavaScript, TypeScript, Tailwind, Angular, RxJS, React, Next.js, Node,
Express, PHP, Laravel, SQL, MongoDB, Database Design, Software Engineering, Design Patterns, API Design, Backend
Architecture, System Design. Levels beginner/junior/mid/advanced; kinds concept/coding/debugging/scenario/system-design.
Each question: answer, reasoning, code where useful, follow-ups, common mistakes.

### 40. Coding Challenges (`challenges`)
Big-O; arrays & strings; hash maps; two pointers & sliding window; stacks/queues; recursion & backtracking; sorting &
binary search; trees & graphs (BFS/DFS); dynamic programming intro; practical frontend challenges (debounce, throttle,
deep clone, promise.all polyfill, event emitter, curry, flatten, LRU cache); debugging exercises. Each challenge as an
exercise with requirements, hints, expected behavior, solution, and complexity explanation.

### 41. System Design Interview Practice (`sd-interview`)
The 45-minute framework; requirement clarification; back-of-the-envelope estimation (numbers every engineer should know);
API & data model; high-level design; deep dives; trade-off discussion; communication tips; common pitfalls; worked
practice exercises (rate limiter, news feed, chat, notification service, key-value store, web crawler, typeahead,
ride sharing) as interview-style walk-throughs with follow-ups.

---
## ADDENDUM — Module 19 NestJS (`nestjs`) — placed after Express, before PHP. Target NestJS 11 (Express 5 default adapter), Node 22/24.
In-depth module, ~40–50 lessons split across sub-files in src/content/modules/nestjs/. Explain how NestJS works internally
(IoC container, module scanning, reflect-metadata, instance loader, router explorer, Express/Fastify adapters) and WHY its
architecture helps scalable, maintainable backends. `group` values = the section names below.

1. Fundamentals — what/why; Nest vs Express; Nest vs Fastify; Nest vs Laravel; architecture; how it works internally; TS; install &
   setup; Nest CLI; project structure; bootstrap; main.ts; application lifecycle; request lifecycle (diagram); Express vs Fastify adapters.
2. Core Building Blocks — modules; controllers; providers; services; DI; IoC container; decorators; custom decorators; metadata &
   reflection; constructor injection; custom providers (useClass/useValue/useFactory/useExisting); provider scopes; dynamic modules;
   global modules; imports/exports; circular dependencies; forwardRef. How they work together in a real app.
3. Routing & Request Handling — controllers; route decorators; methods; params; query; body; req/res objects; custom headers; status
   codes; wildcards; versioning; async controllers; file uploads; streaming responses (StreamableFile).
4. DTOs & Validation — what is a DTO; DTO vs Entity vs Interface; class DTOs; ValidationPipe; class-validator; class-transformer;
   built-in validators; custom validators; transformation; whitelist; forbidNonWhitelisted; global validation; nested validation;
   partial DTOs; mapped types (PartialType, PickType, OmitType, IntersectionType); CreateDto vs UpdateDto. Real request validation examples.
5. Request Pipeline — Middleware (custom, functional vs class, applying, global); Guards (CanActivate, authn, authz, roles, custom,
   ExecutionContext); Interceptors (ExecutionContext, CallHandler, RxJS, logging, response transform, caching, timing); Pipes
   (validation, transformation, built-in, custom); Exception Filters (built-in exceptions, HttpException, custom exceptions, filters,
   global filters). Comparison table: when each executes (order diagram) & when to use.
6. Authentication & Authorization — authn vs authz; hashing; Passport; local strategy; JWT; access & refresh tokens (rotation);
   auth guards; RBAC; @Roles custom decorator; permissions; authz guards; sessions; cookies; OAuth 2.0 & OIDC fundamentals; best
   practices. Complete flow: register, login, JWT, refresh, protected routes.
7. Database Integration — SQL (PostgreSQL, MySQL, TypeORM entities, repositories, relations, migrations, transactions, query
   builder, connection config); Prisma (schema, models, client, CRUD, relations, migrations, transactions, PrismaService, Prisma vs
   TypeORM); MongoDB (Mongoose schemas, models, CRUD, relationships, validation, @nestjs/mongoose). Choosing DB & ORM.
8. Configuration — ConfigModule; env vars; .env; validation (Joi/zod); namespaces (registerAs); custom config; async config
   (forRootAsync); secrets management; environments; dev vs prod.
9. Advanced Features — custom decorators; custom providers; dynamic modules; lifecycle events; app hooks (onModuleInit,
   onApplicationShutdown, enableShutdownHooks); request-scoped providers; global providers; lazy-loading modules; health checks
   (Terminus); scheduling & cron (@nestjs/schedule); caching (cache-manager, Redis/Keyv); rate limiting (@nestjs/throttler); file
   upload; static assets; email; logging & structured logging (pino); Swagger/OpenAPI; API versioning.
10. Async Processing & Queues — background jobs; BullMQ (@nestjs/bullmq); Redis; producers; consumers/processors; scheduling;
   retries; failed jobs; delayed jobs; priorities; DLQ; event-based processing (@nestjs/event-emitter). Practical: emails & processing uploaded files.
11. Real-Time — WebSockets; Socket.IO; gateways; events; WS guards; WS interceptors; rooms; namespaces; WS auth; real-time
   notifications; chat architecture (Redis adapter for scaling).
12. Microservices — what; monolith vs microservices; Nest microservices architecture; transports TCP, Redis, RabbitMQ, Kafka,
   gRPC; @MessagePattern vs @EventPattern; request-response vs event-driven; acknowledgements; error handling (RpcException);
   retries; service communication; API gateway; distributed architecture. When microservices vs modular monolith.
13. Testing — unit; integration; e2e; Jest (and Vitest note); Test.createTestingModule; testing controllers, services; mocking
   providers & dependencies (overrideProvider); testing guards, interceptors, pipes; database testing & test DBs (Testcontainers);
   testing auth; API endpoints (supertest).
14. Architecture & Best Practices — feature-based; modular; layered; clean; hexagonal; DDD fundamentals; repository; service layer;
   DTO design; separation of concerns; DI best practices; SOLID; error-handling strategy; logging strategy; security; performance;
   avoiding circular deps; avoiding fat controllers/services; scalable project structure.
15. Deployment & Production — build; env config; Docker (multi-stage); Compose; Nginx reverse proxy; process mgmt & PM2;
   health checks; graceful shutdown; logging; monitoring; performance; horizontal scaling; load balancing; CI/CD; cloud.
16. Projects (one lesson each): Auth REST API; Task Management API; E-commerce backend; Role & Permission system; File Upload &
   Processing; Notification system with background jobs; Real-time chat; Microservices-based e-commerce. Each: requirements,
   architecture, folder structure, modules, controllers, providers/services, DTOs & validation, DB design, authn/authz, error
   handling, testing, security, deployment.
17. Interview Preparation — rich `interview` arrays (several lessons, ~40+ questions total) across: architecture, modules,
   controllers, providers, DI, decorators, execution context, middleware, guards, interceptors, pipes, exception filters, DTOs,
   validation, TypeORM, Prisma, Mongoose, auth, microservices, WebSockets, testing, performance, architecture — levels beginner/junior/mid/advanced, with code.
18. Backend Framework Comparisons (group "Framework Comparisons") — Node.js vs PHP; Express vs NestJS; NestJS vs Laravel; Express vs
   Laravel; NestJS vs Fastify; NestJS vs core PHP; TypeORM vs Prisma vs Mongoose; Nest DI vs Laravel Service Container; Nest Guards vs
   Laravel Middleware & Policies; Nest Interceptors vs Laravel Middleware; Nest Modules vs Laravel Service Providers; BullMQ vs Laravel
   Queues — architecture, DX, performance, ecosystem, pros/cons, use cases (tables + side-by-side code).
