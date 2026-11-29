import { t, p, h, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'patterns-intro',
  title: t('يعني إيه Design Patterns؟ وإزاي تقرا Class Diagram', 'What Are Design Patterns? Reading Class Diagrams'),
  summary: t(
    'الـ design patterns حلول متكررة لمشاكل تصميم متكررة — هتعرف أنواعها التلاتة، وإزاي تقرا UML class diagrams، وإمتى الـ pattern بيبقى عبء.',
    'Design patterns are recurring solutions to recurring design problems — learn the three families, how to read UML class diagrams, and when a pattern becomes a burden.',
  ),
  difficulty: 'beginner',
  minutes: 15,
  group: t('مقدمة', 'Introduction'),
  prerequisites: ['se-principles-solid', 'typescript', 'php-oop'],
  objectives: [
    t('تعرف يعني إيه pattern وإيه اللي مش pattern', 'Know what a pattern is and is not'),
    t('تفرّق بين الـ creational والـ structural والـ behavioral', 'Distinguish creational, structural and behavioral patterns'),
    t('تقرا class diagram: الـ visibility والعلاقات (inheritance، implementation، composition، dependency)', 'Read a class diagram: visibility and relationships (inheritance, implementation, composition, dependency)'),
    t('تعرف إن JavaScript الحديثة والـ frameworks بيطبقوا patterns كتير built-in', 'Recognize that modern JavaScript and frameworks build many patterns in'),
  ],
  sections: [
    sec('what', t('الـ pattern: اسم لحل معروف', 'A pattern: a name for a known solution'), [
      p(
        'سنة 1994 أربع مؤلفين (Gang of Four — GoF) نشروا كتاب "Design Patterns" فيه 23 pattern. الـ pattern مش كود تعمله copy-paste؛ ده **وصف لمشكلة متكررة + شكل حل + trade-offs**. القيمة الأكبر إنه بيدي الفريق **لغة مشتركة**: لما تقول "نعمل Adapter للـ payment SDK"، كل الفريق فهم التصميم في جملة.',
        'In 1994 four authors (the Gang of Four — GoF) published "Design Patterns" with 23 patterns. A pattern is not code to copy-paste; it is **a recurring problem + a solution shape + trade-offs**. Its biggest value is a **shared vocabulary**: say "let us put an Adapter in front of the payment SDK" and the whole team understands the design in one sentence.',
      ),
      table(
        [t('العائلة', 'Family'), t('بتحل مشكلة إيه', 'Problem it solves'), t('أمثلة في الكورس ده', 'Examples in this course')],
        ['Creational', t('إزاي الـ objects بتتعمل من غير ما الكود يتربط بالـ concrete class', 'How objects are created without coupling code to concrete classes'), t('[[patterns-singleton|Singleton]]، [[patterns-factory|Factory]]، [[patterns-builder|Builder]]', '[[patterns-singleton|Singleton]], [[patterns-factory|Factory]], [[patterns-builder|Builder]]')],
        ['Structural', t('إزاي تركب objects و classes في بنية أكبر', 'How to compose objects and classes into larger structures'), t('[[patterns-adapter-facade|Adapter و Facade]]، [[patterns-decorator-proxy|Decorator و Proxy]]', '[[patterns-adapter-facade|Adapter & Facade]], [[patterns-decorator-proxy|Decorator & Proxy]]')],
        ['Behavioral', t('إزاي الـ objects بتتواصل وتوزع المسؤوليات', 'How objects communicate and share responsibilities'), t('[[patterns-observer|Observer]]، [[patterns-strategy|Strategy]]، [[patterns-command|Command]]', '[[patterns-observer|Observer]], [[patterns-strategy|Strategy]], [[patterns-command|Command]]')],
        [t('معمارية (مش GoF)', 'Architectural (non-GoF)'), t('فصل الـ domain عن الـ infrastructure', 'Separating domain from infrastructure'), t('[[patterns-repository|Repository]]، [[patterns-dependency-injection|DI]]', '[[patterns-repository|Repository]], [[patterns-dependency-injection|DI]]')],
      ),
    ]),
    sec('uml', t('إزاي تقرا UML Class Diagram', 'How to read a UML class diagram'), [
      p(
        'كل pattern في الموديول ده معاه class diagram. الصندوق = class، وفيه 3 أجزاء: الاسم، الـ properties، الـ methods. العلامة قبل الاسم بتقول الـ visibility: `+` public، `-` private، `#` protected. والأسهم بتوصف العلاقات:',
        'Every pattern in this module comes with a class diagram. A box = a class with three parts: name, properties, methods. The mark before a member is visibility: `+` public, `-` private, `#` protected. Arrows describe relationships:',
      ),
      diagram(`
        classDiagram
          class Notifier {
            <<interface>>
            +send(to: string, msg: string) void
          }
          class EmailNotifier {
            -smtp: SmtpClient
            +send(to: string, msg: string) void
          }
          class BaseService {
            <<abstract>>
            #logger: Logger
            +handle()* void
          }
          class OrderService {
            -notifier: Notifier
            -items: OrderItem[]
            +place(cart: Cart) Order
          }
          class OrderItem
          class Cart
          Notifier <|.. EmailNotifier : implements
          BaseService <|-- OrderService : extends
          OrderService o-- Notifier : aggregation
          OrderService *-- OrderItem : composition
          OrderService ..> Cart : dependency
      `, t('الرموز الأساسية في UML class diagrams.', 'The core symbols of UML class diagrams.')),
      table(
        [t('السهم', 'Arrow'), t('الاسم', 'Name'), t('المعنى', 'Meaning'), t('في الكود', 'In code')],
        ['<|--', 'Inheritance', t('"هو نوع من"', '"is a kind of"'), '`class A extends B`'],
        ['<|..', 'Realization', t('بيـ implement عقد', 'implements a contract'), '`class A implements I`'],
        ['*--', 'Composition', t('الجزء بيموت مع الكل', 'the part dies with the whole'), t('`this.items = []` اتعمل جوه', '`this.items = []` created inside')],
        ['o--', 'Aggregation', t('الجزء عايش لوحده ومتشارك', 'the part lives independently and is shared'), t('بيتحقن في الـ constructor', 'injected in the constructor')],
        ['..>', 'Dependency', t('بيستخدمه مؤقتاً', 'uses it temporarily'), t('parameter في method', 'a method parameter')],
      ),
      tip(
        'في الـ interviews لما تشرح pattern، ارسم الـ diagram الأول (3–4 صناديق) وبعدين اكتب الكود. ده بيوضح إنك فاهم الـ structure مش حافظ الكود.',
        'In interviews, sketch the diagram first (three or four boxes) and then write code. It shows you understand the structure rather than memorizing code.',
      ),
    ]),
    sec('in-modern-code', t('الـ patterns في الكود الحديث', 'Patterns in modern code'), [
      p(
        'كتير من الـ 23 pattern اتكتبوا لـ C++ و Java في التسعينات، ولغات زي JavaScript فيها first-class functions و closures و modules بتخلي بعضهم سطر واحد. Strategy ممكن تبقى مجرد function بتتبعت كـ parameter. Iterator بقى `for...of` و generators. Observer بقى `EventEmitter` و RxJS.',
        'Many of the 23 patterns were written for 1990s C++ and Java. Languages like JavaScript have first-class functions, closures and modules that turn some into one-liners. Strategy may just be a function passed as a parameter. Iterator became `for...of` and generators. Observer became `EventEmitter` and RxJS.',
      ),
      code('typescript', `
        // Strategy as a plain function — no interface/class ceremony needed
        type Sorter<T> = (a: T, b: T) => number;
        const byPrice: Sorter<Product> = (a, b) => a.price - b.price;
        const byRating: Sorter<Product> = (a, b) => b.rating - a.rating;
        products.toSorted(byPrice); // ES2023

        // Iterator built into the language
        function* paginate(total: number, size: number) {
          for (let offset = 0; offset < total; offset += size) yield { offset, size };
        }
        for (const page of paginate(95, 20)) console.log(page.offset);
      `, {
        notes: [
          [3, 'الـ "strategy" هنا مجرد function — نفس الفكرة من غير classes.', 'The "strategy" is just a function — the same idea without classes.'],
          [8, 'الـ generator بيطبق Iterator pattern من غير ما تكتب `next()` بإيدك.', 'A generator implements the Iterator pattern without hand-writing `next()`.'],
        ],
        output: `0
20
40
60
80`,
      }),
      table(
        [t('الـ framework', 'Framework'), t('patterns مبنية جواه', 'Patterns built in')],
        ['Angular', t('DI (injector)، Observer (RxJS/signals)، Decorator (`@Component`)، Proxy/Interceptor', 'DI (injector), Observer (RxJS/signals), Decorator (`@Component`), Proxy/Interceptor')],
        ['React', t('Composition، Observer (state → re-render)، Strategy (render props)، Context كـ DI بسيط', 'Composition, Observer (state → re-render), Strategy (render props), Context as lightweight DI')],
        ['Laravel', t('Facade (static proxy)، Service Container (DI)، Observer (Events/Model observers)، Pipeline (Middleware)، Builder (Query Builder)', 'Facade (static proxy), Service Container (DI), Observer (Events/Model observers), Pipeline (Middleware), Builder (Query Builder)')],
        ['NestJS', t('DI، Decorator، Chain of Responsibility (Guards/Interceptors/Pipes)', 'DI, Decorator, Chain of Responsibility (Guards/Interceptors/Pipes)')],
      ),
    ]),
    sec('when', t('إمتى تستخدم pattern وإمتى لأ', 'When to use a pattern and when not'), [
      h('استخدمه لما', 'Use one when'),
      ul(
        ['المشكلة اتكررت فعلاً (مش "ممكن تتكرر").', 'The problem has actually recurred (not "might recur").'],
        ['الـ pattern بيقلل الـ coupling في نقطة تغيير حقيقية.', 'The pattern reduces coupling at a real point of change.'],
        ['الفريق عارفه، فبيوضح النية بدل ما يعقدها.', 'The team knows it, so it clarifies intent instead of obscuring it.'],
      ),
      warn(
        'أكبر غلطة: "Pattern-itis" — تطبيق patterns عشان تبان senior. `AbstractUserFactoryProviderSingleton` لحاجة ممكن تبقى `new User()` ده عكس الـ KISS.',
        'The biggest mistake: "pattern-itis" — applying patterns to look senior. An `AbstractUserFactoryProviderSingleton` for something that could be `new User()` is the opposite of KISS.',
      ),
      mistake(
        'تحفظ الكود بتاع الـ pattern من غير ما تفهم الـ problem. في الـ interview لو سألوك "إمتى ما تستخدمش Singleton؟" ومعرفتش، باين إنك حافظ.',
        'Memorizing a pattern\'s code without understanding its problem. In an interview, failing "when would you NOT use a Singleton?" shows rote learning.',
      ),
      best(
        'اسأل دايماً: "إيه اللي بيتغير هنا؟" الـ patterns في الأساس طرق لعزل الحاجة اللي بتتغير عن اللي ثابتة.',
        'Always ask: "what varies here?" Patterns are fundamentally ways to isolate what changes from what stays the same.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ Builder pattern ينتمي لأنهي عائلة؟', 'Which family does the Builder pattern belong to?'),
      options: [t('Creational', 'Creational'), t('Structural', 'Structural'), t('Behavioral', 'Behavioral'), t('Architectural', 'Architectural')],
      answer: 0,
      explanation: t('بيتعامل مع إنشاء الـ objects المعقدة.', 'It deals with constructing complex objects.'),
      difficulty: 'beginner',
    },
    {
      q: t('في الـ class diagram، السهم `*--` معناه إيه؟', 'In a class diagram, what does `*--` mean?'),
      options: [t('Inheritance', 'Inheritance'), t('Composition: الجزء بيموت مع الكل', 'Composition: the part dies with the whole'), t('Dependency مؤقتة', 'Temporary dependency'), t('Interface', 'Interface')],
      answer: 1,
      explanation: t('الـ diamond المليان = composition (ملكية قوية).', 'A filled diamond = composition (strong ownership).'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه بعض الـ GoF patterns بقت أبسط في JavaScript؟', 'Why have some GoF patterns become simpler in JavaScript?'),
      options: [t('عشان JS أسرع', 'Because JS is faster'), t('عشان فيه first-class functions و closures و modules', 'Because of first-class functions, closures and modules'), t('عشان JS مفيهاش classes', 'Because JS has no classes'), t('مش صحيح', 'That is not true')],
      answer: 1,
      explanation: t('function واحدة ممكن تقوم بدور class + interface في Strategy أو Command.', 'A single function can replace a class plus interface in Strategy or Command.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('ارسم class diagram لكود موجود', 'Draw a class diagram for existing code'),
      difficulty: 'beginner',
      requirements: [
        t('عندك `ReportService` بياخد `ReportRepository` (interface) في الـ constructor، وبيعمل `new PdfExporter()` جواه، و `generate(filter: ReportFilter)`', 'You have `ReportService` taking a `ReportRepository` (interface) in its constructor, creating `new PdfExporter()` internally, with `generate(filter: ReportFilter)`'),
        t('ارسم الـ diagram بـ Mermaid مع نوع كل علاقة', 'Draw the diagram in Mermaid with each relationship type'),
      ],
      solution: {
        lang: 'text',
        code: `classDiagram
  class ReportRepository {
    <<interface>>
    +findRows(filter: ReportFilter) Row[]
  }
  class SqlReportRepository
  class ReportService {
    -repo: ReportRepository
    -exporter: PdfExporter
    +generate(filter: ReportFilter) Buffer
  }
  class PdfExporter
  class ReportFilter
  ReportRepository <|.. SqlReportRepository
  ReportService o-- ReportRepository : injected
  ReportService *-- PdfExporter : created inside
  ReportService ..> ReportFilter : parameter`,
      },
      explanation: t(
        'الـ repository متحقن = aggregation؛ الـ exporter اتعمل `new` جوه = composition (وده كمان علامة إن الـ service صعب يتختبر)؛ الـ filter parameter = dependency.',
        'The injected repository = aggregation; the exporter `new`ed inside = composition (also a sign the service is hard to test); the filter parameter = dependency.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه رأيك في الـ design patterns؟ بتستخدمها إزاي؟', 'What is your view on design patterns? How do you use them?'),
      a: t(
        'بشوفها vocabulary وأدوات refactoring. ما ببدأش بـ pattern؛ ببدأ بأبسط حل، ولما ألاقي نقطة تغيير متكررة (مثلاً gateway دفع جديدة كل شهرين) بطبق الـ pattern المناسب (Strategy). وبراعي إن الـ framework غالباً بيوفر الـ pattern جاهز (Laravel container، Angular DI).',
        'I see them as vocabulary and refactoring tools. I do not start with a pattern; I start with the simplest solution, and when I find a recurring point of change (say a new payment gateway every two months) I apply the fitting pattern (Strategy). I also note the framework often provides it already (Laravel container, Angular DI).',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('اذكر 3 patterns مستخدمة في framework بتشتغل بيه.', 'Name three patterns used inside a framework you work with.'),
      a: t(
        'Laravel: الـ Facades (static proxy للـ container)، الـ Middleware (Chain of Responsibility/Pipeline)، و Eloquent events (Observer). Angular: DI، RxJS (Observer)، HttpInterceptors (Chain of Responsibility).',
        'Laravel: Facades (a static proxy to the container), Middleware (Chain of Responsibility/Pipeline), Eloquent events (Observer). Angular: DI, RxJS (Observer), HttpInterceptors (Chain of Responsibility).',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['se-principles-solid', 'patterns-strategy', 'patterns-singleton', 'backend-arch'],
  realWorld: [
    t('أي PR discussion بيقول "خلي ده Adapter" أو "ده بقى God object" بيستخدم لغة الـ patterns.', 'Any PR discussion saying "make this an Adapter" or "this became a God object" uses pattern vocabulary.'),
    t('توثيق Laravel و NestJS بيسمي الـ patterns صراحة (Facades، Providers).', 'Laravel and NestJS docs name patterns explicitly (Facades, Providers).'),
  ],
};
export default lesson;
