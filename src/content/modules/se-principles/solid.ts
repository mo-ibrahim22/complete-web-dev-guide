import { t, p, h, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'se-principles-solid',
  title: t('مبادئ SOLID بأمثلة TypeScript و PHP', 'SOLID Principles with TypeScript and PHP Examples'),
  summary: t(
    'الخمس مبادئ اللي بتخلي الـ classes والـ modules سهلة في التغيير والاختبار: SRP و OCP و LSP و ISP و DIP — بأمثلة حقيقية مش نظرية.',
    'The five principles that keep classes and modules easy to change and test — SRP, OCP, LSP, ISP and DIP — with realistic, non-toy examples.',
  ),
  difficulty: 'intermediate',
  minutes: 25,
  group: t('مبادئ أساسية', 'Core Principles'),
  prerequisites: ['se-principles-separation-of-concerns', 'typescript', 'php-oop'],
  objectives: [
    t('تعرّف الـ Single Responsibility بـ "سبب واحد للتغيير" مش "حاجة واحدة"', 'Define Single Responsibility as "one reason to change", not "one thing"'),
    t('تضيف سلوك جديد من غير ما تعدل كود شغال (Open/Closed)', 'Add new behavior without modifying working code (Open/Closed)'),
    t('تكتشف مخالفات Liskov اللي بتكسر الـ polymorphism', 'Spot Liskov violations that break polymorphism'),
    t('تصمم interfaces صغيرة مركزة (ISP)', 'Design small, focused interfaces (ISP)'),
    t('تعكس اتجاه الـ dependency عشان الـ business logic متعتمدش على الـ infrastructure (DIP)', 'Invert dependencies so business logic does not depend on infrastructure (DIP)'),
  ],
  sections: [
    sec('what', t('SOLID يعني إيه وجاي منين؟', 'What SOLID is and where it came from'), [
      p(
        'SOLID اختصار جمّعه Robert C. Martin (Uncle Bob) في أوائل الألفينات لخمس مبادئ في الـ object-oriented design. الهدف مش إنك "تطبق 5 قواعد"، الهدف إن الكود **يستحمل التغيير**: لما الـ business يطلب حاجة جديدة، تضيف كود بدل ما تكسر كود شغال، وتقدر تختبر كل حتة لوحدها. خلي بالك إن المبادئ دي اتكتبت للـ OOP بس بتنطبق برضه على modules و functions في JavaScript.',
        'SOLID is an acronym coined around Robert C. Martin\'s (Uncle Bob\'s) work in the early 2000s for five object-oriented design principles. The goal is not "follow five rules" but code that **survives change**: when the business asks for something new, you add code instead of breaking working code, and you can test each piece in isolation. Although written for OOP, the ideas apply equally to modules and functions in JavaScript.',
      ),
      table(
        [t('الحرف', 'Letter'), t('المبدأ', 'Principle'), t('السؤال اللي بيسأله', 'The question it asks')],
        ['S', 'Single Responsibility', t('كام سبب ممكن يخلي الـ class دي تتغير؟', 'How many reasons does this class have to change?')],
        ['O', 'Open/Closed', t('أقدر أضيف حالة جديدة من غير ما ألمس الكود القديم؟', 'Can I add a new case without editing existing code?')],
        ['L', 'Liskov Substitution', t('أقدر أحط الـ subclass مكان الـ parent من غير مفاجآت؟', 'Can a subtype replace its parent without surprises?')],
        ['I', 'Interface Segregation', t('هل الـ client مجبر يعتمد على methods مش بيستخدمها؟', 'Is a client forced to depend on methods it does not use?')],
        ['D', 'Dependency Inversion', t('هل الـ business logic معتمد على تفاصيل زي DB أو HTTP؟', 'Does business logic depend on details like the DB or HTTP?')],
      ),
    ]),
    sec('srp', t('S — Single Responsibility: سبب واحد للتغيير', 'S — Single Responsibility: one reason to change'), [
      p(
        'التعريف الدقيق: "الـ module لازم يكون مسؤول قدام actor واحد بس". يعني لو فيه شخصين مختلفين في الشركة (المحاسب وفريق الـ marketing) ممكن يطلبوا تغيير في نفس الـ class، فالـ class دي فيها مسؤوليتين. مش معناها إن الـ class تعمل method واحدة.',
        'The precise definition: "a module should be responsible to one, and only one, actor." If two different people in the company (accounting and the marketing team) could request changes to the same class, it carries two responsibilities. It does not mean a class should have only one method.',
      ),
      code('typescript', `
        // ❌ Three actors: finance (totals), ops (PDF layout), IT (storage)
        class InvoiceService {
          calculateTotal(items: Item[]): number { /* VAT rules */ return 0; }
          renderPdf(invoice: Invoice): Buffer { /* fonts, layout */ return Buffer.from(''); }
          saveToS3(pdf: Buffer): Promise<string> { /* bucket, keys */ return Promise.resolve(''); }
        }

        // ✅ Each class answers to one actor
        class InvoiceCalculator {
          total(items: Item[]): number {
            const net = items.reduce((sum, i) => sum + i.price * i.qty, 0);
            return Math.round(net * 1.14 * 100) / 100; // 14% VAT (Egypt)
          }
        }
        class InvoicePdfRenderer { render(invoice: Invoice): Buffer { return Buffer.from(''); } }
        class InvoiceStorage { constructor(private s3: S3Client) {} save(pdf: Buffer) { /* ... */ } }
      `, {
        notes: [
          [2, 'الـ class دي هتتغير لو الضريبة اتغيرت، أو شكل الـ PDF، أو مكان التخزين — 3 أسباب.', 'This class changes if tax rules change, the PDF layout changes, or storage moves — three reasons.'],
          [12, 'قاعدة الـ VAT بقت في مكان واحد ممكن تختبره من غير PDF ولا S3.', 'The VAT rule now lives in one place you can test without a PDF or S3.'],
        ],
      }),
      tip(
        'اختبار سريع: حاول توصف الـ class في جملة من غير "و" أو "أو". لو قلت "بيحسب الفاتورة **و** يطبعها **و** يخزنها" يبقى فيه أكتر من مسؤولية.',
        'Quick test: describe the class in one sentence without "and" or "or". If you say "it calculates the invoice **and** prints it **and** stores it", it has more than one responsibility.',
      ),
    ]),
    sec('ocp', t('O — Open/Closed: مفتوح للإضافة مقفول للتعديل', 'O — Open/Closed: open for extension, closed for modification'), [
      p(
        'لما تيجي تضيف وسيلة دفع جديدة (Fawry مثلاً)، المفروض تكتب class جديدة، مش تفتح `switch` موجود وتضيف `case`. كل مرة بتعدل كود شغال بتخاطر إنك تكسر الحالات القديمة. الحل المعتاد: polymorphism عن طريق interface (وده بالظبط الـ [[patterns-strategy|Strategy pattern]]).',
        'When you add a new payment method (say Fawry), you should write a new class, not open an existing `switch` and add a `case`. Every edit to working code risks breaking old cases. The usual fix is polymorphism through an interface (which is exactly the [[patterns-strategy|Strategy pattern]]).',
      ),
      code('php', `
        <?php
        // ❌ Every new gateway means editing this method
        final class CheckoutService
        {
            public function pay(string $method, int $amountPiasters): string
            {
                return match ($method) {
                    'card'  => $this->stripe->charge($amountPiasters),
                    'fawry' => $this->fawry->createReference($amountPiasters),
                    default => throw new InvalidArgumentException("Unknown $method"),
                };
            }
        }

        // ✅ New gateways are new classes; CheckoutService never changes
        interface PaymentGateway
        {
            public function supports(string $method): bool;
            public function pay(int $amountPiasters): PaymentResult;
        }

        final class CheckoutService
        {
            /** @param iterable<PaymentGateway> $gateways */
            public function __construct(private iterable $gateways) {}

            public function pay(string $method, int $amountPiasters): PaymentResult
            {
                foreach ($this->gateways as $gateway) {
                    if ($gateway->supports($method)) {
                        return $gateway->pay($amountPiasters);
                    }
                }
                throw new InvalidArgumentException("Unsupported method: $method");
            }
        }
      `, {
        notes: [
          ['7-11', 'الـ `match` ده هيكبر مع كل gateway، وكل تعديل محتاج re-test لكل الحالات.', 'This `match` grows with every gateway, and each edit requires re-testing every case.'],
          ['16-20', 'الـ abstraction: أي gateway جديد بيـ implement الـ interface ده بس.', 'The abstraction: any new gateway just implements this interface.'],
          [25, 'في Laravel تقدر تعمل `$this->app->tag([...], \'gateways\')` وتحقنهم كـ `iterable`.', 'In Laravel you can `$this->app->tag([...], \'gateways\')` and inject them as an `iterable`.'],
        ],
      }),
      warn(
        'OCP مش معناه إنك تعمل interface لكل حاجة من أول يوم. لو عندك وسيلة دفع واحدة ومفيش أي خطة لغيرها، الـ `if` البسيط أحسن (KISS/YAGNI). طبّق OCP عند **نقطة التغيير المتكررة** اللي شفتها فعلاً.',
        'OCP does not mean creating an interface for everything on day one. With one payment method and no plans for others, a plain `if` is better (KISS/YAGNI). Apply OCP at the **recurring point of change** you have actually observed.',
      ),
    ]),
    sec('lsp', t('L — Liskov Substitution: الـ subtype لازم يحترم العقد', 'L — Liskov Substitution: subtypes must honor the contract'), [
      p(
        'Barbara Liskov قالت إن أي كود شغال مع الـ base type لازم يشتغل صح مع أي subtype من غير ما يعرف. المخالفة الكلاسيكية: subclass بيرمي exception في method الـ parent وعده إنها شغالة، أو بيقوّي الـ preconditions (بيطلب input أضيق) أو بيضعّف الـ postconditions (بيرجع حاجة أقل من الموعود).',
        'Barbara Liskov stated that code working with a base type must work correctly with any subtype without knowing it. The classic violation: a subclass throws from a method the parent promised works, strengthens preconditions (demands narrower input) or weakens postconditions (returns less than promised).',
      ),
      code('typescript', `
        interface FileStorage {
          read(path: string): Promise<Buffer>;
          write(path: string, data: Buffer): Promise<void>;
        }

        // ❌ Violates LSP: callers that write will crash at runtime
        class ReadOnlyCdnStorage implements FileStorage {
          async read(path: string) { return fetchFromCdn(path); }
          async write(): Promise<void> { throw new Error('CDN is read-only'); }
        }

        // ✅ Split the contract so the type system tells the truth
        interface ReadableStorage { read(path: string): Promise<Buffer>; }
        interface WritableStorage extends ReadableStorage {
          write(path: string, data: Buffer): Promise<void>;
        }
        class CdnStorage implements ReadableStorage { async read(p: string) { return fetchFromCdn(p); } }
        class S3Storage implements WritableStorage { /* read + write */ }

        function publishAvatar(storage: WritableStorage, img: Buffer) {
          return storage.write('avatars/1.png', img); // compiler rejects CdnStorage here
        }
      `, {
        notes: [
          [9, 'الـ interface وعد إن `write` شغالة؛ الـ class دي كسرت الوعد.', 'The interface promised `write` works; this class breaks the promise.'],
          ['13-16', 'بنقسم العقد — وده ISP بيخدم LSP.', 'We split the contract — ISP serving LSP.'],
          [21, 'الغلط بقى compile-time error بدل production crash.', 'The bug becomes a compile-time error instead of a production crash.'],
        ],
      }),
      p(
        'المثال المشهور Rectangle/Square: رياضياً المربع مستطيل، بس لو `Square extends Rectangle` و `setWidth` بيغير الـ height كمان، الكود اللي متوقع `area = w * h` هيتكسر. الدرس: الـ inheritance لازم يعبّر عن **سلوك متوافق** مش عن تصنيف في الحياة الحقيقية.',
        'The famous Rectangle/Square example: mathematically a square is a rectangle, but if `Square extends Rectangle` and `setWidth` also changes the height, code expecting `area = w * h` breaks. The lesson: inheritance must express **compatible behavior**, not a real-world taxonomy.',
      ),
    ]),
    sec('isp', t('I — Interface Segregation: interfaces صغيرة على مقاس الـ client', 'I — Interface Segregation: small interfaces shaped by clients'), [
      p(
        'لو عندك `UserRepository` فيه 20 method، والـ `PasswordResetService` محتاج بس `findByEmail` و `updatePassword`، فاعتماده على الـ interface الكبير بيعمل coupling مالوش لازمة وبيصعّب الـ mocking في الـ tests. الحل: interfaces بيعرّفها **الـ client** حسب احتياجه.',
        'If `UserRepository` has 20 methods and `PasswordResetService` only needs `findByEmail` and `updatePassword`, depending on the fat interface creates needless coupling and makes test mocking painful. The fix: interfaces defined by **the client** according to its needs.',
      ),
      code('typescript', `
        // Defined next to the consumer, not next to the implementation
        export interface PasswordResetUsers {
          findByEmail(email: string): Promise<User | null>;
          updatePassword(id: string, hash: string): Promise<void>;
        }

        export class PasswordResetService {
          constructor(private users: PasswordResetUsers, private mailer: Mailer) {}
        }

        // In tests: a 2-method fake instead of a 20-method mock
        const users: PasswordResetUsers = {
          findByEmail: async () => ({ id: 'u1', email: 'a@b.com' } as User),
          updatePassword: async () => {},
        };
      `, {
        notes: [
          [2, 'TypeScript structural typing: أي class فيها الـ methods دي تنفع، حتى لو ما قالتش `implements`.', 'TypeScript structural typing: any class with these methods fits, even without `implements`.'],
          ['12-15', 'الـ fake صغير وواضح — ده أكبر مكسب عملي من ISP.', 'The fake is tiny and obvious — the biggest practical win of ISP.'],
        ],
      }),
    ]),
    sec('dip', t('D — Dependency Inversion: التفاصيل تعتمد على الـ policy', 'D — Dependency Inversion: details depend on policy'), [
      p(
        'المبدأ: "الـ high-level modules (الـ business rules) متعتمدش على الـ low-level modules (DB، HTTP، email). الاتنين يعتمدوا على abstractions". يعني الـ `OrderService` يعرف `OrderRepository` interface، والـ `PrismaOrderRepository` هو اللي يـ implement. اتجاه الـ import **اتعكس**: الـ infrastructure بقت هي اللي بتعتمد على الـ domain.',
        'The principle: "high-level modules (business rules) should not depend on low-level modules (DB, HTTP, email). Both should depend on abstractions." So `OrderService` knows an `OrderRepository` interface and `PrismaOrderRepository` implements it. The import direction is **inverted**: infrastructure now depends on the domain.',
      ),
      diagram(`
        flowchart LR
          subgraph Before
            A1["OrderService"] --> B1["PrismaClient"]
          end
          subgraph After
            A2["OrderService"] --> I["OrderRepository interface"]
            C2["PrismaOrderRepository"] -.implements.-> I
          end
      `, t('قبل وبعد الـ DIP: السهم من الـ infrastructure بقى رايح ناحية الـ domain.', 'Before and after DIP: the arrow from infrastructure now points toward the domain.')),
      code('typescript', `
        // domain/order-repository.ts  (owned by the domain)
        export interface OrderRepository {
          save(order: Order): Promise<void>;
          findById(id: string): Promise<Order | null>;
        }

        // domain/order-service.ts
        export class OrderService {
          constructor(private orders: OrderRepository, private clock: () => Date) {}
          async place(cart: Cart): Promise<Order> {
            const order = Order.fromCart(cart, this.clock());
            await this.orders.save(order);
            return order;
          }
        }

        // infra/prisma-order-repository.ts
        export class PrismaOrderRepository implements OrderRepository {
          constructor(private prisma: PrismaClient) {}
          async save(o: Order) { await this.prisma.order.create({ data: toRow(o) }); }
          async findById(id: string) { const r = await this.prisma.order.findUnique({ where: { id } }); return r && toDomain(r); }
        }

        // composition root (main.ts)
        const service = new OrderService(new PrismaOrderRepository(prisma), () => new Date());
      `, {
        notes: [
          [9, 'حتى الوقت بقى dependency — كده الـ test يقدر يثبّت التاريخ.', 'Even time is a dependency — tests can now freeze the date.'],
          [25, 'الـ composition root هو المكان الوحيد اللي بيعرف الـ concrete classes.', 'The composition root is the only place that knows the concrete classes.'],
        ],
      }),
      p(
        'DIP مبدأ، و Dependency Injection تقنية لتطبيقه. الـ frameworks زي Angular و [[nestjs|NestJS]] و Laravel عندهم DI container بيعمل الـ wiring ده أوتوماتيك — شوف [[patterns-dependency-injection]].',
        'DIP is a principle; Dependency Injection is a technique to apply it. Frameworks like Angular, [[nestjs|NestJS]] and Laravel ship DI containers that do this wiring automatically — see [[patterns-dependency-injection]].',
      ),
    ]),
    sec('balance', t('SOLID في الواقع: إمتى تطبق وإمتى تبطل', 'SOLID in practice: when to apply and when to stop'), [
      h('علامات إنك محتاج SOLID', 'Signs you need SOLID'),
      ul(
        ['كل feature جديدة بتعدّل نفس الـ 3 ملفات وبتكسر حاجة.', 'Every new feature edits the same three files and breaks something.'],
        ['الـ unit tests محتاجة DB حقيقية أو mocks ضخمة.', 'Unit tests need a real database or huge mocks.'],
        ['`switch` على type بيتكرر في أكتر من مكان.', 'A `switch` on a type is repeated in several places.'],
      ),
      h('علامات إنك زودتها', 'Signs you over-applied it'),
      ul(
        ['interface لكل class وليه implementation واحد بس ومش هيبقى غيره.', 'An interface per class with exactly one implementation and no prospect of another.'],
        ['عشان تفهم request واحد لازم تفتح 9 ملفات.', 'Understanding one request requires opening nine files.'],
        ['classes بـ method واحدة اسمها `execute` في كل حتة من غير سبب.', 'Single-method `execute` classes everywhere without reason.'],
      ),
      mistake(
        'تحويل الـ SRP لـ "كل class تعمل method واحدة". ده بيفتت الـ cohesion ويخلي الكود صعب المتابعة. الـ SRP عن **أسباب التغيير**.',
        'Turning SRP into "every class has one method". That shreds cohesion and makes code hard to follow. SRP is about **reasons to change**.',
      ),
      best(
        'ابدأ بسيط، ولما تحس بالألم (تعديلات متكررة، tests صعبة) طبّق المبدأ اللي بيعالج الألم ده بالظبط. SOLID أداة refactoring أكتر منه تصميم مسبق — شوف [[se-principles-refactoring]].',
        'Start simple, and when you feel pain (repeated edits, hard tests) apply the principle that addresses that exact pain. SOLID is more a refactoring tool than up-front design — see [[se-principles-refactoring]].',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي وصف أدق للـ Single Responsibility Principle؟', 'Which is the most accurate description of SRP?'),
      options: [t('كل class ليها method واحدة', 'Every class has one method'), t('كل module مسؤول قدام actor واحد / سبب واحد للتغيير', 'Each module answers to one actor / has one reason to change'), t('كل ملف فيه class واحدة', 'One class per file'), t('ممنوع الـ inheritance', 'Inheritance is forbidden')],
      answer: 1,
      explanation: t('Uncle Bob نفسه وضّح إن المقصود أسباب التغيير (actors)، مش عدد الـ methods.', 'Uncle Bob clarified that it is about reasons to change (actors), not method count.'),
      difficulty: 'beginner',
    },
    {
      q: t('subclass بترمي `NotSupportedException` في method موجودة في الـ parent. ده مخالفة لإيه؟', 'A subclass throws `NotSupportedException` from a method declared by its parent. Which principle is violated?'),
      options: [t('OCP', 'OCP'), t('LSP', 'LSP'), t('DIP', 'DIP'), t('DRY', 'DRY')],
      answer: 1,
      explanation: t('الكود اللي بيستخدم الـ parent مش هيقدر يستبدله بالـ subclass من غير crash.', 'Code using the parent cannot substitute the subclass without crashing.'),
      difficulty: 'intermediate',
    },
    {
      q: t('في الـ DIP، مين المفروض "يملك" الـ `OrderRepository` interface؟', 'Under DIP, who should "own" the `OrderRepository` interface?'),
      options: [t('الـ ORM package', 'The ORM package'), t('الـ domain / business layer', 'The domain / business layer'), t('الـ controller', 'The controller'), t('الـ database', 'The database')],
      answer: 1,
      explanation: t('الـ abstraction بتتعرف بلغة الـ domain واحتياجه، والـ infrastructure هي اللي بتتكيف معاها.', 'The abstraction is defined in the domain\'s terms and needs; infrastructure adapts to it.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إمتى إضافة interface عشان OCP تبقى قرار غلط غالباً؟', 'When is adding an interface for OCP usually the wrong call?'),
      options: [t('لما فيه 4 payment gateways', 'When there are four payment gateways'), t('لما فيه implementation واحد ومفيش أي تغيير متوقع', 'When there is one implementation and no expected variation'), t('لما محتاج تـ mock في الـ tests', 'When you need to mock in tests'), t('في الـ PHP بس', 'Only in PHP')],
      answer: 1,
      explanation: t('ده indirection من غير فايدة — YAGNI.', 'That is indirection without benefit — YAGNI.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Refactor لـ notification service بـ SOLID', 'Refactor a notification service with SOLID'),
      difficulty: 'intermediate',
      requirements: [
        t('عندك `NotificationService.send(user, type, msg)` فيه `switch` على email/sms/push وكل branch بيعمل `new` للـ client بتاعه', 'You have `NotificationService.send(user, type, msg)` with a `switch` on email/sms/push where each branch `new`s its client'),
        t('خليه يقبل channels جديدة من غير تعديل (OCP)', 'Make it accept new channels without modification (OCP)'),
        t('اعكس الـ dependencies عشان تقدر تختبره من غير network (DIP)', 'Invert dependencies so it is testable without network (DIP)'),
      ],
      hints: [t('interface `NotificationChannel` فيه `name` و `send`.', 'A `NotificationChannel` interface with `name` and `send`.')],
      expected: t('service بياخد list من channels في الـ constructor، و test بـ fake channel.', 'A service that takes a list of channels in its constructor, plus a test using a fake channel.'),
      solution: {
        lang: 'typescript',
        code: `export interface NotificationChannel {
  readonly name: 'email' | 'sms' | 'push' | string;
  send(user: User, message: string): Promise<void>;
}

export class NotificationService {
  private channels: Map<string, NotificationChannel>;
  constructor(channels: NotificationChannel[]) {
    this.channels = new Map(channels.map((c) => [c.name, c]));
  }
  async send(user: User, channelName: string, message: string): Promise<void> {
    const channel = this.channels.get(channelName);
    if (!channel) throw new Error(\`Unknown channel: \${channelName}\`);
    await channel.send(user, message);
  }
}

// test
const sent: string[] = [];
const fake: NotificationChannel = { name: 'sms', send: async (_u, m) => { sent.push(m); } };
await new NotificationService([fake]).send(user, 'sms', 'hi');
// expect(sent).toEqual(['hi'])`,
      },
      explanation: t(
        'إضافة WhatsApp = class جديدة بتتسجل في الـ composition root. الـ service نفسه مش بيعرف أي SDK، فالـ test سريع ومن غير network.',
        'Adding WhatsApp = a new class registered at the composition root. The service knows no SDK, so the test is fast and network-free.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ Dependency Inversion والفرق بينه وبين Dependency Injection.', 'Explain Dependency Inversion and how it differs from Dependency Injection.'),
      a: t(
        'DIP مبدأ تصميم: الـ business logic يعتمد على abstractions هو اللي بيعرّفها، والـ infrastructure تـ implement. الـ DI تقنية: الـ dependencies بتتمرر من برا (constructor) بدل ما الـ class تعمل `new`. ممكن تعمل DI من غير DIP (تحقن `PrismaClient` مباشرة)، وممكن تطبق DIP بـ factory من غير container.',
        'DIP is a design principle: business logic depends on abstractions it defines, and infrastructure implements them. DI is a technique: dependencies are passed in (constructor) rather than `new`ed inside. You can do DI without DIP (injecting `PrismaClient` directly), and DIP with a factory and no container.',
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إيه هو الـ composition root؟', 'What is a composition root?')],
      mistakes: [t('اعتبار الاتنين نفس الحاجة.', 'Treating the two as the same thing.')],
    },
    {
      q: t('اديني مثال حقيقي لمخالفة LSP قابلتها.', 'Give a real example of an LSP violation you have met.'),
      a: t(
        'مثال شائع: `CachedUserRepository` بيرجع data قديمة بعد `save` مباشرة، فالكود اللي بيعمل save ثم find بيشوف قيمة قديمة — الـ postcondition اتضعّف. أو `ReadOnlyCollection` بيرمي في `add`. الحل: نصلح السلوك (invalidate cache) أو نقسم الـ interface.',
        'A common one: a `CachedUserRepository` returns stale data right after `save`, so code that saves then finds sees an old value — the postcondition was weakened. Or a `ReadOnlyCollection` that throws on `add`. Fix the behavior (invalidate the cache) or split the interface.',
      ),
      level: 'advanced',
      kind: 'scenario',
    },
    {
      q: t('هل SOLID مناسب لـ React functional components؟', 'Does SOLID apply to React functional components?'),
      a: t(
        'أيوه بأشكال تانية: SRP = فصل الـ data fetching (custom hook) عن العرض؛ OCP = composition عن طريق `children` و render props بدل props boolean كتير؛ ISP = props صغيرة مركزة؛ DIP = الـ component يعتمد على hook أو context مش على `fetch` مباشرة.',
        'Yes, in different shapes: SRP = separate data fetching (a custom hook) from rendering; OCP = composition via `children` and render props instead of many boolean props; ISP = small focused props; DIP = the component depends on a hook or context rather than calling `fetch` directly.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['se-principles-separation-of-concerns', 'se-principles-refactoring', 'patterns-strategy', 'patterns-dependency-injection', 'backend-arch', 'nestjs'],
  realWorld: [
    t('Laravel service container و contracts (`Illuminate\\Contracts\\Cache\\Repository`) تطبيق مباشر لـ DIP.', 'Laravel\'s service container and contracts (`Illuminate\\Contracts\\Cache\\Repository`) are a direct application of DIP.'),
    t('Angular `HttpInterceptor` و NestJS providers بيسمحوا تضيف سلوك من غير تعديل الكود الأصلي (OCP).', 'Angular `HttpInterceptor` and NestJS providers let you add behavior without modifying existing code (OCP).'),
    t('payment modules في متاجر مصرية بتضيف Fawry و InstaPay و Valu كـ gateways منفصلة.', 'Payment modules in Egyptian e-commerce add Fawry, InstaPay and Valu as separate gateways.'),
  ],
};
export default lesson;
