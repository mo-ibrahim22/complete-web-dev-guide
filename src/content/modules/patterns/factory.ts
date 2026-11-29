import { t, p, h, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'patterns-factory',
  title: t('الـ Factory: Simple Factory و Factory Method و Abstract Factory', 'Factory: Simple Factory, Factory Method and Abstract Factory'),
  summary: t(
    'إزاي تخبي قرار "أعمل أنهي class" ورا function أو method، عشان الكود اللي بيستخدم الـ object ما يتربطش بالـ concrete class.',
    'How to hide the "which class do I instantiate" decision behind a function or method, so code that uses the object is not coupled to the concrete class.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('Creational Patterns', 'Creational Patterns'),
  prerequisites: ['patterns-intro', 'se-principles-solid'],
  objectives: [
    t('تفرّق بين Simple Factory و Factory Method و Abstract Factory', 'Distinguish Simple Factory, Factory Method and Abstract Factory'),
    t('تطبق factory بـ registry map في TypeScript بدل `switch`', 'Implement a factory with a registry map in TypeScript instead of a `switch`'),
    t('تستخدم static named constructors في PHP (`Money::fromPiasters`)', 'Use static named constructors in PHP (`Money::fromPiasters`)'),
    t('تعرف الـ factories في Laravel (model factories، `Storage::disk`)', 'Recognize factories in Laravel (model factories, `Storage::disk`)'),
  ],
  sections: [
    sec('problem', t('المشكلة: `new` بيربطك', 'The problem: `new` couples you'), [
      p(
        'كل `new StripeGateway()` جوه business logic معناه إن الكود ده بقى عارف اسم class محدد، وconstructor parameters بتاعته، وإمتى يختاره. لو عندك 5 أماكن بتعمل `if (country === \'EG\') new FawryGateway() else new StripeGateway()`، أي gateway جديدة = 5 تعديلات. الـ Factory بيجمع قرار الإنشاء في مكان واحد.',
        'Every `new StripeGateway()` inside business logic means that code now knows a concrete class name, its constructor parameters and when to choose it. With five places doing `if (country === \'EG\') new FawryGateway() else new StripeGateway()`, each new gateway means five edits. A Factory gathers the creation decision in one place.',
      ),
    ]),
    sec('simple', t('Simple Factory بـ registry', 'Simple Factory with a registry'), [
      p(
        'الـ Simple Factory مش من الـ GoF رسمياً، بس هو الأكتر استخداماً: function أو class بتاخد parameter وبترجع الـ object المناسب. بدل `switch` استخدم map، فإضافة نوع جديد = سطر registration.',
        'Simple Factory is not formally GoF, but it is the most used: a function or class takes a parameter and returns the right object. Instead of a `switch` use a map, so adding a type is one registration line.',
      ),
      code('typescript', `
        export interface Exporter {
          readonly mime: string;
          export(rows: Record<string, unknown>[]): Buffer;
        }

        class CsvExporter implements Exporter {
          readonly mime = 'text/csv';
          export(rows: Record<string, unknown>[]) {
            const head = Object.keys(rows[0] ?? {});
            const lines = rows.map((r) => head.map((h) => JSON.stringify(r[h] ?? '')).join(','));
            return Buffer.from([head.join(','), ...lines].join('\\n'));
          }
        }
        class JsonExporter implements Exporter {
          readonly mime = 'application/json';
          export(rows: Record<string, unknown>[]) { return Buffer.from(JSON.stringify(rows)); }
        }

        const registry = {
          csv: () => new CsvExporter(),
          json: () => new JsonExporter(),
        } satisfies Record<string, () => Exporter>;

        export type ExportFormat = keyof typeof registry;

        export function createExporter(format: ExportFormat): Exporter {
          return registry[format]();
        }

        // Express route: GET /reports/sales?format=csv
        const exporter = createExporter('csv');
        console.log(exporter.mime, exporter.export([{ id: 1, total: 450 }]).toString());
      `, {
        notes: [
          ['19-22', 'الـ registry: كل نوع جديد سطر واحد. `satisfies` بيتأكد من الشكل من غير ما يوسّع الـ type.', 'The registry: each new type is one line. `satisfies` checks the shape without widening the type.'],
          [24, 'الـ `ExportFormat` بيتولد من الـ registry، فالـ `?format=pdf` غير المدعوم compile error لو جه من كود.', '`ExportFormat` is derived from the registry, so an unsupported `pdf` is a compile error when it comes from code.'],
        ],
        output: `text/csv id,total
1,450`,
      }),
      tip(
        'لو الـ format جاي من query string (user input)، اعمل validate بـ zod (`z.enum([\'csv\', \'json\'])`) قبل ما تنده الـ factory — الـ types مش بتحميك runtime.',
        'If the format comes from a query string (user input), validate it with zod (`z.enum([\'csv\', \'json\'])`) before calling the factory — types do not protect you at runtime.',
      ),
    ]),
    sec('factory-method', t('Factory Method (GoF)', 'Factory Method (GoF)'), [
      p(
        'في الـ Factory Method، الـ base class فيها algorithm عام بيحتاج object، بس **الـ subclass هي اللي بتقرر** نوعه عن طريق override لـ method إنشاء. الكود العام ما يعرفش الـ concrete product.',
        'In Factory Method, a base class contains a general algorithm that needs an object, but **subclasses decide** its type by overriding a creation method. The general code never knows the concrete product.',
      ),
      diagram(`
        classDiagram
          class Notification {
            <<abstract>>
            +send(user: User, text: string) void
            #createChannel()* Channel
          }
          class OtpNotification {
            #createChannel() Channel
          }
          class MarketingNotification {
            #createChannel() Channel
          }
          class Channel {
            <<interface>>
            +deliver(to: string, text: string) void
          }
          class SmsChannel
          class EmailChannel
          Notification <|-- OtpNotification
          Notification <|-- MarketingNotification
          Channel <|.. SmsChannel
          Channel <|.. EmailChannel
          OtpNotification ..> SmsChannel : creates
          MarketingNotification ..> EmailChannel : creates
          Notification ..> Channel : uses
      `),
      code('php', `
        <?php
        abstract class Notification
        {
            public function send(User $user, string $text): void
            {
                $channel = $this->createChannel();          // factory method
                $channel->deliver($this->recipient($user), $this->format($text));
                Log::info('notification.sent', ['type' => static::class, 'user' => $user->id]);
            }

            abstract protected function createChannel(): Channel;
            abstract protected function recipient(User $user): string;
            protected function format(string $text): string { return $text; }
        }

        final class OtpNotification extends Notification
        {
            protected function createChannel(): Channel { return new SmsChannel(config('services.sms')); }
            protected function recipient(User $user): string { return $user->phone; }
        }

        final class MarketingNotification extends Notification
        {
            protected function createChannel(): Channel { return new EmailChannel(); }
            protected function recipient(User $user): string { return $user->email; }
            protected function format(string $text): string { return $text . "\\n\\nUnsubscribe: /u"; }
        }
      `, {
        notes: [
          ['4-9', 'الـ algorithm ثابت (اختار channel، ابعت، سجّل) — ده Template Method بيستخدم Factory Method.', 'The algorithm is fixed (pick channel, send, log) — a Template Method using a Factory Method.'],
          [11, 'كل subclass ملزمة تقرر الـ channel.', 'Each subclass must decide the channel.'],
        ],
      }),
    ]),
    sec('named-constructors', t('Static factory methods (named constructors)', 'Static factory methods (named constructors)'), [
      p(
        'أبسط وأشهر استخدام عملي: static methods بأسماء واضحة بدل constructor واحد بـ flags. الاسم بيوضح النية، وتقدر تعمل validation أو caching.',
        'The simplest, most common practical use: clearly named static methods instead of one constructor with flags. The name states intent, and you can validate or cache.',
      ),
      code('php', `
        <?php
        final class Money
        {
            private function __construct(public readonly int $piasters, public readonly string $currency) {}

            public static function egp(float $pounds): self { return new self((int) round($pounds * 100), 'EGP'); }
            public static function fromPiasters(int $p, string $currency = 'EGP'): self { return new self($p, $currency); }
            public static function zero(): self { return new self(0, 'EGP'); }
        }

        $price = Money::egp(149.99);           // clearer than new Money(14999, 'EGP')
        $date  = Carbon::createFromFormat('d/m/Y', '25/01/2025'); // same idea in Carbon
      `, {
        notes: [[4, 'الـ constructor private بيجبر الكل يعدي على الـ named factories.', 'The private constructor forces everyone through the named factories.']],
      }),
      code('typescript', `
        // TypeScript equivalents you already use
        const d = Date.UTC(2025, 0, 25);
        const arr = Array.from({ length: 3 }, (_, i) => i * 2);
        const url = URL.parse('https://api.example.com/v1'); // returns null instead of throwing
        console.log(arr, url?.hostname);
      `, { output: "[ 0, 2, 4 ] api.example.com" }),
    ]),
    sec('abstract-factory', t('Abstract Factory: عائلة objects متوافقة', 'Abstract Factory: families of compatible objects'), [
      p(
        'لما تحتاج تعمل **مجموعة** objects لازم يكونوا من نفس "العيلة": مثلاً storage + queue + mailer لـ AWS، أو نفس التلاتة لـ local development. الـ Abstract Factory interface بيعرّف method لكل product، وكل implementation بترجع عيلة متوافقة.',
        'When you need a **set** of objects that must belong to the same "family" — say storage + queue + mailer for AWS, or the same three for local development — an Abstract Factory interface defines one method per product, and each implementation returns a compatible family.',
      ),
      code('typescript', `
        interface InfraFactory {
          storage(): FileStorage;
          queue(): JobQueue;
          mailer(): Mailer;
        }

        class AwsInfra implements InfraFactory {
          storage() { return new S3Storage(process.env.BUCKET!); }
          queue() { return new SqsQueue(process.env.QUEUE_URL!); }
          mailer() { return new SesMailer(); }
        }
        class LocalInfra implements InfraFactory {
          storage() { return new DiskStorage('./storage'); }
          queue() { return new InMemoryQueue(); }
          mailer() { return new ConsoleMailer(); }
        }

        const infra: InfraFactory = process.env.NODE_ENV === 'production' ? new AwsInfra() : new LocalInfra();
      `, {
        notes: [[18, 'قرار واحد في الـ composition root بيضمن إنك ما تخلطش S3 مع InMemoryQueue بالغلط.', 'One decision at the composition root ensures you never accidentally mix S3 with InMemoryQueue.']],
      }),
      table(
        [t('النوع', 'Kind'), t('مين بيقرر', 'Who decides'), t('مثال حقيقي', 'Real example')],
        ['Simple Factory', t('function/class واحدة بـ parameter', 'One function/class with a parameter'), "`Storage::disk('s3')` in Laravel"],
        ['Factory Method', t('الـ subclass بالـ override', 'Subclass via override'), t('`Notification` subclasses، Angular `ErrorHandler`', '`Notification` subclasses, Angular `ErrorHandler`')],
        ['Static named constructor', t('static method باسم واضح', 'A clearly named static method'), '`Money::egp()`, `Carbon::parse()`, `Array.from()`'],
        ['Abstract Factory', t('object بيعمل عيلة كاملة', 'An object producing a whole family'), t('UI kits (theme)، cloud providers', 'UI kits (themes), cloud providers')],
      ),
      h('Laravel model factories', 'Laravel model factories'),
      code('php', `
        <?php
        // database/factories/OrderFactory.php — a factory for TEST DATA
        class OrderFactory extends Factory
        {
            public function definition(): array
            {
                return [
                    'user_id' => User::factory(),
                    'total_piasters' => fake()->numberBetween(1000, 500000),
                    'status' => OrderStatus::Pending,
                ];
            }

            public function paid(): static
            {
                return $this->state(fn () => ['status' => OrderStatus::Paid, 'paid_at' => now()]);
            }
        }

        $orders = Order::factory()->count(3)->paid()->create();
      `, {
        notes: [
          [9, '`User::factory()` بيعمل user مرتبط أوتوماتيك — factories بتتركب.', '`User::factory()` creates a related user automatically — factories compose.'],
          [14, 'الـ states بتخلي الـ tests تتقري: `->paid()`.', 'States make tests read well: `->paid()`.'],
        ],
      }),
      mistake(
        'Factory لكل class حتى لو ليها implementation واحد ومفيش اختيار. لو مفيش قرار، `new` عادي أو DI container كفاية.',
        'A factory for every class even with one implementation and no choice. If there is no decision, a plain `new` or the DI container is enough.',
      ),
      best(
        'ركّز الـ factories في الـ composition root أو في الـ DI container bindings. الـ business logic تطلب interface وبس.',
        'Keep factories at the composition root or in DI container bindings. Business logic asks for an interface and nothing more.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الفرق الأساسي بين Factory Method و Simple Factory؟', 'The key difference between Factory Method and Simple Factory?'),
      options: [t('Factory Method بيعتمد على inheritance والـ subclass بتقرر', 'Factory Method relies on inheritance; subclasses decide'), t('Simple Factory أسرع', 'Simple Factory is faster'), t('مفيش فرق', 'No difference'), t('Factory Method لازم يبقى static', 'Factory Method must be static')],
      answer: 0,
      explanation: t('في Factory Method قرار الإنشاء بيتعمل override في الـ subclass.', 'In Factory Method the creation decision is overridden in a subclass.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`Storage::disk(\'s3\')` في Laravel مثال على إيه؟', '`Storage::disk(\'s3\')` in Laravel is an example of…'),
      options: [t('Simple Factory', 'Simple Factory'), t('Observer', 'Observer'), t('Command', 'Command'), t('Decorator', 'Decorator')],
      answer: 0,
      explanation: t('بياخد اسم وبيرجع driver مناسب بنفس الـ interface.', 'It takes a name and returns the matching driver behind one interface.'),
      difficulty: 'beginner',
    },
    {
      q: t('إمتى Abstract Factory مناسب؟', 'When is Abstract Factory appropriate?'),
      options: [t('لما عايز object واحد', 'When you need one object'), t('لما عايز عيلة objects لازم تبقى متوافقة', 'When you need a family of objects that must be compatible'), t('لما مفيش interfaces', 'When there are no interfaces'), t('للـ logging بس', 'Only for logging')],
      answer: 1,
      explanation: t('بيضمن إن كل الـ products من نفس العيلة.', 'It guarantees all products come from the same family.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Payment gateway factory حسب البلد', 'Payment gateway factory by country'),
      difficulty: 'intermediate',
      requirements: [
        t('`PaymentGateway` interface فيه `charge(amountPiasters)`', 'A `PaymentGateway` interface with `charge(amountPiasters)`'),
        t('مصر → Paymob، السعودية → Tap، غير كده → Stripe', 'Egypt → Paymob, Saudi Arabia → Tap, otherwise → Stripe'),
        t('من غير `switch` ومع type-safe country codes', 'No `switch`, with type-safe country codes'),
      ],
      solution: {
        lang: 'typescript',
        code: `interface PaymentGateway { readonly name: string; charge(amountPiasters: number): Promise<string> }

class Paymob implements PaymentGateway { name = 'paymob'; async charge(a: number) { return \`pm_\${a}\`; } }
class Tap implements PaymentGateway { name = 'tap'; async charge(a: number) { return \`tap_\${a}\`; } }
class Stripe implements PaymentGateway { name = 'stripe'; async charge(a: number) { return \`pi_\${a}\`; } }

const byCountry = {
  EG: () => new Paymob(),
  SA: () => new Tap(),
} satisfies Partial<Record<string, () => PaymentGateway>>;

export function gatewayFor(country: string): PaymentGateway {
  const make = byCountry[country as keyof typeof byCountry] ?? (() => new Stripe());
  return make();
}

console.log(gatewayFor('EG').name, gatewayFor('FR').name); // paymob stripe`,
      },
      explanation: t(
        'الـ map هو الـ registry، والـ default بـ `??`. إضافة الإمارات = سطر واحد. الـ callers بيتعاملوا مع `PaymentGateway` بس.',
        'The map is the registry with a `??` default. Adding the UAE = one line. Callers only deal with `PaymentGateway`.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح الفرق بين Factory Method و Abstract Factory.', 'Explain Factory Method versus Abstract Factory.'),
      a: t(
        'Factory Method: method واحدة بتعمل product واحد، والـ subclass بتقرر نوعه (inheritance). Abstract Factory: object فيه methods لإنشاء عيلة products مترابطة، وبتبدل العيلة كلها بتبديل الـ factory (composition). الـ Abstract Factory غالباً بيتبني من factory methods.',
        'Factory Method: one method creates one product, and a subclass decides its type (inheritance). Abstract Factory: an object with methods to create a family of related products; swapping the factory swaps the whole family (composition). An Abstract Factory is often built from factory methods.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('Factory ولا DI container؟', 'Factory or DI container?'),
      a: t(
        'الـ container نفسه factory عام بيحل الـ dependencies. بستخدم factory صريحة لما القرار بيعتمد على **runtime data** (نوع الـ export من الـ request، بلد الـ user). لو القرار ثابت وقت الـ boot، الـ container binding كفاية.',
        'The container itself is a general factory resolving dependencies. I use an explicit factory when the decision depends on **runtime data** (export format from the request, user country). If the decision is fixed at boot, a container binding suffices.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['patterns-intro', 'patterns-builder', 'patterns-strategy', 'patterns-dependency-injection', 'laravel'],
  realWorld: [
    t('`Storage::disk()` و `Cache::store()` و `Mail::mailer()` في Laravel كلها factories.', '`Storage::disk()`, `Cache::store()` and `Mail::mailer()` in Laravel are all factories.'),
    t('`React.createElement` و `document.createElement` factories.', '`React.createElement` and `document.createElement` are factories.'),
    t('Model factories في Laravel و fishery/factory.ts في TypeScript لبيانات الـ tests.', 'Model factories in Laravel and fishery in TypeScript for test data.'),
  ],
};
export default lesson;
