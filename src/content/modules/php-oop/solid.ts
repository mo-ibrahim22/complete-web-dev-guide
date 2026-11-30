import { t, p, ul, code, diagram, table, tip, info, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const design = t('التصميم', 'Design');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-oop-solid
  {
    id: 'php-oop-solid',
    title: t('مبادئ SOLID في PHP', 'SOLID Principles in PHP'),
    summary: t(
      'الخمس مبادئ اللي بتخلي الكود الـ OOP سهل يتغير ويتختبر: SRP و OCP و LSP و ISP و DIP، كل واحد بمثال PHP "قبل وبعد" من مشروع e-commerce.',
      'The five principles that keep OOP code easy to change and test — SRP, OCP, LSP, ISP and DIP — each with a PHP before/after example from an e-commerce project.',
    ),
    difficulty: 'advanced',
    minutes: 24,
    group: design,
    prerequisites: ['php-oop-abstract-interfaces', 'php-oop-inheritance-polymorphism'],
    objectives: [
      t('تشرح كل مبدأ من SOLID بكلامك وتدي مثال PHP', 'Explain each SOLID principle in your own words with a PHP example'),
      t('تكتشف الـ violations في كود حقيقي (god class، `instanceof` chains، fat interfaces)', 'Spot violations in real code (god classes, `instanceof` chains, fat interfaces)'),
      t('تعمل refactor خطوة بخطوة من غير over-engineering', 'Refactor step by step without over-engineering'),
    ],
    sections: [
      sec('overview', t('SOLID في سطر لكل حرف', 'SOLID in one line per letter'), [
        p(
          "SOLID مش قوانين، دي heuristics بتقلل تمن التغيير. السؤال اللي ورا كل مبدأ: \"لما الـ requirement يتغير، كام ملف هلمس وكام حاجة ممكن تتكسر؟\" المبادئ دي بتبني على الـ interfaces والـ polymorphism اللي شفناهم في [[php-oop-abstract-interfaces]].",
          'SOLID is not law; it is a set of heuristics that lower the cost of change. The question behind each one: "when a requirement changes, how many files do I touch and what might break?" They build on the interfaces and polymorphism from [[php-oop-abstract-interfaces]].',
        ),
        table(
          [t('الحرف', 'Letter'), t('المبدأ', 'Principle'), t('السؤال', 'The question it asks')],
          ['S', 'Single Responsibility', t('الـ class دي عندها كام سبب تتغير؟', 'How many reasons does this class have to change?')],
          ['O', 'Open/Closed', t('أقدر أضيف feature من غير ما أعدّل كود شغال؟', 'Can I add a feature without editing working code?')],
          ['L', 'Liskov Substitution', t('أقدر أحط أي subclass مكان الـ parent من غير مفاجآت؟', 'Can any subclass replace its parent without surprises?')],
          ['I', 'Interface Segregation', t('حد مجبر ينفذ methods مش محتاجها؟', 'Is anyone forced to implement methods they do not need?')],
          ['D', 'Dependency Inversion', t('الـ business logic معتمد على abstractions ولا تفاصيل؟', 'Does business logic depend on abstractions or on details?')],
        ),
      ]),
      sec('srp', t('S — Single Responsibility', 'S — Single Responsibility'), [
        p(
          "الـ class يبقى ليها **سبب واحد تتغير** — يعني مسؤولة قدام \"جهة\" واحدة. الـ `OrderService` اللي بيحسب الإجمالي، ويكتب في الـ DB، ويبعت إيميل، ويعمل PDF هيتغير لو المحاسبة غيرت الضرايب، أو الـ DBA غير الـ schema، أو الماركتينج غيروا الإيميل.",
          'A class should have **one reason to change** — it answers to one "actor". An `OrderService` that computes totals, writes to the DB, sends emails and renders PDFs changes when accounting changes tax rules, when the DBA changes the schema, or when marketing changes the email.',
        ),
        code('php', `
          <?php
          // BEFORE: one class, four reasons to change
          final class OrderService
          {
              public function place(array $cart, string $email): void
              {
                  $total = 0;
                  foreach ($cart as $line) {
                      $total += $line['price'] * $line['qty'];
                  }
                  $total *= 1.14; // VAT

                  $pdo = new PDO('mysql:host=db;dbname=shop', 'root', 'secret');
                  $pdo->prepare('INSERT INTO orders (email, total) VALUES (?, ?)')
                      ->execute([$email, $total]);

                  mail($email, 'Order placed', "Total: {$total}");
              }
          }
        `, {
          notes: [
            [7, 'منطق تسعير (المحاسبة).', 'Pricing logic (accounting).'],
            [13, 'persistence + credentials hard-coded (البنية التحتية).', 'Persistence with hard-coded credentials (infrastructure).'],
            [17, 'notifications (الماركتينج).', 'Notifications (marketing).'],
          ],
        }),
        code('php', `
          <?php
          // AFTER: each class has one job; OrderService only orchestrates
          final class PriceCalculator
          {
              public function __construct(private float $vatRate = 0.14) {}

              /** @param list<array{price:int, qty:int}> $cart */
              public function total(array $cart): int
              {
                  $net = array_sum(array_map(fn ($l) => $l['price'] * $l['qty'], $cart));
                  return (int) round($net * (1 + $this->vatRate));
              }
          }

          interface OrderRepository { public function save(string $email, int $total): int; }
          interface OrderNotifier { public function placed(string $email, int $total): void; }

          final class PlaceOrder
          {
              public function __construct(
                  private PriceCalculator $prices,
                  private OrderRepository $orders,
                  private OrderNotifier $notifier,
              ) {}

              public function __invoke(array $cart, string $email): int
              {
                  $total = $this->prices->total($cart);
                  $id = $this->orders->save($email, $total);
                  $this->notifier->placed($email, $total);
                  return $id;
              }
          }
        `, {
          notes: [
            [3, 'تغيير الضريبة = تعديل هنا بس، وسهل تعمله unit test.', 'A tax change touches only this class, which is trivial to unit-test.'],
            [15, 'الـ persistence والـ notification ورا interfaces.', 'Persistence and notification sit behind interfaces.'],
            [26, 'الـ use case بقى بيحكي القصة في 3 سطور.', 'The use case now tells the story in three lines.'],
          ],
        }),
        tip(
          "علامات الـ SRP violation: اسم فيه \"And\" أو \"Manager\"، class فوق 300-400 سطر، constructor بياخد 7+ dependencies، أو tests محتاجة mocks كتير مالهاش علاقة ببعض.",
          'SRP smells: a name containing "And" or "Manager", a class over 300–400 lines, a constructor with 7+ dependencies, or tests needing many unrelated mocks.',
        ),
      ]),
      sec('ocp', t('O — Open/Closed', 'O — Open/Closed'), [
        p(
          "مفتوح للإضافة، مقفول للتعديل. لو كل ما تضيف وسيلة دفع جديدة بتفتح نفس الـ `switch` وتعدّله، كل إضافة بتعرّض الوسايل القديمة للكسر. الحل: polymorphism — كل وسيلة class بتنفذ interface، والكود الأساسي مايعرفش أسماءهم.",
          'Open for extension, closed for modification. If adding a payment method means editing the same `switch` every time, each addition risks breaking the existing ones. The fix is polymorphism: each method is a class implementing an interface, and the core code never names them.',
        ),
        code('php', `
          <?php
          interface PaymentGateway
          {
              public function supports(string $method): bool;
              public function charge(int $amount): string; // returns transaction id
          }

          final class CardGateway implements PaymentGateway
          {
              public function supports(string $m): bool { return $m === 'card'; }
              public function charge(int $amount): string { return 'card_' . $amount; }
          }

          final class FawryGateway implements PaymentGateway
          {
              public function supports(string $m): bool { return $m === 'fawry'; }
              public function charge(int $amount): string { return 'fawry_' . $amount; }
          }

          final class Checkout
          {
              /** @param iterable<PaymentGateway> $gateways */
              public function __construct(private iterable $gateways) {}

              public function pay(string $method, int $amount): string
              {
                  foreach ($this->gateways as $g) {
                      if ($g->supports($method)) {
                          return $g->charge($amount);
                      }
                  }
                  throw new DomainException("Unsupported payment method {$method}");
              }
          }

          $checkout = new Checkout([new CardGateway(), new FawryGateway()]);
          echo $checkout->pay('fawry', 25000);
        `, {
          notes: [
            [14, 'إضافة Fawry = class جديدة. `Checkout` ماتلمسش.', 'Adding Fawry is a new class; `Checkout` is untouched.'],
            [23, 'الـ gateways بتتحقن (في Laravel بـ tagged services).', 'Gateways are injected (in Laravel, via tagged services).'],
          ],
          output: 'fawry_25000',
        }),
        info(
          "OCP مش معناه \"ماتعدلش أي كود أبدا\". معناه إن الـ variation المتوقعة (وسايل دفع، shipping providers، export formats) تبقى نقطة extension. متعملش abstraction لحاجة مش هتتغير.",
          'OCP does not mean "never edit code". It means the expected axis of variation (payment methods, shipping providers, export formats) should be an extension point. Do not abstract things that will not vary.',
        ),
      ]),
      sec('lsp', t('L — Liskov Substitution', 'L — Liskov Substitution'), [
        p(
          "أي subclass لازم يتحط مكان الـ parent والكود اللي بيستخدمه يفضل صح. يعني: ماتقويش الـ preconditions، ماتضعفش الـ postconditions، وماترميش exceptions جديدة مش متوقعة. المثال المشهور: `Square extends Rectangle`.",
          'A subclass must be usable wherever its parent is, without breaking callers. That means: do not strengthen preconditions, do not weaken postconditions, and do not throw unexpected new exceptions. The classic example is `Square extends Rectangle`.',
        ),
        code('php', `
          <?php
          class FileStorage
          {
              public function put(string $path, string $contents): void { /* write */ }
              public function delete(string $path): void { /* delete */ }
          }

          // VIOLATION: callers of FileStorage expect delete() to work
          final class ReadOnlyArchive extends FileStorage
          {
              public function delete(string $path): void
              {
                  throw new LogicException('Archive is read-only');
              }
          }

          function cleanup(FileStorage $s, array $paths): void
          {
              foreach ($paths as $p) {
                  $s->delete($p); // explodes for ReadOnlyArchive
              }
          }
        `, {
          notes: [
            [9, 'الـ "is-a" في الكلام بس؛ في السلوك هو مش storage كامل.', 'It is an "is-a" only in naming; behaviorally it is not a full storage.'],
            [13, 'exception جديدة الـ caller مكانش متوقعها = كسر للعقد.', 'A new exception the caller never expected breaks the contract.'],
          ],
        }),
        code('php', `
          <?php
          // FIX: model capabilities separately
          interface ReadableStorage { public function get(string $path): string; }
          interface WritableStorage extends ReadableStorage
          {
              public function put(string $path, string $contents): void;
              public function delete(string $path): void;
          }

          final class S3Storage implements WritableStorage { /* ... */ }
          final class ArchiveStorage implements ReadableStorage { /* ... */ }

          function cleanup(WritableStorage $s, array $paths): void { /* safe */ }
        `, {
          notes: [[13, 'الـ type system دلوقتي بيمنع تبعت archive لـ cleanup.', 'The type system now prevents passing an archive to cleanup.']],
        }),
        tip(
          "PHP نفسها بتطبق جزء من LSP: الـ parameter types لازم تكون contravariant (نفس النوع أو أوسع) والـ return types covariant (نفس النوع أو أضيق). مخالفتها = Fatal error.",
          'PHP enforces part of LSP: parameter types must be contravariant (same or wider) and return types covariant (same or narrower). Violations are fatal errors.',
        ),
      ]),
      sec('isp', t('I — Interface Segregation', 'I — Interface Segregation'), [
        p(
          "ماتجبرش class تنفذ methods مش محتاجاها. interface ضخم زي `Worker { work(); eat(); sleep(); }` بيخلي `Robot` يكتب `eat()` فاضية أو يرمي exception (وده كمان LSP violation). قسّمه لـ interfaces صغيرة role-based.",
          'Do not force a class to implement methods it does not need. A fat `Worker { work(); eat(); sleep(); }` makes `Robot` write an empty `eat()` or throw (also an LSP violation). Split it into small role interfaces.',
        ),
        code('php', `
          <?php
          // Small role interfaces instead of one ExportService with 6 methods
          interface ExportsCsv { public function toCsv(iterable $rows): string; }
          interface ExportsPdf { public function toPdf(iterable $rows): string; }

          final class SimpleCsvExporter implements ExportsCsv
          {
              public function toCsv(iterable $rows): string
              {
                  $out = fopen('php://temp', 'r+');
                  foreach ($rows as $row) {
                      fputcsv($out, $row);
                  }
                  rewind($out);
                  return stream_get_contents($out);
              }
          }

          final class SalesReport
          {
              public function __construct(private ExportsCsv $csv) {}
              public function download(): string { return $this->csv->toCsv([['id', 'total'], [1, 500]]); }
          }

          echo (new SalesReport(new SimpleCsvExporter()))->download();
        `, {
          notes: [
            [3, 'كل interface = قدرة واحدة.', 'Each interface represents one capability.'],
            [21, 'الـ client بيطلب اللي محتاجه بس، فالـ test double أبسط.', 'The client asks only for what it needs, so test doubles are simpler.'],
          ],
          output: `
            id,total
            1,500
          `,
        }),
      ]),
      sec('dip', t('D — Dependency Inversion', 'D — Dependency Inversion'), [
        p(
          "الـ high-level modules (الـ business rules) ماتعتمدش على low-level modules (MySQL، Stripe، SMTP). الاتنين يعتمدوا على abstraction، **والـ abstraction يملكها الـ high-level**. يعني الـ interface `OrderRepository` بيتكتب بلغة الـ domain جنب الـ use case، والـ `MySqlOrderRepository` هو اللي \"بيتبع\" العقد ده.",
          'High-level modules (business rules) must not depend on low-level modules (MySQL, Stripe, SMTP). Both depend on an abstraction, **and the high-level side owns that abstraction**. The `OrderRepository` interface is written in domain language next to the use case, and `MySqlOrderRepository` conforms to it.',
        ),
        diagram(`
          flowchart TB
            subgraph Domain["Domain / Application"]
              UC["PlaceOrder"] --> I["OrderRepository interface"]
            end
            subgraph Infra["Infrastructure"]
              M["MySqlOrderRepository"]
              F["InMemoryOrderRepository - tests"]
            end
            M -. implements .-> I
            F -. implements .-> I
        `, t('سهم الـ dependency من الـ infrastructure رايح للـ domain، مش العكس.', 'The dependency arrow points from infrastructure into the domain, not the other way.')),
        p(
          "DIP هو **المبدأ**، والـ Dependency Injection هو **التقنية** اللي بتطبقه (تمرير الـ dependency من بره)، والـ container هو **الأداة** اللي بتأتمت ده. التفاصيل في [[php-oop-dependency-injection]].",
          'DIP is the **principle**; Dependency Injection is the **technique** that applies it (passing dependencies in from outside); a container is the **tool** that automates it. Details in [[php-oop-dependency-injection]].',
        ),
      ]),
      sec('balance', t('التوازن: SOLID من غير over-engineering', 'Balance: SOLID without over-engineering'), [
        mistake(
          "إنك تعمل interface لكل class \"عشان SOLID\" (`UserServiceInterface` ليه implementation واحد وعمره ما هيبقى ليه تاني). ده indirection من غير فايدة. اعمل interface عند boundary حقيقي (I/O، third-party) أو variation حقيقية.",
          'Creating an interface for every class "for SOLID" (`UserServiceInterface` with exactly one implementation forever). That is indirection without benefit. Add interfaces at real boundaries (I/O, third parties) or real variation points.',
        ),
        mistake(
          "تقطيع الـ SRP لدرجة إن كل method في class، والـ feature الواحدة متفرقة على 15 ملف.",
          'Slicing SRP so finely that every method gets its own class and one feature is scattered across 15 files.',
        ),
        best(
          "ابدأ بسيط، ولما تحس بالألم (تعديل بيكسر حاجة تانية، test صعب يتكتب، `if` على النوع بيتكرر) طبّق المبدأ المناسب. الـ refactoring مع tests أرخص من التصميم المبالغ فيه من الأول.",
          'Start simple; when you feel pain (a change breaks something unrelated, a test is hard to write, type `if`s repeat), apply the relevant principle. Refactoring under tests is cheaper than speculative design.',
        ),
        ul(
          ['`instanceof` chains أو `switch` على type → غالبا OCP/polymorphism.', '`instanceof` chains or `switch` on type → usually OCP/polymorphism.'],
          ['method بترمي `NotImplemented` → LSP/ISP.', 'A method throwing `NotImplemented` → LSP/ISP.'],
          ['`new PDO(...)` أو `new StripeClient()` جوه business logic → DIP.', '`new PDO(...)` or `new StripeClient()` inside business logic → DIP.'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('class `Invoice` فيها `calculate()` و `saveToDb()` و `renderPdf()`. أنهي مبدأ متكسر أساسا؟', 'An `Invoice` class has `calculate()`, `saveToDb()` and `renderPdf()`. Which principle is primarily violated?'),
        options: ['SRP', 'LSP', 'ISP', 'OCP'],
        answer: 0,
        explanation: t('3 أسباب مختلفة للتغيير في class واحدة.', 'Three different reasons to change in one class.'),
        difficulty: 'beginner',
      },
      {
        q: t('subclass بتعمل override لـ method وبترمي `LogicException` الـ parent مكانش بيرميها. ده مخالفة لـ...', 'A subclass overrides a method to throw a `LogicException` the parent never threw. This violates...'),
        options: ['SRP', 'OCP', 'LSP', 'DIP'],
        answer: 2,
        explanation: t('الـ subclass مش قابلة للاستبدال مكان الـ parent.', 'The subclass is not substitutable for its parent.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في DIP، مين "يملك" الـ interface `PaymentGateway`؟', 'Under DIP, who "owns" the `PaymentGateway` interface?'),
        options: [t('الـ Stripe SDK', 'The Stripe SDK'), t('الـ high-level module (الـ domain/application)', 'The high-level module (domain/application)'), t('الـ framework', 'The framework')],
        answer: 1,
        explanation: t('الـ abstraction بتتصمم بحسب احتياج الـ business، والـ infrastructure بتنفذها.', 'The abstraction is shaped by business needs; infrastructure implements it.'),
        difficulty: 'advanced',
      },
      {
        q: t('أنهي واحدة علامة على مخالفة OCP؟', 'Which is a sign of an OCP violation?'),
        options: [t('`switch ($type)` بيتعدل مع كل نوع جديد', 'A `switch ($type)` edited for every new type'), t('class صغيرة', 'A small class'), t('interface فيها method واحدة', 'An interface with one method')],
        answer: 0,
        explanation: t('كل إضافة بتعدّل كود موجود بدل ما تضيف class.', 'Every addition modifies existing code rather than adding a class.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Refactor لـ ShippingCalculator', 'Refactor a ShippingCalculator'),
        difficulty: 'advanced',
        requirements: [
          t('الكود الأصلي: `switch ($carrier)` بـ `aramex`/`bosta`/`dhl` كل واحد بمعادلة مختلفة', 'Original code: a `switch ($carrier)` over `aramex`/`bosta`/`dhl`, each with a different formula'),
          t('خليه OCP: إضافة carrier جديد = class جديدة بس', 'Make it OCP-compliant: a new carrier means only a new class'),
          t('ارمي exception واضحة لو الـ carrier مش موجود', 'Throw a clear exception for unknown carriers'),
        ],
        hints: [t('interface فيها `code(): string` و `cost(float $kg): int`، و registry بيعمل index بالـ code.', 'An interface with `code(): string` and `cost(float $kg): int`, plus a registry indexed by code.')],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

interface Carrier
{
    public function code(): string;
    public function cost(float $kg): int; // piasters
}

final class Bosta implements Carrier
{
    public function code(): string { return 'bosta'; }
    public function cost(float $kg): int { return 4000 + (int) ceil($kg) * 500; }
}

final class Aramex implements Carrier
{
    public function code(): string { return 'aramex'; }
    public function cost(float $kg): int { return max(6000, (int) ceil($kg * 900)); }
}

final class ShippingCalculator
{
    /** @var array<string, Carrier> */
    private array $carriers = [];

    /** @param iterable<Carrier> $carriers */
    public function __construct(iterable $carriers)
    {
        foreach ($carriers as $c) {
            $this->carriers[$c->code()] = $c;
        }
    }

    public function quote(string $code, float $kg): int
    {
        $carrier = $this->carriers[$code]
            ?? throw new InvalidArgumentException("Unknown carrier {$code}");
        return $carrier->cost($kg);
    }
}

$calc = new ShippingCalculator([new Bosta(), new Aramex()]);
echo $calc->quote('bosta', 2.3); // 5500`,
        },
        explanation: t('الـ calculator مابقاش يعرف أسماء الـ carriers؛ الـ variation اتنقلت لـ classes منفصلة (OCP) وكل واحدة مسؤولة عن معادلتها (SRP).', 'The calculator no longer knows carrier names; variation moved into separate classes (OCP), each owning its formula (SRP).'),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين Dependency Inversion و Dependency Injection.', 'Explain Dependency Inversion vs Dependency Injection.'),
        a: t(
          "Dependency Inversion مبدأ تصميم: الـ business logic يعتمد على abstractions هو اللي بيحددها، مش على تفاصيل زي MySQL. Dependency Injection تقنية: الـ object بياخد الـ dependencies بتاعته من بره (constructor) بدل ما يعمل `new` لوحده. ممكن تعمل DI من غير DIP (تحقن class concrete)، بس DI هي الطريقة الطبيعية لتطبيق DIP.",
          'Dependency Inversion is a design principle: business logic depends on abstractions it defines, not on details such as MySQL. Dependency Injection is a technique: an object receives its dependencies from outside (constructor) rather than creating them with `new`. You can do DI without DIP (injecting a concrete class), but DI is the natural way to apply DIP.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('ادي مثال حقيقي لمخالفة LSP قابلتها.', 'Give a real-world LSP violation you have seen.'),
        a: t(
          "مثال شائع: `CachedUserRepository extends UserRepository` بيرجع data قديمة من `findFresh()` اللي العقد بتاعها بيقول \"دايما من الـ DB\". أو `ReadOnlyCollection extends Collection` بترمي في `add()`. الحل: interfaces منفصلة للقدرات، أو composition بدل inheritance.",
          'A common one: `CachedUserRepository extends UserRepository` returning stale data from `findFresh()` whose contract says "always from the DB". Or `ReadOnlyCollection extends Collection` throwing in `add()`. Fix with separate capability interfaces, or composition over inheritance.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('إمتى SOLID ممكن يضر؟', 'When can SOLID hurt?'),
        a: t(
          "لما يتطبق بشكل dogmatic: interfaces ليها implementation واحد، classes صغيرة جدا لدرجة إن الـ feature تتشتت، abstraction لحاجات عمرها ما هتتغير. ده بيزود الـ cognitive load. الأحسن YAGNI + refactor لما الـ variation تظهر فعلا.",
          'When applied dogmatically: single-implementation interfaces everywhere, classes so tiny a feature is scattered, abstractions for things that never vary. It raises cognitive load. Prefer YAGNI and refactor when real variation appears.',
        ),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['php-oop-abstract-interfaces', 'php-oop-inheritance-polymorphism', 'php-oop-dependency-injection', 'se-principles', 'patterns'],
    realWorld: [
      t('Laravel contracts (`Illuminate\\Contracts\\Cache\\Repository`) = DIP: الكود بيعتمد على الـ contract والـ driver (Redis/file) بيتبدل من الـ config.', 'Laravel contracts (`Illuminate\\Contracts\\Cache\\Repository`) are DIP: code depends on the contract and the driver (Redis/file) is swapped via config.'),
      t('Payment gateways و shipping providers في المتاجر المصرية (Fawry، Paymob، Bosta) مثال كلاسيكي لـ OCP.', 'Payment gateways and shipping providers (Fawry, Paymob, Bosta) in Egyptian stores are a classic OCP case.'),
      t('PSR interfaces (PSR-3 logger، PSR-18 HTTP client) = ISP + DIP على مستوى الـ ecosystem.', 'PSR interfaces (PSR-3 logger, PSR-18 HTTP client) apply ISP and DIP at ecosystem level.'),
    ],
  },
];

export default lessons;
