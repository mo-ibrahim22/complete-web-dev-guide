import { t, p, h, ul, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'backend-arch-ddd',
  title: t('أساسيات Domain-Driven Design', 'Domain-Driven Design Fundamentals'),
  summary: t(
    'الـ Entities والـ Value Objects والـ Aggregates والـ Bounded Contexts: إزاي تبني الكود حوالين الـ business نفسه مش حوالين الـ tables.',
    'Entities, value objects, aggregates and bounded contexts: building code around the business itself rather than around tables.',
  ),
  difficulty: 'advanced',
  minutes: 22,
  prerequisites: ['backend-arch-clean-hexagonal', 'backend-arch-repository-di'],
  objectives: [
    t('تفرق بين Entity و Value Object وتكتب كل واحد صح', 'Distinguish entities from value objects and implement each correctly'),
    t('تصمم Aggregate بيحمي الـ invariants ويحدد حدود الـ transaction', 'Design an aggregate that protects invariants and defines transaction boundaries'),
    t('تقسم نظام لـ Bounded Contexts وترسم الـ context map', 'Split a system into bounded contexts and draw a context map'),
    t('تعرف إمتى DDD يستاهل وإمتى يبقى over-engineering', 'Know when DDD pays off and when it is over-engineering'),
  ],
  sections: [
    sec('what', t('يعني إيه DDD؟', 'What is DDD?'), [
      p(
        "الـ DDD (Eric Evans، 2003) فكرته إن أصعب حاجة في أغلب الأنظمة مش الـ technology، **الـ business نفسه**. فبنخلي الكود يعكس لغة الخبراء: لو المحاسب بيقول \"الفاتورة بتتقفل\" يبقى عندنا `invoice.close()` مش `UPDATE invoices SET status = 3`. اللغة المشتركة دي اسمها **Ubiquitous Language** وبتتقال في الاجتماعات والكود والـ tests بنفس الكلمات.",
        "DDD (Eric Evans, 2003) starts from the observation that the hardest part of most systems is not the technology but **the business itself**. Code should mirror the experts' language: if accountants say \"the invoice is closed\", we have `invoice.close()`, not `UPDATE invoices SET status = 3`. This shared vocabulary is the **Ubiquitous Language**, used identically in meetings, code and tests.",
      ),
      table(
        [t('النوع', 'Kind'), t('بيتكلم عن', 'Concerned with'), t('أمثلة', 'Examples')],
        [t('Strategic DDD', 'Strategic DDD'), t('تقسيم النظام وعلاقات الفرق', 'Splitting the system and team relationships'), 'Bounded Context, Context Map, Subdomains'],
        [t('Tactical DDD', 'Tactical DDD'), t('تصميم الكود جوه context واحد', 'Designing code inside one context'), 'Entity, Value Object, Aggregate, Domain Event, Repository'],
      ),
    ]),
    sec('building-blocks', t('Entity و Value Object', 'Entities and value objects'), [
      p(
        "الـ **Entity** ليها identity بتفضل ثابتة حتى لو كل الـ attributes اتغيرت: العميل اللي غير اسمه وعنوانه هو نفس العميل. الـ **Value Object** ملهوش identity، بيتعرف بقيمته بس، وبيبقى **immutable**: 100 جنيه = 100 جنيه، ومينفعش \"تعدّل\" الـ 100 تبقى 120، بتعمل object جديد.",
        "An **Entity** has an identity that persists even if every attribute changes: a customer who changes name and address is still the same customer. A **Value Object** has no identity, is defined only by its value, and is **immutable**: 100 EGP equals 100 EGP, and you never \"modify\" 100 into 120 — you create a new object.",
      ),
      code('typescript', `
        export class Money {
          private constructor(readonly cents: number, readonly currency: 'EGP' | 'USD') {
            if (!Number.isInteger(cents) || cents < 0) throw new Error('INVALID_AMOUNT');
          }
          static of(cents: number, currency: 'EGP' | 'USD') { return new Money(cents, currency); }

          add(other: Money): Money {
            if (other.currency !== this.currency) throw new Error('CURRENCY_MISMATCH');
            return new Money(this.cents + other.cents, this.currency);
          }
          equals(o: Money) { return o.cents === this.cents && o.currency === this.currency; }
        }

        export class Email {
          readonly value: string;
          constructor(raw: string) {
            const v = raw.trim().toLowerCase();
            if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(v)) throw new Error('INVALID_EMAIL');
            this.value = v;
          }
        }

        console.log(Money.of(500, 'EGP').add(Money.of(250, 'EGP')).cents);
        console.log(Money.of(1, 'EGP').equals(Money.of(1, 'EGP')));
      `, {
        notes: [
          ['2-4', 'الـ constructor بيرفض أي قيمة غلط، فمستحيل يبقى عندك Money في حالة invalid.', 'The constructor rejects invalid values, so an invalid Money can never exist.'],
          ['8-9', '`add` بيرجع object جديد — immutability.', '`add` returns a new object — immutability.'],
          ['14-21', 'بدل ما الـ email يبقى `string` في كل حتة ويتعمله validate 10 مرات، بقى type ليه قواعده.', 'Instead of a `string` validated in ten places, the email becomes a type with its own rules.'],
        ],
        output: `750
true`,
      }),
      tip(
        "الـ Value Objects أسهل مكسب في DDD حتى لو مش هتطبق الباقي: `Money` و `Email` و `DateRange` و `PhoneNumber` بيشيلوا validation متكرر وبيمنعوا bugs زي جمع دولار على جنيه. في Laravel استخدم custom casts عشان Eloquent يحولهم أوتوماتيك.",
        "Value objects are the cheapest DDD win even if you adopt nothing else: `Money`, `Email`, `DateRange` and `PhoneNumber` remove duplicated validation and prevent bugs like adding dollars to pounds. In Laravel, use custom casts so Eloquent converts them automatically.",
      ),
    ]),
    sec('aggregates', t('الـ Aggregates: حدود الـ consistency', 'Aggregates: consistency boundaries'), [
      p(
        "الـ **Aggregate** مجموعة entities و value objects بتتعامل كوحدة واحدة، ليها **Aggregate Root** واحد بس هو اللي العالم الخارجي يكلمه. الـ root مسؤول عن الـ **invariants** — القواعد اللي لازم تبقى صح دايماً. مثال: الـ Order مينفعش يزيد عن 50 item، ومينفعش تضيف item بعد ما يتشحن. لو أي كود يقدر يعمل `orderItems.push()` مباشرة، القاعدة دي هتتكسر في حتة ما.",
        "An **Aggregate** is a cluster of entities and value objects treated as one unit, with a single **Aggregate Root** that outsiders talk to. The root enforces **invariants** — rules that must always hold. Example: an order may not exceed 50 items, and items may not be added after shipping. If any code can call `orderItems.push()` directly, that rule will break somewhere.",
      ),
      code('typescript', `
        type OrderStatus = 'draft' | 'placed' | 'shipped';

        export class Order {
          private items: OrderLine[] = [];
          private status: OrderStatus = 'draft';
          private events: DomainEvent[] = [];

          constructor(readonly id: string, readonly customerId: string) {}

          addItem(productId: string, qty: number, unitPrice: Money) {
            if (this.status !== 'draft') throw new Error('ORDER_LOCKED');
            if (this.items.length >= 50) throw new Error('TOO_MANY_ITEMS');
            const existing = this.items.find(i => i.productId === productId);
            existing ? existing.increase(qty) : this.items.push(new OrderLine(productId, qty, unitPrice));
          }

          place() {
            if (this.items.length === 0) throw new Error('EMPTY_ORDER');
            this.status = 'placed';
            this.events.push({ type: 'OrderPlaced', orderId: this.id, total: this.total().cents });
          }

          total(): Money {
            return this.items.reduce((sum, i) => sum.add(i.subtotal()), Money.of(0, 'EGP'));
          }

          pullEvents() { const e = this.events; this.events = []; return e; }
        }
      `, {
        notes: [
          ['4', '`items` private — مفيش طريق تعدلها غير عن طريق الـ root.', '`items` is private — the only way to change it is through the root.'],
          ['11-12', 'الـ invariants محمية في مكان واحد.', 'Invariants are enforced in one place.'],
          ['20', 'الـ aggregate بيسجل Domain Event، والـ application layer ينشره بعد الـ commit.', 'The aggregate records a domain event; the application layer publishes it after commit.'],
        ],
      }),
      h('قواعد Vaughn Vernon للـ aggregates', "Vaughn Vernon's aggregate rules"),
      ul(
        ["اعمل الـ aggregates **صغيرة**: الـ Order مش لازم يحتوي الـ Customer كله.", "Design **small** aggregates: an Order need not contain the whole Customer."],
        ["اشير للـ aggregates التانية **بالـ ID** مش بالـ object reference.", "Reference other aggregates **by ID**, not by object reference."],
        ["**transaction واحدة = aggregate واحد**. لو عملية بتعدل اتنين، الثاني يتحدث بـ eventual consistency عن طريق domain event.", "**One transaction = one aggregate.** If an operation changes two, update the second via eventual consistency through a domain event."],
        ["استخدم optimistic locking (عمود `version`) عشان تمنع اتنين يعدلوا نفس الـ aggregate في نفس الوقت.", "Use optimistic locking (a `version` column) to stop concurrent modifications of the same aggregate."],
      ),
    ]),
    sec('bounded-contexts', t('الـ Bounded Contexts والـ Context Map', 'Bounded contexts and the context map'), [
      p(
        "كلمة \"Product\" في الـ Catalog معناها صور ووصف وسعر، وفي الـ Warehouse معناها وزن ومكان على الرف، وفي الـ Billing معناها tax code. محاولة تعمل `Product` model واحد يخدم الكل بتطلعلك class فيه 80 column ومحدش بيفهمه. الـ **Bounded Context** حدود (غالباً module أو service) جواها كل كلمة ليها معنى واحد بالظبط.",
        "The word \"Product\" means images, description and price in the Catalog, weight and shelf location in the Warehouse, and a tax code in Billing. Forcing one `Product` model to serve all of them yields an 80-column class nobody understands. A **Bounded Context** is a boundary (usually a module or service) inside which each term has exactly one meaning.",
      ),
      diagram(`
        flowchart LR
          subgraph Catalog["Catalog Context"]
            CP["Product: name, images, price"]
          end
          subgraph Ordering["Ordering Context"]
            OO["Order, OrderLine with productId + snapshot price"]
          end
          subgraph Shipping["Shipping Context"]
            SP["Parcel: weight, address"]
          end
          subgraph Payments["Payments Context - external Stripe"]
            PP["Charge"]
          end
          Catalog -->|"Published Language: ProductPriced event"| Ordering
          Ordering -->|"OrderPlaced event"| Shipping
          Ordering -->|"Anti-Corruption Layer"| Payments
      `, t('Context map: كل context ليه model خاص بيه، والتواصل بـ events أو ACL.', 'Context map: each context owns its model; communication is via events or an ACL.')),
      table(
        [t('العلاقة', 'Relationship'), t('معناها', 'Meaning')],
        ['Shared Kernel', t('اتنين contexts بيشاركوا جزء صغير من الـ model بالاتفاق', 'Two contexts share a small part of the model by agreement')],
        ['Customer / Supplier', t('الـ upstream بيراعي احتياجات الـ downstream', 'Upstream accommodates downstream needs')],
        ['Conformist', t('الـ downstream بيقبل model الـ upstream زي ما هو', 'Downstream adopts the upstream model as-is')],
        ['Anti-Corruption Layer', t('طبقة ترجمة بتحمي الـ model بتاعك من model خارجي (زي Stripe أو legacy ERP)', 'A translation layer protecting your model from a foreign one (Stripe, a legacy ERP)')],
        ['Open Host / Published Language', t('API أو event schema موثق لأي حد يستهلكه', 'A documented API or event schema anyone can consume')],
      ),
      tip(
        "الـ Bounded Contexts هي أحسن طريقة تحدد بيها حدود الـ modules في [[backend-arch-monolith-microservices|modular monolith]] أو حدود الـ microservices. قسّم بالـ business capability مش بالـ technical layer.",
        "Bounded contexts are the best way to draw module boundaries in a [[backend-arch-monolith-microservices|modular monolith]] or microservice boundaries. Split by business capability, not by technical layer.",
      ),
    ]),
    sec('laravel', t('DDD عملي في Laravel', 'Pragmatic DDD in Laravel'), [
      code('php', `
        // app/Domain/Billing/ValueObjects/Money.php
        final class Money
        {
            public function __construct(public readonly int $cents, public readonly string $currency)
            {
                if ($cents < 0) throw new \\InvalidArgumentException('Negative money');
            }
        }

        // app/Domain/Billing/Casts/MoneyCast.php
        final class MoneyCast implements CastsAttributes
        {
            public function get($model, string $key, $value, array $attributes): Money
            {
                return new Money((int) $value, $attributes['currency']);
            }

            public function set($model, string $key, $value, array $attributes): array
            {
                return [$key => $value->cents, 'currency' => $value->currency];
            }
        }

        // Invoice model كـ aggregate root
        final class Invoice extends Model
        {
            protected $casts = ['total' => MoneyCast::class];

            public function close(): void
            {
                if ($this->status !== 'open') throw new InvoiceAlreadyClosed($this->id);
                $this->status = 'closed';
                $this->closed_at = now();
                event(new InvoiceClosed($this->id));
            }
        }
      `, {
        notes: [
          ['5', '`readonly` في PHP 8.1+ بيضمن immutability للـ value object.', '`readonly` (PHP 8.1+) guarantees value-object immutability.'],
          ['11-22', 'الـ custom cast بيخلي Eloquent يرجعلك `Money` بدل int.', 'The custom cast makes Eloquent hand you a `Money` instead of an int.'],
          ['30-36', 'الـ business rule في الـ model نفسه، مش في controller.', 'The business rule lives on the model itself, not in a controller.'],
        ],
      }),
    ]),
    sec('when', t('إمتى DDD يستاهل', 'When DDD is worth it'), [
      ul(
        ["**Core domain** معقد ومتغير (pricing، underwriting، logistics) — أيوه.", "A complex, evolving **core domain** (pricing, underwriting, logistics) — yes."],
        ["**Supporting/Generic subdomains** (auth، إرسال إيميلات) — استخدم حل جاهز أو CRUD بسيط.", "**Supporting/generic subdomains** (auth, email sending) — use an off-the-shelf solution or simple CRUD."],
        ["فريق صغير بيبني MVP — خد الـ Ubiquitous Language والـ Value Objects بس.", "A small team building an MVP — adopt only the Ubiquitous Language and value objects."],
      ),
      mistake(
        "Anemic domain model: classes كلها getters/setters وكل الـ logic في services. ده بيرجعك لـ transaction scripts بس بشكل أعقد.",
        "Anemic domain model: classes of only getters/setters with all logic in services. It is transaction scripts with extra ceremony.",
      ),
      mistake(
        "Aggregate ضخم (Customer فيه كل الـ orders والـ invoices). كل تعديل بيعمل lock على كل حاجة وبيحمّل آلاف الـ rows.",
        "A giant aggregate (a Customer holding all orders and invoices). Every change locks everything and loads thousands of rows.",
      ),
      best(
        "ابدأ بـ Event Storming مع خبراء الـ business: حطوا الـ domain events على الحيطة بالترتيب، وهتلاقي الـ aggregates والـ contexts بتبان لوحدها.",
        "Start with Event Storming alongside business experts: put domain events on a wall in order and aggregates and contexts emerge naturally.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي واحد Value Object؟', 'Which one is a value object?'),
      options: [t('Customer', 'Customer'), t('Order', 'Order'), t('Address', 'Address'), t('BankAccount', 'BankAccount')],
      answer: 2,
      explanation: t('العنوان بيتعرف بقيمته: نفس الشارع والمدينة = نفس العنوان، ومفيش identity.', 'An address is defined by its value: same street and city means the same address, with no identity.'),
      difficulty: 'beginner',
    },
    {
      q: t('عملية بتعدل Order و Inventory مع بعض. التوصية في DDD؟', 'An operation changes an Order and Inventory together. The DDD recommendation?'),
      options: [
        t('transaction واحدة كبيرة على الاتنين', 'One big transaction across both'),
        t('تعدل الـ Order، وتنشر domain event والـ Inventory يتحدث بـ eventual consistency', 'Modify the Order, publish a domain event, and update Inventory with eventual consistency'),
        t('تدمجهم في aggregate واحد', 'Merge them into one aggregate'),
        t('تعدل الـ tables بـ SQL مباشر', 'Update tables with raw SQL'),
      ],
      answer: 1,
      explanation: t('قاعدة transaction واحدة لكل aggregate بتقلل الـ locking وبتسهل التقسيم بعدين.', 'One transaction per aggregate reduces locking and eases later decomposition.'),
      difficulty: 'advanced',
    },
    {
      q: t('الـ Anti-Corruption Layer بيستخدم لإيه؟', 'What is an Anti-Corruption Layer for?'),
      options: [t('تشفير الداتا', 'Encrypting data'), t('ترجمة model خارجي لـ model بتاعك عشان ميلوثوش', 'Translating a foreign model into yours so it does not leak in'), t('منع SQL injection', 'Preventing SQL injection'), t('الـ caching', 'Caching')],
      answer: 1,
      explanation: t('بيحمي لغتك الداخلية من مفاهيم نظام legacy أو API خارجي.', 'It protects your internal language from the concepts of a legacy system or external API.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صمم aggregate للحجوزات', 'Design a booking aggregate'),
      difficulty: 'advanced',
      requirements: [
        t('عيادة: الـ `Appointment` ليها `DateRange` (value object) ودكتور ومريض', 'A clinic: an `Appointment` has a `DateRange` (value object), a doctor and a patient'),
        t('Invariants: مدة الكشف بين 15 و 60 دقيقة، والإلغاء مسموح قبل الميعاد بـ 24 ساعة بس', 'Invariants: duration 15–60 minutes; cancellation only allowed 24 hours before'),
        t('سجل domain event `AppointmentCancelled`', 'Record an `AppointmentCancelled` domain event'),
      ],
      hints: [t('منع التعارض بين مواعيد نفس الدكتور مش invariant جوه aggregate واحد — فكر ليه', 'Preventing overlaps across a doctor\'s appointments is not an invariant of a single aggregate — think about why')],
      solution: {
        lang: 'typescript',
        code: `export class DateRange {
  constructor(readonly start: Date, readonly end: Date) {
    const mins = (end.getTime() - start.getTime()) / 60000;
    if (mins < 15 || mins > 60) throw new Error('INVALID_DURATION');
  }
}

export class Appointment {
  private status: 'booked' | 'cancelled' = 'booked';
  private events: { type: string; id: string }[] = [];
  constructor(readonly id: string, readonly doctorId: string, readonly patientId: string, readonly slot: DateRange) {}

  cancel(now: Date) {
    if (this.status === 'cancelled') return;
    if (this.slot.start.getTime() - now.getTime() < 24 * 3600_000) throw new Error('TOO_LATE_TO_CANCEL');
    this.status = 'cancelled';
    this.events.push({ type: 'AppointmentCancelled', id: this.id });
  }
  pullEvents() { const e = this.events; this.events = []; return e; }
}
// Overlap prevention spans many appointments: enforce it with a DB exclusion
// constraint or a DoctorSchedule aggregate per doctor per day.`,
      },
      explanation: t('الـ invariants اللي جوه موعد واحد في الـ aggregate، أما منع التعارض فمحتاج حد أكبر (schedule لكل يوم) أو constraint في الـ DB.', 'Single-appointment invariants live in the aggregate; overlap prevention needs a larger boundary (a per-day schedule) or a DB constraint.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تحدد حدود الـ aggregate؟', 'How do you decide aggregate boundaries?'),
      a: t("أبدأ من الـ invariants: إيه القواعد اللي لازم تبقى صح **فوراً** في نفس الـ transaction؟ الحاجات دي بس تبقى جوه aggregate واحد. أي قاعدة تستحمل تأخير ثواني تتعمل بـ domain events و eventual consistency. وأخلي الـ aggregate صغير وأشير للباقي بالـ ID.", "Start from invariants: which rules must hold **immediately** within one transaction? Only those belong inside one aggregate. Anything that tolerates seconds of delay uses domain events and eventual consistency. Keep aggregates small and reference others by ID."),
      level: 'advanced',
      kind: 'concept',
      followUps: [t('إيه علاقة الـ aggregate بالـ optimistic locking؟', 'How do aggregates relate to optimistic locking?')],
    },
    {
      q: t('الفرق بين Bounded Context و Microservice؟', 'What is the difference between a bounded context and a microservice?'),
      a: t("الـ Bounded Context حد **منطقي** للغة والـ model؛ الـ microservice وحدة **deployment**. context واحد ممكن يبقى module في monolith أو service أو أكتر من service. أحسن microservice boundaries بتطلع من الـ bounded contexts، بس مش لازم كل context يبقى service.", "A bounded context is a **logical** boundary of language and model; a microservice is a **deployment** unit. One context may be a module in a monolith, one service, or several. Good microservice boundaries come from bounded contexts, but not every context must be a service."),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['backend-arch-clean-hexagonal', 'backend-arch-event-driven', 'backend-arch-cqrs', 'backend-arch-monolith-microservices', 'distributed'],
  realWorld: [
    t('شركات الشحن والـ logistics بتستخدم Bounded Contexts زي Booking و Routing و Billing لكل واحد model مختلف لنفس الشحنة.', 'Shipping and logistics companies use contexts like Booking, Routing and Billing, each with its own model of the same shipment.'),
    t('Value Objects زي Money موجودة في مكتبات زي moneyphp/money و dinero.js عشان تمنع أخطاء الـ floating point.', 'Money value objects exist in libraries like moneyphp/money and dinero.js to avoid floating-point errors.'),
  ],
};

export default lesson;
