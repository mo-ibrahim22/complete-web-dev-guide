import { t, p, ul, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'patterns-command',
  title: t('الـ Command Pattern', 'The Command Pattern'),
  summary: t(
    'حوّل "الطلب" نفسه لـ object: تقدر تخزنه، تبعته في queue، تعمل undo/redo، تسجله في audit log، أو تعدّيه على pipeline — من الـ text editors لحد Laravel Jobs و CQRS.',
    'Turn a "request" into an object: store it, queue it, undo/redo it, audit it, or pass it through a pipeline — from text editors to Laravel Jobs and CQRS.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('Behavioral Patterns', 'Behavioral Patterns'),
  prerequisites: ['patterns-strategy'],
  objectives: [
    t('تفهم أدوار Command و Invoker و Receiver و Client', 'Understand the Command, Invoker, Receiver and Client roles'),
    t('تبني undo/redo history بـ commands في TypeScript', 'Build undo/redo history with commands in TypeScript'),
    t('تشوف Laravel Jobs و Artisan commands كـ Command pattern', 'See Laravel Jobs and Artisan commands as the Command pattern'),
    t('تبني command bus بـ middleware (logging, transactions) وتربطه بـ CQRS', 'Build a command bus with middleware (logging, transactions) and connect it to CQRS'),
  ],
  sections: [
    sec('what', t('الفكرة: الطلب كـ object', 'The idea: a request as an object'), [
      p(
        'في المطعم، الجرسون مش بيدخل المطبخ يطبخ بنفسه. بيكتب الطلب في ورقة (الـ **Command**) ويحطها على الشباك (الـ **Invoker** / queue)، والشيف (الـ **Receiver**) بيتعامل معاها لما يفضى. الورقة دي تقدر تتأجل، تترتب، تتلغي، أو تتسجل في دفتر الحسابات — لأنها **data**، مش مجرد call بيحصل وخلاص.',
        'In a restaurant the waiter does not walk into the kitchen and cook. He writes the order on a ticket (the **Command**) and puts it on the pass (the **Invoker** / queue), and the chef (the **Receiver**) handles it when free. The ticket can be delayed, reordered, cancelled or logged — because it is **data**, not just a call that happens and vanishes.',
      ),
      diagram(`
        classDiagram
          class Command {
            <<interface>>
            +execute() void
            +undo() void
          }
          class AddItemCommand {
            -cart: Cart
            -item: CartItem
            +execute() void
            +undo() void
          }
          class ApplyCouponCommand {
            -cart: Cart
            -code: string
            -previous: string
            +execute() void
            +undo() void
          }
          class CommandHistory {
            -done: Command[]
            -undone: Command[]
            +run(c: Command) void
            +undo() void
            +redo() void
          }
          class Cart {
            +add(item) void
            +remove(sku) void
            +setCoupon(code) void
          }
          Command <|.. AddItemCommand
          Command <|.. ApplyCouponCommand
          CommandHistory o-- Command : invoker
          AddItemCommand --> Cart : receiver
          ApplyCouponCommand --> Cart : receiver
      `, t('الـ Invoker (History) بيتعامل مع `Command` بس؛ كل command عارف الـ Receiver بتاعه وإزاي يعمل undo.', 'The Invoker (History) knows only `Command`; each command knows its Receiver and how to undo.')),
      table(
        [t('الدور', 'Role'), t('المسؤولية', 'Responsibility'), t('في المثال', 'In the example')],
        ['Command', t('بيغلف action + الـ parameters بتاعته', 'Encapsulates an action + its parameters'), '`AddItemCommand`'],
        ['Receiver', t('اللي بيعرف يعمل الشغل فعلاً', 'Knows how to actually do the work'), '`Cart`'],
        ['Invoker', t('بينفذ الـ commands (ويخزنها/يرتبها)', 'Executes commands (and stores/orders them)'), t('`CommandHistory`، queue، button', '`CommandHistory`, a queue, a button')],
        ['Client', t('بيعمل الـ command ويربطه بالـ receiver', 'Creates the command and binds the receiver'), t('الـ UI handler', 'The UI handler')],
      ),
    ]),
    sec('undo', t('Undo/Redo في TypeScript', 'Undo/redo in TypeScript'), [
      code('typescript', `
        interface Command {
          readonly label: string;
          execute(): void;
          undo(): void;
        }

        class Cart {
          items = new Map<string, number>();   // sku -> qty
          coupon: string | null = null;
          add(sku: string, qty: number) { this.items.set(sku, (this.items.get(sku) ?? 0) + qty); }
          remove(sku: string, qty: number) {
            const left = (this.items.get(sku) ?? 0) - qty;
            left > 0 ? this.items.set(sku, left) : this.items.delete(sku);
          }
        }

        class AddItemCommand implements Command {
          readonly label: string;
          constructor(private cart: Cart, private sku: string, private qty: number) {
            this.label = \`add \${qty} x \${sku}\`;
          }
          execute() { this.cart.add(this.sku, this.qty); }
          undo() { this.cart.remove(this.sku, this.qty); }
        }

        class ApplyCouponCommand implements Command {
          readonly label = 'apply coupon';
          private previous: string | null = null;
          constructor(private cart: Cart, private code: string) {}
          execute() { this.previous = this.cart.coupon; this.cart.coupon = this.code; }
          undo() { this.cart.coupon = this.previous; }
        }

        class CommandHistory {
          private done: Command[] = [];
          private undone: Command[] = [];
          run(cmd: Command) { cmd.execute(); this.done.push(cmd); this.undone = []; }
          undo() { const c = this.done.pop(); if (c) { c.undo(); this.undone.push(c); } }
          redo() { const c = this.undone.pop(); if (c) { c.execute(); this.done.push(c); } }
          get log() { return this.done.map((c) => c.label); }
        }

        const cart = new Cart();
        const history = new CommandHistory();
        history.run(new AddItemCommand(cart, 'MUG', 2));
        history.run(new ApplyCouponCommand(cart, 'EID20'));
        history.undo();
        console.log(cart.coupon, [...cart.items], history.log);
        history.redo();
        console.log(cart.coupon);
      `, {
        notes: [
          [30, 'الـ command بيحفظ الـ state القديم وقت التنفيذ عشان يقدر يرجعه — ده سر الـ undo.', 'The command saves prior state at execution time so it can restore it — the secret to undo.'],
          [37, 'أي command جديد بيمسح الـ redo stack — نفس سلوك أي editor.', 'Any new command clears the redo stack — like every editor.'],
        ],
        output: `null [ [ 'MUG', 2 ] ] [ 'add 2 x MUG' ]
EID20`,
      }),
      tip(
        'في الـ frontend، Redux actions هي commands كـ plain objects (`{ type: "cart/add", payload }`)، والـ reducer هو الـ receiver. وده اللي بيخلي "time-travel debugging" ممكن: الـ actions متسجلة وتقدر تعيد تشغيلها.',
        'On the frontend, Redux actions are commands as plain objects (`{ type: "cart/add", payload }`) and the reducer is the receiver. That is what makes "time-travel debugging" possible: actions are recorded and replayable.',
      ),
    ]),
    sec('laravel', t('Laravel Jobs و Artisan: commands في الإنتاج', 'Laravel Jobs and Artisan: commands in production'), [
      p(
        'أقوى استخدام للـ Command في الـ backend: إنك **تفصل وقت الطلب عن وقت التنفيذ**. Laravel Job هو command object: فيه الـ data (constructor) والـ `handle()`. لما تعمل `dispatch` بيتعمله serialize ويتحط في Redis/SQS، وworker تاني بينفذه — ممكن بعد ثانية أو بعد ساعة، وممكن يتعمله retry.',
        'The strongest backend use of Command: **decoupling when a request is made from when it runs**. A Laravel Job is a command object: it holds data (constructor) and `handle()`. On `dispatch` it is serialized onto Redis/SQS and another worker runs it — a second or an hour later, with retries.',
      ),
      code('php', `
        <?php
        namespace App\\Jobs;

        use Illuminate\\Bus\\Queueable;
        use Illuminate\\Contracts\\Queue\\ShouldQueue;
        use Illuminate\\Foundation\\Bus\\Dispatchable;
        use Illuminate\\Queue\\{InteractsWithQueue, SerializesModels};
        use Illuminate\\Queue\\Middleware\\WithoutOverlapping;

        final class GenerateMonthlyStatement implements ShouldQueue
        {
            use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

            public int $tries = 5;
            public array $backoff = [10, 60, 300];

            public function __construct(public readonly Merchant $merchant, public readonly string $month) {}

            public function middleware(): array
            {
                return [new WithoutOverlapping("statement:{$this->merchant->id}:{$this->month}")];
            }

            public function handle(StatementGenerator $generator): void
            {
                $pdf = $generator->forMonth($this->merchant, $this->month);
                $this->merchant->statements()->updateOrCreate(['month' => $this->month], ['path' => $pdf]);
            }
        }

        // Client side: create & hand over the command
        GenerateMonthlyStatement::dispatch($merchant, '2026-10')->onQueue('reports');
      `, {
        notes: [
          [17, 'الـ constructor = الـ parameters بتاعة الـ command. لازم تكون serializable.', 'Constructor = the command\'s parameters. They must be serializable.'],
          [21, 'Job middleware = decorators حوالين الـ command (rate limit، منع التكرار).', 'Job middleware = decorators around the command (rate limiting, overlap prevention).'],
          [24, 'الـ Receiver (`StatementGenerator`) بيتحقن في `handle()` بالـ container.', 'The Receiver (`StatementGenerator`) is injected into `handle()` by the container.'],
          [27, '`updateOrCreate` بيخلي الـ job **idempotent** — لو اتنفذ مرتين النتيجة واحدة.', '`updateOrCreate` makes the job **idempotent** — running it twice yields the same result.'],
        ],
      }),
      ul(
        ['**Artisan commands** (`php artisan statements:generate`) = commands للـ CLI، والـ scheduler بيعمل invoke ليها.', '**Artisan commands** (`php artisan statements:generate`) = CLI commands invoked by the scheduler.'],
        ['في Node/NestJS: BullMQ jobs هي نفس الفكرة — `queue.add(\'statement\', { merchantId, month })`.', 'In Node/NestJS: BullMQ jobs are the same idea — `queue.add(\'statement\', { merchantId, month })`.'],
      ),
      mistake(
        'تبعت Eloquent model كامل أو object كبير جداً في الـ job payload، أو حاجات مش serializable (closures، connections). ابعت IDs و scalars؛ `SerializesModels` بيعمل كده للـ models تلقائياً.',
        'Putting whole objects or huge payloads in the job, or non-serializable things (closures, connections). Send IDs and scalars; `SerializesModels` does this for models automatically.',
      ),
    ]),
    sec('bus', t('Command Bus و CQRS', 'Command bus and CQRS'), [
      p(
        'لما الـ commands تبقى **DTOs** (data بس) والتنفيذ في **handler** منفصل، بتقدر تعمل **command bus**: مكان واحد كل الـ commands بتعدي منه، وتحط حواليه middleware (logging، validation، DB transaction، authorization). ده أساس الـ write side في [[backend-arch|CQRS]].',
        'When commands become **DTOs** (data only) and execution lives in a separate **handler**, you can build a **command bus**: one place every command passes through, wrapped in middleware (logging, validation, DB transaction, authorization). This is the foundation of the write side in [[backend-arch|CQRS]].',
      ),
      code('typescript', `
        // Commands are plain, serializable data
        class PlaceOrder { constructor(readonly userId: string, readonly cartId: string) {} }
        class CancelOrder { constructor(readonly orderId: string, readonly reason: string) {} }

        type Ctor<T> = new (...args: any[]) => T;
        type Handler<C> = (cmd: C) => Promise<unknown>;
        type Middleware = (cmd: object, next: () => Promise<unknown>) => Promise<unknown>;

        class CommandBus {
          private handlers = new Map<Function, Handler<any>>();
          constructor(private middleware: Middleware[] = []) {}

          register<C>(type: Ctor<C>, handler: Handler<C>) { this.handlers.set(type, handler); }

          dispatch<C extends object>(cmd: C): Promise<unknown> {
            const handler = this.handlers.get(cmd.constructor);
            if (!handler) throw new Error(\`No handler for \${cmd.constructor.name}\`);
            const run = this.middleware.reduceRight<() => Promise<unknown>>(
              (next, mw) => () => mw(cmd, next),
              () => handler(cmd),
            );
            return run();
          }
        }

        const logging: Middleware = async (cmd, next) => {
          const t0 = Date.now();
          try { return await next(); }
          finally { console.log(\`\${cmd.constructor.name} \${Date.now() - t0}ms\`); }
        };
        const transactional: Middleware = (cmd, next) => db.transaction(() => next());

        const bus = new CommandBus([logging, transactional]);
        bus.register(PlaceOrder, async (c) => orderService.place(c.userId, c.cartId));
        bus.register(CancelOrder, async (c) => orderService.cancel(c.orderId, c.reason));

        await bus.dispatch(new PlaceOrder('u_1', 'cart_9'));
      `, {
        notes: [
          ['2-3', 'الـ command اسمه بصيغة الأمر (`PlaceOrder`)، بعكس الـ event (`OrderPlaced`) في [[patterns-observer]].', 'A command is named imperatively (`PlaceOrder`), unlike an event (`OrderPlaced`) in [[patterns-observer]].'],
          ['18-21', '`reduceRight` بيبني سلسلة decorators: logging ← transaction ← handler.', '`reduceRight` builds a decorator chain: logging ← transaction ← handler.'],
        ],
        output: 'PlaceOrder 42ms',
      }),
      table(
        ['', 'Command', 'Event'],
        [t('الاسم', 'Name'), t('أمر: `PlaceOrder`', 'Imperative: `PlaceOrder`'), t('ماضي: `OrderPlaced`', 'Past: `OrderPlaced`')],
        [t('عدد الـ handlers', 'Handlers'), t('واحد بالظبط', 'Exactly one'), t('صفر أو أكتر', 'Zero or more')],
        [t('ممكن يترفض؟', 'Can it be rejected?'), t('أيوه (validation، صلاحيات)', 'Yes (validation, permissions)'), t('لا — حصل خلاص', 'No — it already happened')],
        [t('الـ sender بيستنى نتيجة؟', 'Does the sender await a result?'), t('غالباً (نجح/فشل)', 'Usually (success/failure)'), t('لا', 'No')],
      ),
      p(
        'NestJS بيقدم ده جاهز في `@nestjs/cqrs` (`CommandBus`، `@CommandHandler`)، وLaravel عنده `Bus::dispatchSync` و `Bus::chain` و `Bus::batch` لتنسيق jobs كتير.',
        'NestJS ships this in `@nestjs/cqrs` (`CommandBus`, `@CommandHandler`), and Laravel has `Bus::dispatchSync`, `Bus::chain` and `Bus::batch` to coordinate many jobs.',
      ),
      best(
        'اعمل الـ commands **immutable** و**idempotent** قدر الإمكان (حط `idempotencyKey` لو جاي من client)، لأن الـ queues بتضمن "at-least-once" — يعني الـ command ممكن يتنفذ أكتر من مرة.',
        'Make commands **immutable** and **idempotent** where possible (carry an `idempotencyKey` when they come from a client), because queues guarantee "at-least-once" — a command may run more than once.',
      ),
      mistake(
        'تستخدم command bus في CRUD app صغيرة عشان "الـ architecture النضيفة". كل action بقت 3 ملفات (command + handler + registration) من غير فايدة حقيقية. ابدأ بـ service methods، وضيف الـ bus لما تحتاج queueing أو middleware موحد أو audit.',
        'Using a command bus in a small CRUD app for "clean architecture". Every action becomes three files (command + handler + registration) with no real benefit. Start with service methods; add a bus when you need queueing, uniform middleware or auditing.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الميزة اللي Command بيديها ومش موجودة في method call عادي؟', 'What does Command give you that a plain method call does not?'),
      options: [t('سرعة أعلى', 'Higher speed'), t('الطلب بقى data تقدر تخزنها وتأجلها وتعمل لها undo', 'The request becomes data you can store, delay and undo'), t('type safety', 'Type safety'), t('مفيش dependencies', 'No dependencies')],
      answer: 1,
      explanation: t('تحويل الطلب لـ object هو جوهر الـ pattern.', 'Reifying the request into an object is the essence of the pattern.'),
      difficulty: 'beginner',
    },
    {
      q: t('في Laravel Job، مين الـ Receiver غالباً؟', 'In a Laravel Job, who is usually the Receiver?'),
      options: [t('الـ queue worker', 'The queue worker'), t('الـ service اللي بيتحقن في `handle()`', 'The service injected into `handle()`'), t('Redis', 'Redis'), t('الـ controller', 'The controller')],
      answer: 1,
      explanation: t('الـ worker هو الـ invoker، والـ service اللي بيعمل الشغل هو الـ receiver.', 'The worker is the invoker; the service doing the work is the receiver.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Command handler واحد ولا أكتر؟', 'How many handlers does a command have?'),
      options: [t('صفر أو أكتر', 'Zero or more'), t('واحد بالظبط', 'Exactly one'), t('اتنين على الأقل', 'At least two'), t('حسب الـ queue', 'Depends on the queue')],
      answer: 1,
      explanation: t('command = نية لعمل حاجة واحدة؛ الـ events هي اللي ليها handlers كتير.', 'A command = intent to do one thing; events are the ones with many handlers.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه الـ queued jobs لازم تبقى idempotent؟', 'Why must queued jobs be idempotent?'),
      options: [t('عشان الـ performance', 'For performance'), t('لأن الـ queues غالباً at-least-once والـ job ممكن يتكرر', 'Queues are usually at-least-once so a job may repeat'), t('عشان Laravel بيطلب كده', 'Laravel requires it'), t('عشان الـ undo', 'For undo')],
      answer: 1,
      explanation: t('worker ممكن يقع بعد التنفيذ وقبل الـ ack فالـ job يرجع للـ queue.', 'A worker may die after executing but before acking, so the job returns to the queue.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Macro command مع rollback', 'A macro command with rollback'),
      difficulty: 'intermediate',
      requirements: [
        t('`MacroCommand` بياخد list من `Command` وينفذهم بالترتيب', '`MacroCommand` takes a list of `Command`s and executes them in order'),
        t('لو أي واحد رمى error، يعمل `undo` للي اتنفذوا بالعكس ويرمي الـ error', 'If any throws, it undoes the executed ones in reverse and rethrows'),
        t('`undo()` بتاع الـ macro يعمل undo للكل بالعكس', 'The macro\'s `undo()` undoes all in reverse'),
      ],
      solution: {
        lang: 'typescript',
        code: `interface Command { readonly label: string; execute(): void; undo(): void }

export class MacroCommand implements Command {
  constructor(readonly label: string, private commands: Command[]) {}

  execute() {
    const executed: Command[] = [];
    try {
      for (const c of this.commands) { c.execute(); executed.push(c); }
    } catch (err) {
      for (const c of executed.reverse()) c.undo();
      throw err;
    }
  }

  undo() {
    for (const c of [...this.commands].reverse()) c.undo();
  }
}

// history.run(new MacroCommand('quick reorder', [
//   new AddItemCommand(cart, 'COFFEE', 1),
//   new AddItemCommand(cart, 'MUG', 1),
//   new ApplyCouponCommand(cart, 'LOYAL10'),
// ]));`,
      },
      explanation: t(
        'الـ Macro نفسه `Command` (Composite pattern)، فالـ history بيتعامل معاه كخطوة واحدة: undo واحد بيرجّع الثلاث عمليات.',
        'The macro is itself a `Command` (Composite pattern), so history treats it as one step: a single undo reverts all three operations.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تعمل undo/redo في editor؟', 'How would you implement undo/redo in an editor?'),
      a: t(
        'كل عملية تبقى Command فيه `execute` و `undo` (يحفظ الـ state اللي محتاجه وقت التنفيذ). History فيها stack للـ done وstack للـ undone؛ أي command جديد بيمسح الـ redo stack. البديل: Memento (snapshots) — أبسط بس بياكل memory أكتر. للـ collaborative editing بتحتاج OT أو CRDTs.',
        'Each operation is a Command with `execute` and `undo` (saving whatever state it needs at execution). History keeps a done stack and an undone stack; any new command clears redo. Alternative: Memento (snapshots) — simpler but heavier on memory. Collaborative editing needs OT or CRDTs.',
      ),
      level: 'mid',
      kind: 'system-design',
    },
    {
      q: t('إيه علاقة Command pattern بالـ message queues؟', 'How does the Command pattern relate to message queues?'),
      a: t(
        'الـ job في الـ queue هو command متعمله serialize: الـ producer (client) بيعمله، الـ broker بيخزنه، والـ worker (invoker) بينفذه بالـ handler (receiver). ده بيفصل وقت الطلب عن التنفيذ ويدي retries و rate limiting و scaling للـ workers لوحدهم.',
        'A queued job is a serialized command: the producer (client) creates it, the broker stores it, and the worker (invoker) executes it via the handler (receiver). This decouples request time from execution and enables retries, rate limiting and independent worker scaling.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['patterns-observer', 'patterns-strategy', 'patterns-decorator-proxy', 'backend-arch', 'laravel', 'nestjs'],
  realWorld: [
    t('Laravel Jobs و Artisan commands و `Bus::chain`/`Bus::batch`.', 'Laravel Jobs, Artisan commands and `Bus::chain`/`Bus::batch`.'),
    t('Redux actions و NgRx actions (commands كـ plain objects).', 'Redux and NgRx actions (commands as plain objects).'),
    t('`@nestjs/cqrs` CommandBus، و undo/redo في Figma و VS Code.', '`@nestjs/cqrs` CommandBus, and undo/redo in Figma and VS Code.'),
  ],
};
export default lesson;
