import { t, p, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'patterns-builder',
  title: t('الـ Builder Pattern والـ Fluent Interfaces', 'The Builder Pattern and Fluent Interfaces'),
  summary: t(
    'بناء objects معقدة خطوة بخطوة بـ API واضحة بدل constructor بـ 10 parameters — من الـ Query Builder في Laravel لحد type-safe builders في TypeScript.',
    'Build complex objects step by step through a readable API instead of a ten-parameter constructor — from Laravel\'s Query Builder to type-safe builders in TypeScript.',
  ),
  difficulty: 'intermediate',
  minutes: 16,
  group: t('Creational Patterns', 'Creational Patterns'),
  prerequisites: ['patterns-factory'],
  objectives: [
    t('تتعرف على مشكلة الـ telescoping constructor', 'Recognize the telescoping-constructor problem'),
    t('تبني fluent builder بـ `build()` بيعمل validation', 'Build a fluent builder whose `build()` validates'),
    t('تفرّق بين mutable builder و immutable builder (Laravel query builder ضد Carbon immutable)', 'Distinguish mutable and immutable builders (Laravel query builder vs immutable Carbon)'),
    t('تستخدم builders في الـ tests (test data builders)', 'Use builders in tests (test data builders)'),
  ],
  sections: [
    sec('problem', t('المشكلة: constructor بـ parameters كتير', 'The problem: constructors with many parameters'), [
      p(
        'بص على `new HttpRequest(\'POST\', url, headers, body, 5000, 3, true, null, \'json\')`. مين فاكر الـ `true` دي معناها إيه؟ ولو عايز تحدد الـ retries بس، لازم تبعت كل اللي قبلها. ده اسمه **telescoping constructor**. الـ Builder بيقسم الإنشاء لخطوات بأسماء، وفي الآخر `build()` بيتأكد إن الـ object صالح.',
        'Look at `new HttpRequest(\'POST\', url, headers, body, 5000, 3, true, null, \'json\')`. Who remembers what that `true` means? And to set only the retries you must pass everything before it. That is the **telescoping constructor**. A Builder splits construction into named steps, and a final `build()` ensures the object is valid.',
      ),
      diagram(`
        classDiagram
          class EmailBuilder {
            -to: string[]
            -subject: string
            -html: string
            -attachments: Attachment[]
            +to(address: string) EmailBuilder
            +subject(text: string) EmailBuilder
            +html(body: string) EmailBuilder
            +attach(file: Attachment) EmailBuilder
            +build() Email
          }
          class Email {
            +to: readonly string[]
            +subject: string
            +html: string
            +attachments: readonly Attachment[]
          }
          class Director {
            +welcomeEmail(user: User) Email
          }
          EmailBuilder ..> Email : builds
          Director --> EmailBuilder : uses
      `, t('الـ builder بيرجع `this` من كل step؛ الـ Director (اختياري) بيغلف وصفات بناء جاهزة.', 'Each builder step returns `this`; the optional Director wraps ready-made build recipes.')),
    ]),
    sec('typescript', t('Fluent builder في TypeScript', 'A fluent builder in TypeScript'), [
      code('typescript', `
        interface Attachment { filename: string; content: Buffer }
        export interface Email {
          readonly to: readonly string[];
          readonly subject: string;
          readonly html: string;
          readonly attachments: readonly Attachment[];
        }

        export class EmailBuilder {
          #to: string[] = [];
          #subject = '';
          #html = '';
          #attachments: Attachment[] = [];

          to(address: string) { this.#to.push(address); return this; }
          subject(text: string) { this.#subject = text.trim(); return this; }
          html(body: string) { this.#html = body; return this; }
          attach(file: Attachment) { this.#attachments.push(file); return this; }

          build(): Email {
            if (!this.#to.length) throw new Error('Email needs at least one recipient');
            if (!this.#subject) throw new Error('Email needs a subject');
            const size = this.#attachments.reduce((s, a) => s + a.content.length, 0);
            if (size > 10 * 1024 * 1024) throw new Error('Attachments exceed 10MB');
            return Object.freeze({
              to: [...this.#to], subject: this.#subject, html: this.#html,
              attachments: [...this.#attachments],
            });
          }
        }

        const email = new EmailBuilder()
          .to('mona@example.com')
          .subject('Your invoice #1042')
          .html('<p>Thanks for your order</p>')
          .build();
        console.log(email.to, Object.isFrozen(email));
      `, {
        notes: [
          [15, 'كل step بترجع `this` — ده اللي بيعمل الـ chaining (fluent interface).', 'Each step returns `this` — that enables chaining (a fluent interface).'],
          ['20-24', 'الـ validation بيتجمع في `build()`: الـ object يا إما صالح يا إما مش موجود.', 'Validation is gathered in `build()`: the object is either valid or never exists.'],
          [25, 'الـ product immutable، والـ arrays منسوخة عشان الـ builder ما يأثرش عليه بعدين.', 'The product is immutable, with copied arrays so the builder cannot affect it later.'],
        ],
        output: "[ 'mona@example.com' ] true",
      }),
      tip(
        'في TypeScript، لو الـ object بسيط، object literal مع `Partial` defaults (`{ ...defaults, ...options }`) غالباً أوضح من builder. استخدم الـ builder لما فيه **ترتيب خطوات** أو **validation مركب** أو **API بتتقري زي جملة**.',
        'In TypeScript, if the object is simple, an object literal with `Partial` defaults (`{ ...defaults, ...options }`) is often clearer than a builder. Use a builder when there is **step ordering**, **compound validation**, or an **API that reads like a sentence**.',
      ),
    ]),
    sec('laravel', t('الـ Builders في Laravel و PHP', 'Builders in Laravel and PHP'), [
      p(
        'أشهر builder في عالم PHP هو الـ **Query Builder** و Eloquent Builder: كل method بتضيف جزء للـ SQL، والـ query ما بتتنفذش لحد ما تنده `get()` أو `first()` أو `paginate()` (دي الـ "build" step).',
        'The most famous builder in PHP is the **Query Builder** and Eloquent Builder: each method adds part of the SQL, and nothing executes until you call `get()`, `first()` or `paginate()` (the "build" step).',
      ),
      code('php', `
        <?php
        $orders = Order::query()
            ->where('merchant_id', $merchant->id)
            ->when($request->status, fn ($q, $status) => $q->where('status', $status))
            ->when($request->date('from'), fn ($q, $from) => $q->where('created_at', '>=', $from))
            ->with(['customer:id,name', 'items'])
            ->latest()
            ->paginate(20);

        // ->toRawSql() (Laravel 10.15+) shows the SQL the builder produced
      `, {
        notes: [
          [4, '`when()` بيضيف الشرط بس لو القيمة موجودة — بدل `if` حوالين الـ builder.', '`when()` adds the clause only when the value is present — instead of `if`s around the builder.'],
          [8, '`paginate()` هو اللي بينفذ — قبله كل حاجة كانت بناء.', '`paginate()` executes — everything before it was construction.'],
        ],
      }),
      code('php', `
        <?php
        // A hand-written immutable builder: each step returns a NEW instance
        final class SmsMessage
        {
            private function __construct(
                public readonly ?string $to = null,
                public readonly string $text = '',
                public readonly bool $unicode = false,
            ) {}

            public static function create(): self { return new self(); }

            public function to(string $phone): self
            {
                if (!preg_match('/^\\+20(10|11|12|15)\\d{8}$/', $phone)) {
                    throw new InvalidArgumentException("Invalid Egyptian mobile: $phone");
                }
                return new self($phone, $this->text, $this->unicode);
            }

            public function text(string $text): self
            {
                $unicode = (bool) preg_match('/[^\\x00-\\x7F]/', $text);
                return new self($this->to, $text, $unicode);
            }
        }

        $base = SmsMessage::create()->text('كود التفعيل 4821');
        $a = $base->to('+201001234567');
        $b = $base->to('+201551234567');   // $base is untouched
        var_dump($a->unicode, $a->to === $b->to);
      `, {
        notes: [
          [16, 'الـ validation بيحصل في كل step — بيدي error بدري وواضح.', 'Validation happens per step — failing early and clearly.'],
          [24, 'رسالة عربي = unicode، وده بيقلل عدد الحروف في الـ SMS من 160 لـ 70.', 'Arabic text = unicode, which cuts the SMS segment limit from 160 to 70 characters.'],
          [29, 'immutable: تقدر تعمل "template" وتشتق منه من غير ما تبوظه.', 'Immutable: you can derive from a "template" without corrupting it.'],
        ],
        output: `bool(true)
bool(false)`,
      }),
      table(
        ['', t('Mutable builder', 'Mutable builder'), t('Immutable builder', 'Immutable builder')],
        [t('كل step', 'Each step'), t('بتعدل `this` وترجعه', 'Mutates `this` and returns it'), t('بترجع نسخة جديدة', 'Returns a new copy')],
        [t('مثال', 'Example'), 'Laravel Query Builder, `EmailBuilder`', '`CarbonImmutable`, `SmsMessage`, Temporal API'],
        [t('خطر', 'Risk'), t('مشاركة الـ builder بين أماكن بتعمل side effects', 'Sharing the builder causes side effects'), t('allocations أكتر (عادة مش مهمة)', 'More allocations (usually negligible)')],
      ),
      mistake(
        'إعادة استخدام Eloquent builder بعد ما ضفت عليه شروط: `$q = Order::where(...); $paid = $q->where(\'status\',\'paid\')->count(); $all = $q->count();` — التانية فيها شرط `paid` كمان لأن الـ builder mutable. استخدم `(clone $q)`.',
        'Reusing an Eloquent builder after adding clauses: `$q = Order::where(...); $paid = $q->where(\'status\',\'paid\')->count(); $all = $q->count();` — the second count still includes `paid` because the builder is mutable. Use `(clone $q)`.',
      ),
    ]),
    sec('test-builders', t('Test Data Builders', 'Test data builders'), [
      p(
        'من أنفع استخدامات الـ Builder: في الـ tests. بدل ما كل test يكتب object كامل بـ 15 field، builder بـ defaults معقولة وكل test بيغير اللي يهمه بس — كده واضح الـ test بيختبر إيه.',
        'One of the most useful applications is in tests. Instead of every test writing a full 15-field object, a builder with sensible defaults lets each test change only what matters — making clear what the test is about.',
      ),
      code('typescript', `
        class OrderBuilder {
          private order: Order = {
            id: 'ord_1', status: 'pending', currency: 'EGP',
            items: [{ sku: 'TSHIRT', price: 25000, qty: 1 }], coupon: null,
          };
          paid() { this.order = { ...this.order, status: 'paid' }; return this; }
          withItem(sku: string, price: number, qty = 1) {
            this.order = { ...this.order, items: [...this.order.items, { sku, price, qty }] };
            return this;
          }
          withCoupon(code: string) { this.order = { ...this.order, coupon: code }; return this; }
          build(): Order { return structuredClone(this.order); }
        }
        const anOrder = () => new OrderBuilder();

        it('does not refund unpaid orders', () => {
          expect(() => refund(anOrder().build())).toThrow('not paid');
        });
        it('applies coupon on paid order total', () => {
          const order = anOrder().paid().withCoupon('RAMADAN10').build();
          expect(total(order)).toBe(22500);
        });
      `, {
        notes: [
          [14, '`anOrder()` بتتقري طبيعي في الـ test: "an order, paid, with coupon".', '`anOrder()` reads naturally in tests: "an order, paid, with coupon".'],
          [17, 'الـ test ده مش مهتم بالـ items — والـ builder بيخبيها.', 'This test does not care about items — the builder hides them.'],
        ],
      }),
      best(
        'خلي `build()` هو المكان الوحيد للـ validation، وخلي الـ product immutable. ولو الـ steps ليها ترتيب إجباري، ممكن تعمل "step builder" بـ types مختلفة لكل مرحلة عشان الـ compiler يجبر الترتيب.',
        'Keep `build()` the single place for validation and make the product immutable. If steps have a mandatory order, a "step builder" with distinct types per stage lets the compiler enforce it.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه المشكلة اللي الـ Builder بيحلها أساساً؟', 'What problem does Builder primarily solve?'),
      options: [t('instance واحدة', 'Single instance'), t('constructors بـ parameters كتير واختيارية', 'Constructors with many optional parameters'), t('التواصل بين objects', 'Communication between objects'), t('الـ caching', 'Caching')],
      answer: 1,
      explanation: t('الـ telescoping constructor هو الدافع الكلاسيكي.', 'The telescoping constructor is the classic motivation.'),
      difficulty: 'beginner',
    },
    {
      q: t('في Laravel، إمتى الـ query بتتنفذ فعلاً؟', 'In Laravel, when does a query actually execute?'),
      options: [t('مع كل `where`', 'On each `where`'), t('مع `get()`/`first()`/`paginate()`/`count()`', 'On `get()`/`first()`/`paginate()`/`count()`'), t('مع `with()`', 'On `with()`'), t('أول ما تعمل `Order::query()`', 'As soon as you call `Order::query()`')],
      answer: 1,
      explanation: t('دي الـ terminal methods اللي بتعمل "build" وتنفذ.', 'Those terminal methods "build" and execute.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه `(clone $query)` مهم أحياناً مع Eloquent؟', 'Why is `(clone $query)` sometimes necessary with Eloquent?'),
      options: [t('عشان الـ performance', 'For performance'), t('عشان الـ builder mutable والشروط بتتراكم', 'Because the builder is mutable and clauses accumulate'), t('عشان Laravel بيطلبه', 'Laravel requires it'), t('عشان الـ eager loading', 'For eager loading')],
      answer: 1,
      explanation: t('أي `where` بتعدل نفس الـ object.', 'Every `where` mutates the same object.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Builder لـ search query في API', 'A builder for an API search query'),
      difficulty: 'intermediate',
      requirements: [
        t('`ProductSearchBuilder` بـ `text()` و `priceBetween(min, max)` و `inCategory()` و `sortBy(field, dir)` و `page(n, size)`', '`ProductSearchBuilder` with `text()`, `priceBetween(min, max)`, `inCategory()`, `sortBy(field, dir)` and `page(n, size)`'),
        t('`build()` بيرجع `URLSearchParams` وبيرمي لو min > max أو size > 100', '`build()` returns `URLSearchParams` and throws if min > max or size > 100'),
      ],
      solution: {
        lang: 'typescript',
        code: `type SortField = 'price' | 'createdAt' | 'rating';

export class ProductSearchBuilder {
  #params = new URLSearchParams();
  #min?: number; #max?: number; #size = 20;

  text(q: string) { if (q.trim()) this.#params.set('q', q.trim()); return this; }
  inCategory(slug: string) { this.#params.append('category', slug); return this; }
  priceBetween(min: number, max: number) { this.#min = min; this.#max = max; return this; }
  sortBy(field: SortField, dir: 'asc' | 'desc' = 'asc') {
    this.#params.set('sort', dir === 'desc' ? \`-\${field}\` : field); return this;
  }
  page(n: number, size = 20) { this.#params.set('page', String(n)); this.#size = size; return this; }

  build(): URLSearchParams {
    if (this.#min !== undefined && this.#max !== undefined && this.#min > this.#max)
      throw new Error('min price cannot exceed max price');
    if (this.#size > 100) throw new Error('page size max is 100');
    const out = new URLSearchParams(this.#params);
    if (this.#min !== undefined) out.set('price[gte]', String(this.#min));
    if (this.#max !== undefined) out.set('price[lte]', String(this.#max));
    out.set('size', String(this.#size));
    return out;
  }
}

console.log(new ProductSearchBuilder().text('laptop').priceBetween(10000, 30000)
  .sortBy('price', 'desc').page(2).build().toString());
// q=laptop&sort=-price&page=2&price%5Bgte%5D=10000&price%5Blte%5D=30000&size=20`,
      },
      explanation: t(
        'الـ validation المركب (min/max مع بعض) مكانه الطبيعي `build()`. الـ output بيتبع convention شائعة للـ filtering في REST APIs — شوف [[api-design-pagination-filtering]].',
        'Compound validation (min/max together) naturally belongs in `build()`. The output follows a common REST filtering convention — see [[api-design-pagination-filtering]].',
      ),
    },
  ],
  interview: [
    {
      q: t('Builder ولا object literal بـ options في TypeScript؟', 'Builder or an options object literal in TypeScript?'),
      a: t(
        'الـ options object أبسط ومناسب لأغلب الحالات، خصوصاً مع named properties و defaults. بستخدم builder لما فيه validation بين الـ fields، أو بناء تدريجي (مثلاً query بتتبني حسب شروط)، أو لما عايز API fluent بتتقري (test builders، query builders).',
        'An options object is simpler and fits most cases, especially with named properties and defaults. I use a builder for cross-field validation, incremental construction (a query built from conditions), or a readable fluent API (test builders, query builders).',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إيه الفرق بين Builder و Factory؟', 'What is the difference between Builder and Factory?'),
      a: t(
        'Factory بيقرر **أنهي** object يتعمل ويرجعه في خطوة واحدة. Builder بيركز على **إزاي** object واحد معقد يتبني على خطوات. ممكن يتجمعوا: factory بترجع builder مجهز.',
        'A Factory decides **which** object to create and returns it in one step. A Builder focuses on **how** one complex object is assembled in steps. They combine: a factory can return a preconfigured builder.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['patterns-factory', 'patterns-intro', 'api-design-pagination-filtering', 'testing', 'laravel'],
  realWorld: [
    t('Laravel Query Builder و Mail `Mailable` و Notification `MailMessage` (`->line()->action()`).', 'Laravel Query Builder, `Mailable` and Notification `MailMessage` (`->line()->action()`).'),
    t('Angular `HttpParams` و `HttpHeaders` immutable builders.', 'Angular `HttpParams` and `HttpHeaders` are immutable builders.'),
    t('Prisma و Drizzle و Knex query builders في Node.', 'Prisma, Drizzle and Knex query builders in Node.'),
  ],
};
export default lesson;
