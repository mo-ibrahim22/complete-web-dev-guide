import { t, p, ul, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'patterns-strategy',
  title: t('الـ Strategy Pattern', 'The Strategy Pattern'),
  summary: t(
    'بدّل الـ algorithm في الـ runtime من غير `if/else` و `switch` بيكبروا مع كل حالة جديدة — حساب الشحن، الخصومات، الـ auth guards، والـ validation rules.',
    'Swap algorithms at runtime without `if/else` and `switch` blocks that grow with every new case — shipping costs, discounts, auth guards and validation rules.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('Behavioral Patterns', 'Behavioral Patterns'),
  prerequisites: ['patterns-intro', 'patterns-factory'],
  objectives: [
    t('تحوّل `switch` على النوع لـ strategies منفصلة بتحقق Open/Closed', 'Turn a `switch` on type into separate strategies that satisfy Open/Closed'),
    t('تكتب strategies كـ classes وكـ functions في TypeScript', 'Write strategies as classes and as functions in TypeScript'),
    t('تختار الـ strategy في الـ runtime (registry / factory / DI)', 'Select a strategy at runtime (registry / factory / DI)'),
    t('تفرّق بين Strategy و State و Template Method', 'Distinguish Strategy from State and Template Method'),
  ],
  sections: [
    sec('problem', t('المشكلة: `switch` بيكبر كل sprint', 'The problem: a `switch` that grows every sprint'), [
      p(
        'عندك متجر بيحسب الشحن: Aramex بسعر حسب الوزن، Bosta بسعر ثابت للقاهرة والجيزة وغيره للمحافظات، و"استلام من الفرع" ببلاش. أول نسخة من الكود بتبقى `switch (method)`. بعد 6 شهور فيه 7 شركات، وكل case فيها 30 سطر، وكل تعديل في واحدة ممكن يكسر التانية، والـ test file بقى 2000 سطر.',
        'Your store computes shipping: Aramex by weight, Bosta at a flat rate for Cairo and Giza and another for other governorates, and "store pickup" for free. The first version is a `switch (method)`. Six months later there are seven carriers, each case is 30 lines, editing one can break another, and the test file has 2,000 lines.',
      ),
      code('typescript', `
        // Before: every new carrier means editing this function
        function shippingCost(method: string, order: Order): number {
          switch (method) {
            case 'aramex':
              return 4500 + Math.ceil(order.weightKg) * 1200;
            case 'bosta':
              return ['Cairo', 'Giza'].includes(order.governorate) ? 5000 : 7500;
            case 'pickup':
              return 0;
            default:
              throw new Error('unknown method');
          }
        }
      `),
      p(
        'الـ **Strategy** بيقول: كل algorithm في كلاس (أو function) لوحده بيـ implement interface واحدة، والـ **Context** (اللي بيستخدمه) بياخد الـ strategy من برة. كأنك في مطعم: الكاشير (Context) بيحسب الفاتورة، بس طريقة الدفع (كاش، فيزا، فوري) strategy بتتحدد ساعتها.',
        'The **Strategy** says: put each algorithm in its own class (or function) implementing one interface, and the **Context** that uses it receives the strategy from outside. Like a restaurant cashier (Context) computing the bill, while the payment method (cash, card, Fawry) is a strategy chosen on the spot.',
      ),
      diagram(`
        classDiagram
          class CheckoutService {
            -strategies: Map~string, ShippingStrategy~
            +quote(order: Order, method: string) number
          }
          class ShippingStrategy {
            <<interface>>
            +readonly id: string
            +supports(order: Order) boolean
            +cost(order: Order) number
          }
          class AramexStrategy { +cost(order) number }
          class BostaStrategy { +cost(order) number }
          class PickupStrategy { +cost(order) number }
          CheckoutService o-- ShippingStrategy
          ShippingStrategy <|.. AramexStrategy
          ShippingStrategy <|.. BostaStrategy
          ShippingStrategy <|.. PickupStrategy
      `, t('الـ Context بيعتمد على الـ interface؛ إضافة شركة شحن = class جديدة بس.', 'The Context depends on the interface; adding a carrier = one new class.')),
    ]),
    sec('ts-classes', t('Strategy بـ classes في TypeScript', 'Strategy with classes in TypeScript'), [
      code('typescript', `
        export interface ShippingStrategy {
          readonly id: string;
          supports(order: Order): boolean;
          cost(order: Order): number;           // piasters
        }

        export class AramexStrategy implements ShippingStrategy {
          readonly id = 'aramex';
          constructor(private base = 4500, private perKg = 1200) {}
          supports(order: Order) { return order.weightKg <= 30; }
          cost(order: Order) { return this.base + Math.ceil(order.weightKg) * this.perKg; }
        }

        export class BostaStrategy implements ShippingStrategy {
          readonly id = 'bosta';
          private static readonly GREATER_CAIRO = new Set(['Cairo', 'Giza', 'Qalyubia']);
          supports(order: Order) { return order.country === 'EG'; }
          cost(order: Order) { return BostaStrategy.GREATER_CAIRO.has(order.governorate) ? 5000 : 7500; }
        }

        export class PickupStrategy implements ShippingStrategy {
          readonly id = 'pickup';
          supports() { return true; }
          cost() { return 0; }
        }

        export class CheckoutService {
          private readonly strategies: Map<string, ShippingStrategy>;
          constructor(strategies: ShippingStrategy[]) {
            this.strategies = new Map(strategies.map((s) => [s.id, s]));
          }
          availableMethods(order: Order) {
            return [...this.strategies.values()].filter((s) => s.supports(order)).map((s) => s.id);
          }
          quote(order: Order, method: string): number {
            const strategy = this.strategies.get(method);
            if (!strategy || !strategy.supports(order)) throw new Error(\`Shipping method \${method} unavailable\`);
            return strategy.cost(order);
          }
        }

        const checkout = new CheckoutService([new AramexStrategy(), new BostaStrategy(), new PickupStrategy()]);
        const order = { weightKg: 2.3, governorate: 'Alexandria', country: 'EG' } as Order;
        console.log(checkout.availableMethods(order), checkout.quote(order, 'aramex'), checkout.quote(order, 'bosta'));
      `, {
        notes: [
          [3, '`supports()` بيخلي كل strategy تقرر هي متاحة ولا لأ — المنطق ده كان متشتت في الـ UI والـ backend.', '`supports()` lets each strategy decide if it applies — logic that used to be scattered across UI and backend.'],
          [9, 'الـ strategies ممكن يبقى ليها config خاص بيها (أسعار) — حاجة صعبة جداً في الـ `switch`.', 'Strategies can carry their own config (prices) — very awkward with a `switch`.'],
          ['30-31', 'registry بالـ id: إضافة strategy جديدة = سطر في الـ list دي (أو binding في الـ DI).', 'A registry keyed by id: adding a strategy = one line in this list (or one DI binding).'],
        ],
        output: "[ 'aramex', 'bosta', 'pickup' ] 8100 7500",
      }),
      tip(
        'كل strategy بقت حاجة صغيرة تقدر تكتبلها unit tests لوحدها، والـ `CheckoutService` بيتختبر بـ fake strategy. الـ test file الضخم اتقسم طبيعي.',
        'Each strategy is now small enough to unit-test alone, and `CheckoutService` is tested with a fake strategy. The giant test file splits naturally.',
      ),
    ]),
    sec('ts-functions', t('Strategy كـ functions', 'Strategies as functions'), [
      p(
        'في JavaScript/TypeScript الـ functions first-class، فلو الـ strategy ملهاش state ولا methods كتير، function بسيطة كفاية. `array.sort(compareFn)` نفسها Strategy pattern: الـ sort algorithm ثابت والـ comparison strategy بتتبعت.',
        'In JavaScript/TypeScript functions are first-class, so if a strategy has no state or extra methods, a plain function suffices. `array.sort(compareFn)` is itself the Strategy pattern: the sort algorithm is fixed and the comparison strategy is passed in.',
      ),
      code('typescript', `
        type DiscountStrategy = (subtotal: number, ctx: { isFirstOrder: boolean; couponCode?: string }) => number;

        const discounts: Record<string, DiscountStrategy> = {
          none: () => 0,
          firstOrder: (subtotal, { isFirstOrder }) => (isFirstOrder ? Math.min(subtotal * 0.15, 10000) : 0),
          ramadan: (subtotal) => (subtotal >= 50000 ? 7500 : 0),
          coupon: (subtotal, { couponCode }) => (couponCode === 'WELCOME50' ? 5000 : 0),
        };

        // Best-of strategy composed from other strategies
        const bestOf = (...strategies: DiscountStrategy[]): DiscountStrategy =>
          (subtotal, ctx) => Math.max(...strategies.map((s) => s(subtotal, ctx)));

        const active = bestOf(discounts.firstOrder, discounts.ramadan, discounts.coupon);
        console.log(active(60000, { isFirstOrder: true }));

        // React: sorting strategies selected from UI state
        const sorters = {
          priceAsc: (a: Product, b: Product) => a.price - b.price,
          newest: (a: Product, b: Product) => b.createdAt.localeCompare(a.createdAt),
          rating: (a: Product, b: Product) => b.rating - a.rating,
        } satisfies Record<string, (a: Product, b: Product) => number>;
        // const visible = useMemo(() => [...products].sort(sorters[sortKey]), [products, sortKey]);
      `, {
        notes: [
          [11, 'الـ strategies بتتركب: `bestOf` نفسه strategy مبني من strategies تانية.', 'Strategies compose: `bestOf` is itself a strategy built from other strategies.'],
          [15, 'firstOrder = min(9000, 10000) = 9000، ramadan = 7500 ⇒ الأكبر 9000.', 'firstOrder = min(9000, 10000) = 9000, ramadan = 7500 ⇒ the max is 9000.'],
          [22, '`satisfies` بيتأكد من الشكل ويحافظ على الـ keys literal عشان `keyof typeof sorters` يبقى union دقيق.', '`satisfies` checks the shape while keeping literal keys, so `keyof typeof sorters` is a precise union.'],
        ],
        output: '9000',
      }),
    ]),
    sec('php', t('Strategy في PHP و Laravel', 'Strategy in PHP and Laravel'), [
      p(
        'Laravel نفسه مبني على strategies: الـ auth **guards** (`session`, `sanctum`, `token`)، الـ hashing drivers (`bcrypt`, `argon2id`)، والـ cache/queue drivers. كلها بتتختار من الـ config. وفي كودك، الـ container مع **tagging** بيخليك تسجل strategies من غير ما تعدّل الـ context:',
        'Laravel itself is built on strategies: auth **guards** (`session`, `sanctum`, `token`), hashing drivers (`bcrypt`, `argon2id`), and cache/queue drivers — all selected via config. In your own code, the container with **tagging** lets you register strategies without editing the context:',
      ),
      code('php', `
        <?php
        interface ShippingStrategy
        {
            public function id(): string;
            public function supports(Order $order): bool;
            public function cost(Order $order): int;
        }

        final class BostaStrategy implements ShippingStrategy
        {
            private const GREATER_CAIRO = ['Cairo', 'Giza', 'Qalyubia'];
            public function id(): string { return 'bosta'; }
            public function supports(Order $order): bool { return $order->country === 'EG'; }
            public function cost(Order $order): int
            {
                return in_array($order->governorate, self::GREATER_CAIRO, true) ? 5000 : 7500;
            }
        }

        final class ShippingCalculator
        {
            /** @var array<string, ShippingStrategy> */
            private array $strategies = [];

            /** @param iterable<ShippingStrategy> $strategies */
            public function __construct(iterable $strategies)
            {
                foreach ($strategies as $s) { $this->strategies[$s->id()] = $s; }
            }

            public function quote(Order $order, string $method): int
            {
                $s = $this->strategies[$method] ?? throw new UnknownShippingMethod($method);
                if (! $s->supports($order)) throw new UnknownShippingMethod($method);
                return $s->cost($order);
            }
        }

        // AppServiceProvider::register()
        $this->app->tag([AramexStrategy::class, BostaStrategy::class, PickupStrategy::class], 'shipping');
        $this->app->bind(ShippingCalculator::class,
            fn ($app) => new ShippingCalculator($app->tagged('shipping')));
      `, {
        notes: [
          [33, '`?? throw` (PHP 8.0+) — throw بقت expression.', '`?? throw` (PHP 8.0+) — throw became an expression.'],
          ['40-42', '`tag` + `tagged` بيجمّع كل الـ strategies؛ إضافة واحدة جديدة = إضافة class في الـ tag.', '`tag` + `tagged` collects all strategies; adding one = adding its class to the tag.'],
        ],
      }),
      p(
        'وفي NestJS نفس الفكرة بـ multi-providers أو بـ `DiscoveryService`، وفي Angular بـ `InjectionToken<ShippingStrategy[]>` مع `multi: true`. التفاصيل في [[patterns-dependency-injection]].',
        'NestJS does the same with multi-providers or `DiscoveryService`, and Angular with an `InjectionToken<ShippingStrategy[]>` plus `multi: true`. Details in [[patterns-dependency-injection]].',
      ),
    ]),
    sec('compare', t('Strategy ضد State ضد Template Method', 'Strategy vs State vs Template Method'), [
      table(
        ['', 'Strategy', 'State', 'Template Method'],
        [t('مين بيختار السلوك', 'Who picks the behavior'), t('الـ client من برة', 'The client, from outside'), t('الـ object نفسه حسب حالته الداخلية', 'The object itself, from its internal state'), t('الـ subclass وقت الـ compile', 'The subclass, at compile time')],
        [t('الـ strategies تعرف بعض؟', 'Do variants know each other?'), t('لا', 'No'), t('أيوه — كل state بيقرر الـ state اللي بعده', 'Yes — each state decides the next'), t('—', '—')],
        [t('الآلية', 'Mechanism'), 'composition', 'composition', 'inheritance'],
        [t('مثال', 'Example'), t('طريقة الشحن', 'Shipping method'), t('Order: pending → paid → shipped', 'Order: pending → paid → shipped'), t('`abstract class Report { export() { header(); body(); footer(); } }`', '`abstract class Report { export() { header(); body(); footer(); } }`')],
      ),
      ul(
        ['**استخدمه** لما عندك 3+ variants لنفس العملية، أو variants بتتغير/بتزيد كتير، أو محتاج تختار في الـ runtime (config، user choice، A/B test).', '**Use it** when you have 3+ variants of one operation, variants that change or grow often, or runtime selection (config, user choice, A/B test).'],
        ['**ماتستخدموش** لـ `if` واحدة بين حالتين ثابتين — ده [[se-principles|YAGNI]]. ابدأ بـ `if`، وحوّل لـ strategy لما الحالة التالتة تيجي.', '**Do not use it** for one `if` between two stable cases — that is [[se-principles|YAGNI]]. Start with `if`, refactor to strategies when the third case arrives.'],
      ),
      mistake(
        'إنك تنقل الـ `switch` من الـ algorithm للـ factory وتسيبه يكبر هناك برضه (`switch(method) { case "aramex": return new Aramex() }`). استخدم registry (Map أو container tags) عشان الإضافة ما تحتاجش تعديل.',
        'Moving the `switch` from the algorithm into the factory and letting it grow there instead (`switch(method) { case "aramex": return new Aramex() }`). Use a registry (Map or container tags) so additions need no edits.',
      ),
      mistake(
        'interface "سمينة" فيها methods ما تخصش كل الـ strategies، فتلاقي `throw new Error("not supported")` في نص الـ implementations. ده كسر لـ Interface Segregation — قسّم الـ interface.',
        'A "fat" interface with methods not every strategy needs, leading to `throw new Error("not supported")` across implementations. That violates Interface Segregation — split the interface.',
      ),
      best(
        'خلي الـ strategies **stateless** أو immutable قدر الإمكان، عشان تقدر تعملها singleton في الـ DI container وتستخدمها بأمان من requests متوازية.',
        'Keep strategies **stateless** or immutable where possible, so they can be singletons in the DI container and safely shared across concurrent requests.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي مبدأ من SOLID الـ Strategy بيحققه أساساً؟', 'Which SOLID principle does Strategy primarily satisfy?'),
      options: ['Single Responsibility', 'Open/Closed', 'Liskov Substitution', 'Interface Segregation'],
      answer: 1,
      explanation: t('بتضيف variant جديد بإضافة class من غير ما تعدّل الـ context.', 'You add a new variant by adding a class, without modifying the context.'),
      difficulty: 'beginner',
    },
    {
      q: t('`[3,1,2].sort((a, b) => b - a)` — الـ compare function هنا تعتبر:', 'In `[3,1,2].sort((a, b) => b - a)`, the compare function is:'),
      options: [t('Observer', 'An Observer'), t('Strategy', 'A Strategy'), t('Decorator', 'A Decorator'), t('Factory', 'A Factory')],
      answer: 1,
      explanation: t('الـ sort algorithm ثابت والـ comparison strategy بتتبعت من برة.', 'The sort algorithm is fixed; the comparison strategy is supplied from outside.'),
      difficulty: 'beginner',
    },
    {
      q: t('Order بيتنقل من `pending` لـ `paid` لـ `shipped` وكل حالة بتحدد الـ transitions المسموحة. ده أقرب لـ:', 'An order moves `pending` → `paid` → `shipped` and each state defines allowed transitions. This is closest to:'),
      options: ['Strategy', 'State', 'Builder', 'Adapter'],
      answer: 1,
      explanation: t('في State الـ object بيغير سلوكه حسب حالته، والـ states عارفة الـ transitions.', 'In State, the object changes behavior with its state, and states know the transitions.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Password policy strategies', 'Password policy strategies'),
      difficulty: 'intermediate',
      requirements: [
        t('`PasswordRule` = function بترجع `string | null` (رسالة الخطأ)', '`PasswordRule` = a function returning `string | null` (the error message)'),
        t('rules: `minLength(n)`, `hasDigit`, `notContains(field)` (زي الإيميل)', 'Rules: `minLength(n)`, `hasDigit`, `notContains(field)` (e.g. email)'),
        t('`validatePassword(password, ctx, rules)` بترجع كل الأخطاء', '`validatePassword(password, ctx, rules)` returns all errors'),
        t('policy مختلفة للـ admins (طول 14) عن الـ users (طول 10)', 'A different policy for admins (length 14) vs users (length 10)'),
      ],
      solution: {
        lang: 'typescript',
        code: `type Ctx = { email: string };
type PasswordRule = (pw: string, ctx: Ctx) => string | null;

const minLength = (n: number): PasswordRule => (pw) =>
  pw.length >= n ? null : \`must be at least \${n} characters\`;
const hasDigit: PasswordRule = (pw) => (/\\d/.test(pw) ? null : 'must contain a digit');
const notContains = (field: keyof Ctx): PasswordRule => (pw, ctx) => {
  const local = ctx[field].split('@')[0].toLowerCase();
  return local && pw.toLowerCase().includes(local) ? \`must not contain your \${field}\` : null;
};

export const policies = {
  user: [minLength(10), hasDigit, notContains('email')],
  admin: [minLength(14), hasDigit, notContains('email')],
} satisfies Record<string, PasswordRule[]>;

export function validatePassword(pw: string, ctx: Ctx, rules: PasswordRule[]): string[] {
  return rules.map((r) => r(pw, ctx)).filter((e): e is string => e !== null);
}

console.log(validatePassword('ahmed2024', { email: 'ahmed@x.com' }, policies.admin));
// [ 'must be at least 14 characters', 'must not contain your email' ]`,
      },
      explanation: t(
        'كل rule strategy صغيرة، والـ policy مجرد list منها. إضافة rule جديدة (مثلاً check ضد leaked passwords) = function جديدة من غير ما تلمس `validatePassword`.',
        'Each rule is a tiny strategy and a policy is just a list of them. Adding a rule (e.g. a leaked-password check) = a new function, without touching `validatePassword`.',
      ),
    },
  ],
  interview: [
    {
      q: t('عندك `switch` على payment method فيه 6 حالات. هتعمل refactor إزاي؟', 'You have a `switch` over payment methods with 6 cases. How would you refactor it?'),
      a: t(
        'أستخرج interface (`PaymentStrategy` بـ `id`، `supports`، `pay`)، وأنقل كل case لكلاس، وأعمل registry (Map أو DI tags/multi-providers) بدل الـ switch. أكتب tests للـ behavior الحالي الأول (characterization tests)، وأنقل case واحدة كل مرة، وفي الآخر أشيل الـ switch. الـ context بيبقى بيدور في الـ registry بالـ id بس.',
        'Extract an interface (`PaymentStrategy` with `id`, `supports`, `pay`), move each case into a class, and replace the switch with a registry (Map or DI tags/multi-providers). First write characterization tests for current behavior, migrate one case at a time, then delete the switch. The context only looks up the registry by id.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('إمتى تستخدم function بدل class للـ strategy؟', 'When would you use a function instead of a class for a strategy?'),
      a: t(
        'لما الـ strategy عملية واحدة stateless — comparator، discount rule، validation rule. الـ class أحسن لما فيه أكتر من method (`supports` + `cost`)، أو config/dependencies بتتحقن، أو محتاج تسجلها في DI container.',
        'When the strategy is a single stateless operation — a comparator, discount rule or validation rule. A class is better when there are multiple methods (`supports` + `cost`), injected config/dependencies, or DI container registration.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['patterns-factory', 'patterns-command', 'patterns-dependency-injection', 'se-principles-solid', 'laravel'],
  realWorld: [
    t('Laravel auth guards و hashing و cache/queue drivers كلها strategies بتتختار من الـ config.', 'Laravel auth guards, hashing, and cache/queue drivers are all config-selected strategies.'),
    t('Passport.js strategies (`passport-jwt`, `passport-google-oauth20`) في Node/NestJS.', 'Passport.js strategies (`passport-jwt`, `passport-google-oauth20`) in Node/NestJS.'),
    t('Angular `RouteReuseStrategy` و `PreloadingStrategy`.', 'Angular `RouteReuseStrategy` and `PreloadingStrategy`.'),
  ],
};
export default lesson;
