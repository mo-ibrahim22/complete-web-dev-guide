import { t, p, ul, code, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'se-principles-dry-kiss-yagni',
  title: t('DRY و KISS و YAGNI', 'DRY, KISS and YAGNI'),
  summary: t(
    'تلات مبادئ بتحميك من التكرار ومن التعقيد ومن بناء حاجات محدش طلبها — وإمتى تطبيقهم الحرفي بيبوّظ الكود.',
    'Three principles that protect you from duplication, complexity and building things nobody asked for — and when applying them literally makes code worse.',
  ),
  difficulty: 'beginner',
  minutes: 16,
  group: t('مبادئ أساسية', 'Core Principles'),
  prerequisites: ['se-principles-clean-code'],
  objectives: [
    t('تفرّق بين تكرار المعرفة (knowledge) وتكرار الكود بالصدفة', 'Distinguish duplicated knowledge from incidental code duplication'),
    t('تطبق "قاعدة التلاتة" قبل ما تعمل abstraction', 'Apply the Rule of Three before abstracting'),
    t('تعرف تكلفة الـ abstraction الغلط (wrong abstraction)', 'Recognize the cost of the wrong abstraction'),
    t('تقاوم بناء features "احتياطي" (YAGNI)', 'Resist building speculative features (YAGNI)'),
  ],
  sections: [
    sec('dry', t('DRY: كل معلومة ليها مكان واحد', 'DRY: every piece of knowledge has one home'), [
      p(
        'DRY = Don\'t Repeat Yourself. التعريف الأصلي من كتاب The Pragmatic Programmer: "كل جزء من المعرفة لازم يكون ليه تمثيل واحد، واضح، وموثوق في النظام". خلي بالك: الكلام عن **المعرفة** (business rule، قيمة config، schema) مش عن أي سطرين شبه بعض. لو قاعدة "أقل سن للتسجيل 18" مكتوبة في الـ frontend validation وفي الـ backend وفي الـ DB constraint بأرقام منفصلة، أول ما تتغير هتنسى مكان.',
        'DRY = Don\'t Repeat Yourself. The original definition from The Pragmatic Programmer: "Every piece of knowledge must have a single, unambiguous, authoritative representation within a system." Note the word **knowledge** (a business rule, a config value, a schema) — not any two similar-looking lines. If "minimum signup age is 18" is hard-coded separately in frontend validation, backend validation and a DB constraint, the first change will miss one place.',
      ),
      code('typescript', `
        // shared/schemas/user.ts — one source of truth, used by BOTH Express and React
        import { z } from 'zod';

        export const MIN_SIGNUP_AGE = 18;

        export const signupSchema = z.object({
          email: z.string().email(),
          password: z.string().min(12),
          age: z.number().int().min(MIN_SIGNUP_AGE, \`You must be at least \${MIN_SIGNUP_AGE}\`),
        });

        export type SignupInput = z.infer<typeof signupSchema>;

        // backend: const data = signupSchema.parse(req.body);
        // frontend: useForm({ resolver: zodResolver(signupSchema) })
      `, {
        notes: [
          [4, 'القاعدة الـ business موجودة في مكان واحد بس.', 'The business rule lives in exactly one place.'],
          [9, 'حتى رسالة الخطأ بتستخدم نفس الـ constant فمستحيل تختلف.', 'Even the error message uses the same constant so they cannot drift apart.'],
          [12, 'الـ type بيتولد من الـ schema — مش بتكتبه تاني يدوي.', 'The type is derived from the schema — you never write it twice.'],
          ['14-15', 'الـ backend والـ frontend بيستخدموا نفس الملف (monorepo أو shared package).', 'Backend and frontend import the same file (monorepo or shared package).'],
        ],
      }),
      p(
        'في Laravel نفس الفكرة: الـ validation rules في `FormRequest` واحد، والـ enum بتاع الـ status في `enum OrderStatus: string` واحد بيستخدمه الـ model cast والـ validation (`Rule::enum(OrderStatus::class)`) والـ Blade.',
        'In Laravel the same idea applies: validation rules live in one `FormRequest`, and the status values in a single `enum OrderStatus: string` used by the model cast, validation (`Rule::enum(OrderStatus::class)`) and Blade.',
      ),
    ]),
    sec('wrong-abstraction', t('لما الـ DRY يبوّظ الكود: الـ abstraction الغلط', 'When DRY backfires: the wrong abstraction'), [
      p(
        'تخيل function لحساب السعر بتاع الـ Customer والـ Vendor. النهاردة شبه بعض، فعملت `calculatePrice(type)`. بعد شهرين الـ vendor بقى ليه عمولة، والـ customer ليه كوبونات، فبقت الـ function مليانة `if (type === ...)`. الكود ده كان **متشابه بالصدفة** (incidental duplication): شكله واحد بس أسباب تغييره مختلفة. Sandi Metz قالتها: "التكرار أرخص بكتير من الـ abstraction الغلط".',
        'Imagine price calculation for customers and vendors. Today they look the same, so you write `calculatePrice(type)`. Two months later vendors get commissions and customers get coupons, and the function fills with `if (type === ...)`. The code was **incidentally duplicated**: same shape, different reasons to change. As Sandi Metz put it: "duplication is far cheaper than the wrong abstraction."',
      ),
      code('typescript', `
        // ❌ A "DRY" helper that grew flags for every caller
        function formatAmount(
          amount: number,
          forInvoice = false,
          forSms = false,
          hideCurrency = false,
        ): string {
          let s = amount.toFixed(forInvoice ? 2 : 0);
          if (!hideCurrency) s += forSms ? ' LE' : ' EGP';
          if (forInvoice) s = s.padStart(12, ' ');
          return s;
        }

        // ✅ Separate functions, each with ONE reason to change
        const formatInvoiceAmount = (n: number) => \`\${n.toFixed(2)} EGP\`.padStart(16, ' ');
        const formatSmsAmount = (n: number) => \`\${Math.round(n)} LE\`;
      `, {
        notes: [
          ['2-7', 'كل caller جديد ضاف flag — علامة إن الـ abstraction مش حقيقية.', 'Every new caller added a flag — a sign the abstraction is not real.'],
          ['15-16', 'functions صغيرة منفصلة: تغيير الـ SMS مش هيكسر الـ invoice.', 'Small separate functions: changing SMS formatting cannot break invoices.'],
        ],
      }),
      table(
        [t('السؤال', 'Question'), t('لو الإجابة "آه"', 'If "yes"'), t('لو الإجابة "لأ"', 'If "no"')],
        [t('لو القاعدة اتغيرت، لازم الاتنين يتغيروا مع بعض؟', 'If the rule changes, must both copies change together?'), t('ادمجهم (DRY)', 'Merge them (DRY)'), t('سيبهم منفصلين', 'Keep them separate')],
        [t('ليهم نفس الـ owner/الفريق؟', 'Same owner/team?'), t('الدمج آمن', 'Merging is safe'), t('الدمج هيعمل coupling بين فرق', 'Merging couples teams')],
        [t('شفت التكرار 3 مرات؟', 'Seen it three times?'), t('وقت الـ abstraction', 'Time to abstract'), t('استنى (Rule of Three)', 'Wait (Rule of Three)')],
      ),
      tip(
        'قاعدة التلاتة: أول مرة اكتب الكود، تاني مرة اتضايق وانسخه، تالت مرة اعمل abstraction — دلوقتي عندك 3 أمثلة حقيقية تعرف منها شكل الـ abstraction الصح.',
        'Rule of Three: the first time, write it; the second time, wince and duplicate; the third time, abstract — now you have three real examples revealing the right shape.',
      ),
      warn(
        'لو لقيت abstraction غلط: رجّع الكود (inline) في كل الـ callers، امسح الأجزاء اللي مش بيستخدموها، وبعدين شوف إيه المشترك فعلاً.',
        'If you find a wrong abstraction: inline it back into every caller, delete the branches each caller does not use, then look for what is genuinely shared.',
      ),
    ]),
    sec('kiss', t('KISS: أبسط حل يشتغل', 'KISS: the simplest thing that works'), [
      p(
        'KISS = Keep It Simple, Stupid. الحل البسيط مش الحل "الساذج" — هو الحل اللي فيه أقل أجزاء متحركة تحل المشكلة **الحالية**. التعقيد ليه تكلفة كل يوم: كل layer زيادة، كل design pattern، كل dependency بيزود اللي لازم الفريق يفهمه ويختبره ويحدّثه.',
        'KISS = Keep It Simple, Stupid. Simple does not mean naive — it means the fewest moving parts that solve the **current** problem. Complexity is paid daily: every extra layer, pattern or dependency is something the team must understand, test and upgrade.',
      ),
      code('php', `
        <?php
        // ❌ Over-engineered: a strategy + factory + interface for a single rule
        interface DiscountStrategyInterface { public function apply(float $total): float; }
        final class TenPercentStrategy implements DiscountStrategyInterface {
            public function apply(float $total): float { return $total * 0.9; }
        }
        final class DiscountStrategyFactory {
            public static function make(string $type): DiscountStrategyInterface {
                return match ($type) { 'ten' => new TenPercentStrategy() };
            }
        }
        $total = DiscountStrategyFactory::make('ten')->apply($cart->total());

        // ✅ KISS: there is exactly one discount rule today
        const RAMADAN_DISCOUNT = 0.10;
        $total = $cart->total() * (1 - RAMADAN_DISCOUNT);
      `, {
        notes: [
          ['3-12', '3 types و10 سطور عشان عملية ضرب واحدة.', 'Three types and ten lines for a single multiplication.'],
          ['15-16', 'لما يبقى فيه 3 أنواع خصم فعلاً، وقتها [[patterns-strategy]] هيبقى منطقي.', 'When there really are three discount types, [[patterns-strategy]] will make sense.'],
        ],
      }),
      ul(
        ['اختار الـ built-in قبل الـ library: `Intl.NumberFormat` بدل package للتنسيق.', 'Prefer built-ins to libraries: `Intl.NumberFormat` instead of a formatting package.'],
        ['اختار الكود الممل الواضح على الـ one-liner الذكي.', 'Prefer boring, obvious code over clever one-liners.'],
        ['ابدأ بـ modular monolith قبل الـ microservices — شوف [[backend-arch]].', 'Start with a modular monolith before microservices — see [[backend-arch]].'],
      ),
    ]),
    sec('yagni', t('YAGNI: مش هتحتاجها', 'YAGNI: You Aren\'t Gonna Need It'), [
      p(
        'YAGNI جاية من الـ Extreme Programming: ما تبنيش feature أو extension point النهاردة عشان "ممكن نحتاجه بعدين". الـ feature الافتراضية ليها 4 تكاليف: وقت بنائها، وقت صيانتها، التعقيد اللي بتضيفه لكل حاجة حواليها، واحتمال كبير إن لما الاحتياج الحقيقي ييجي يكون شكله مختلف فتضطر تعيدها.',
        'YAGNI comes from Extreme Programming: do not build a feature or extension point today because "we might need it later". A speculative feature has four costs: building it, maintaining it, the complexity it adds to everything around it, and the high chance that when the real need arrives it looks different and you redo it anyway.',
      ),
      code('typescript', `
        // ❌ Speculative generality: "we might support other databases / currencies / tenants"
        class ProductService<TDb extends DatabaseAdapter, TCurrency extends Currency = EGP> {
          constructor(
            private db: TDb,
            private currencyConverter?: CurrencyConverter<TCurrency>,
            private tenantResolver?: TenantResolver,
            private pluginRegistry: PluginRegistry = new PluginRegistry(),
          ) {}
        }

        // ✅ What the product actually needs this quarter
        class ProductService {
          constructor(private readonly products: ProductRepository) {}

          listAvailable(): Promise<Product[]> {
            return this.products.findWhere({ inStock: true });
          }
        }
      `, {
        notes: [
          ['2-9', 'generics و optional dependencies لحاجات محدش طلبها — كل test لازم يتعامل معاها.', 'Generics and optional dependencies for unrequested needs — every test must deal with them.'],
          [13, 'dependency واحدة حقيقية. لو multi-tenancy جت بعدين، الـ refactor هيبقى سهل لأن الكود بسيط.', 'One real dependency. If multi-tenancy arrives later, refactoring is easy because the code is simple.'],
        ],
      }),
      warn(
        'الـ YAGNI مش عذر للكود الوحش. الـ tests، والـ naming الكويس، والـ separation of concerns مش "features" — دي اللي بتخلي إضافة الحاجة لما تحتاجها رخيصة.',
        'YAGNI is not an excuse for sloppy code. Tests, good names and separation of concerns are not "features" — they are what make adding things cheap when the need arrives.',
      ),
      p(
        'فيه استثناءات حقيقية: قرارات صعب تغييرها بعدين (الـ public API contract، الـ database IDs، الـ i18n في نظام هيتعرض لأسواق كتير) تستاهل تفكير بدري. الفرق إن دي "one-way doors" مش features افتراضية.',
        'There are real exceptions: decisions that are hard to reverse (a public API contract, database ID strategy, i18n for a product launching in many markets) deserve early thought. The difference is these are "one-way doors", not speculative features.',
      ),
    ]),
    sec('tension', t('المبادئ التلاتة مع بعض', 'How the three interact'), [
      table(
        [t('المبدأ', 'Principle'), t('بيحميك من', 'Protects against'), t('لو زودت فيه', 'Overdone, it causes'), t('السؤال اللي تسأله', 'Question to ask')],
        ['DRY', t('تغيير قاعدة في مكان ونسيانها في مكان', 'Changing a rule in one place and missing another'), t('abstractions غلط ومليانة flags', 'Wrong abstractions full of flags'), t('هل دي نفس المعرفة؟', 'Is this the same knowledge?')],
        ['KISS', t('تعقيد مالوش لازمة', 'Needless complexity'), t('كود ساذج ما بيتعاملش مع edge cases حقيقية', 'Naive code ignoring real edge cases'), t('إيه أقل أجزاء تحل المشكلة؟', 'What is the fewest parts that solve it?')],
        ['YAGNI', t('بناء حاجات محدش طلبها', 'Building unrequested things'), t('تجاهل one-way doors', 'Ignoring one-way-door decisions'), t('فيه requirement حقيقي النهاردة؟', 'Is there a real requirement today?')],
      ),
      mistake(
        'إنك تعمل `utils.ts` أو `Helpers.php` فيه 60 function ملهمش علاقة ببعض باسم الـ DRY. ده coupling متخفي: أي حد بيعدّل function بيأثر على كل الـ importers.',
        'Creating a `utils.ts` or `Helpers.php` with 60 unrelated functions in the name of DRY. That is hidden coupling: anyone editing it affects every importer.',
      ),
      best(
        'اكتب أبسط كود يحل الـ requirement الحالي (KISS + YAGNI)، خليه نضيف ومتغطي بـ tests، ولما تشوف نفس **المعرفة** متكررة 3 مرات وحقيقي بتتغير مع بعض، اعمل abstraction (DRY).',
        'Write the simplest code for today\'s requirement (KISS + YAGNI), keep it clean and tested, and when the same **knowledge** appears three times and genuinely changes together, abstract it (DRY).',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ DRY في الأصل بيتكلم عن تكرار إيه؟', 'What does DRY originally refer to?'),
      options: [t('أي سطور كود متشابهة', 'Any similar lines of code'), t('المعرفة (knowledge) والقواعد', 'Knowledge and rules'), t('أسماء الـ variables', 'Variable names'), t('الـ comments', 'Comments')],
      answer: 1,
      explanation: t('التعريف الأصلي عن "كل جزء من المعرفة"، مش عن الكود اللي شكله شبه بعض.', 'The original definition is about "every piece of knowledge", not code that merely looks alike.'),
      difficulty: 'beginner',
    },
    {
      q: t('helper function كل caller جديد بيضيفلها boolean parameter. ده غالباً علامة على إيه؟', 'A helper gains a new boolean parameter for every new caller. What does that usually signal?'),
      options: [t('DRY ممتاز', 'Excellent DRY'), t('abstraction غلط لكود متشابه بالصدفة', 'A wrong abstraction over incidental duplication'), t('YAGNI', 'YAGNI'), t('performance issue', 'A performance issue')],
      answer: 1,
      explanation: t('الـ callers ليهم أسباب تغيير مختلفة، فالـ function بتتحول لـ switch مستخبي.', 'The callers have different reasons to change, so the function becomes a hidden switch statement.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي حالة تفكيرك فيها بدري مش مخالف للـ YAGNI؟', 'Which early decision does NOT violate YAGNI?'),
      options: [t('plugin system لـ app عنده client واحد', 'A plugin system for an app with one client'), t('تصميم الـ public API contract والـ versioning', 'Designing the public API contract and versioning'), t('دعم 5 databases', 'Supporting five databases'), t('generic repository لكل entity', 'A generic repository for every entity')],
      answer: 1,
      explanation: t('الـ public API "one-way door": تغييره بعدين بيكسر clients مش في إيدك.', 'A public API is a one-way door: changing it later breaks clients you do not control.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('فك abstraction غلط', 'Untangle a wrong abstraction'),
      difficulty: 'intermediate',
      requirements: [
        t('عندك `sendNotification(user, msg, viaSms, isUrgent, skipLog)` بيستخدمها 3 أماكن بشكل مختلف', 'You have `sendNotification(user, msg, viaSms, isUrgent, skipLog)` used differently in three places'),
        t('اعمل inline وارجع لـ functions منفصلة بأسماء واضحة', 'Inline it and rebuild separate, well-named functions'),
        t('خلي المشترك الحقيقي بس (مثلاً الـ logging) في helper', 'Keep only the genuinely shared part (e.g. logging) in a helper'),
      ],
      hints: [t('اسأل: كل caller بيستخدم أنهي branches فعلاً؟', 'Ask: which branches does each caller actually use?')],
      expected: t('3 functions واضحة وhelper صغير مشترك، من غير boolean flags.', 'Three clear functions and one small shared helper, with no boolean flags.'),
      solution: {
        lang: 'typescript',
        code: `// Before: sendNotification(user, msg, viaSms, isUrgent, skipLog) with nested ifs

function logNotification(channel: 'sms' | 'email', userId: string): void {
  logger.info({ channel, userId }, 'notification sent');
}

export async function sendOtpSms(user: User, code: string): Promise<void> {
  await sms.send(user.phone, \`Your code is \${code}\`, { priority: 'high' });
  // OTPs are deliberately NOT logged: they are secrets.
}

export async function sendOrderShippedEmail(user: User, orderId: string): Promise<void> {
  await mailer.send(user.email, 'Your order is on its way', { orderId });
  logNotification('email', user.id);
}

export async function sendPromoSms(user: User, text: string): Promise<void> {
  await sms.send(user.phone, text, { priority: 'low' });
  logNotification('sms', user.id);
}`,
      },
      explanation: t(
        'كل function دلوقتي ليها سبب تغيير واحد. الـ `skipLog` كان بيخبي قاعدة أمنية (ما نسجلش الـ OTP) — بقت واضحة في comment بدل flag.',
        'Each function now has one reason to change. `skipLog` was hiding a security rule (never log OTPs) — it is now explicit as a comment rather than a flag.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح الفرق بين DRY والـ incidental duplication بمثال.', 'Explain DRY versus incidental duplication with an example.'),
      a: t(
        'DRY عن المعرفة: لو قاعدة الـ VAT مكتوبة في مكانين، دي مخالفة. لكن validation بتاع عنوان الشحن وعنوان الفاتورة ممكن يبقوا متطابقين النهاردة وبيتغيروا لأسباب مختلفة (قوانين الضرايب vs شركة الشحن) — دمجهم بيعمل coupling. السؤال: "لو واحد اتغير، لازم التاني يتغير؟"',
        'DRY is about knowledge: a VAT rule written in two places violates it. But shipping-address and billing-address validation may be identical today while changing for different reasons (tax law vs courier rules) — merging them creates coupling. The question: "if one changes, must the other?"',
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إيه رأيك في "Rule of Three"؟', 'What do you think of the Rule of Three?')],
      mistakes: [t('إنك تعتبر أي تشابه في الشكل تكرار لازم يتشال.', 'Treating any visual similarity as duplication to remove.')],
    },
    {
      q: t('PM طلب feature، وزميلك عايز يبني "framework عام" عشان أي features شبهها بعدين. تعمل إيه؟', 'A PM requested a feature and a colleague wants to build a "generic framework" for similar future features. What do you do?'),
      a: t(
        'أطبق YAGNI: نبني الـ feature المطلوبة بكود نضيف ومختبر، ونوثّق الافتراضات. لما الـ feature التانية والتالتة ييجوا، نستخرج الـ abstraction من أمثلة حقيقية. الاستثناء لو فيه قرار صعب يتعكس (data model، API عام).',
        'Apply YAGNI: build the requested feature with clean, tested code and document assumptions. When the second and third features arrive, extract the abstraction from real examples. The exception is a hard-to-reverse decision (data model, public API).',
      ),
      level: 'mid',
      kind: 'scenario',
      followUps: [t('إزاي تقنع الزميل من غير صدام؟', 'How do you convince the colleague without conflict?')],
      mistakes: [t('رفض أي تفكير في المستقبل خالص.', 'Refusing to think about the future at all.')],
    },
  ],
  related: ['se-principles-clean-code', 'se-principles-solid', 'patterns-strategy', 'backend-arch'],
  realWorld: [
    t('مشاركة zod schemas بين Express و React في monorepo (Nx/Turborepo).', 'Sharing zod schemas between Express and React in a monorepo (Nx/Turborepo).'),
    t('الـ PHP enums في Laravel كـ single source of truth للـ statuses.', 'PHP enums in Laravel as the single source of truth for statuses.'),
    t('startups بتختار monolith بسيط وتأجل الـ microservices لحد ما الحاجة تبان.', 'Startups choose a simple monolith and defer microservices until the need is evident.'),
  ],
};
export default lesson;
