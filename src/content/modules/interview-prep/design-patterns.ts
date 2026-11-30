import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-design-patterns',
    title: t('أسئلة إنترفيو: الـ Design Patterns', 'Interview Questions: Design Patterns'),
    summary: t(
      'Strategy، Factory، Observer، Decorator، Adapter، Singleton، Repository، DI، و إمتى الـ pattern بيبقى over-engineering.',
      'Strategy, Factory, Observer, Decorator, Adapter, Singleton, Repository, DI, and when a pattern becomes over-engineering.',
    ),
    difficulty: 'intermediate',
    minutes: 26,
    group: t('الهندسة', 'Engineering'),
    prerequisites: ['patterns', 'se-principles'],
    objectives: [
      t('تشرح كل pattern بالمشكلة اللي بيحلها مش بالـ UML', 'Explain each pattern through the problem it solves, not its UML'),
      t('تكتب implementation صغير لأشهر الـ patterns في TypeScript', 'Write small implementations of the most common patterns in TypeScript'),
      t('تميز بين patterns متشابهة (Decorator vs Proxy vs Adapter، Strategy vs State)', 'Distinguish similar patterns (Decorator vs Proxy vs Adapter, Strategy vs State)'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          "الإنترفيور مش عايزك تحفظ الـ 23 pattern بتوع GoF. هو عايز يشوف إنك تعرف **تشم** المشكلة: \"عندي `if/else` طويل على نوع الدفع\" ← Strategy. \"عايز أضيف logging من غير ما ألمس الكلاس\" ← Decorator. راجع [[patterns]] و [[se-principles]].",
          'The interviewer does not want you to recite all 23 GoF patterns. They want to see that you can **smell** the problem: "I have a long `if/else` on payment type" -> Strategy. "I want to add logging without touching the class" -> Decorator. Review [[patterns]] and [[se-principles]].',
        ),
        table(
          [t('العَرَض في الكود', 'Code symptom'), 'Pattern'],
          [t('switch على النوع بيتكرر في أماكن كتير', 'A switch on type repeated in many places'), 'Strategy / Polymorphism'],
          [t('إنشاء objects معقد أو بيعتمد على config', 'Object creation is complex or config-driven'), 'Factory / Builder'],
          [t('حاجات كتير لازم تعرف لما حاجة تحصل', 'Many things must react when something happens'), 'Observer / Events'],
          [t('عايز تضيف سلوك من غير ما تعدل الكلاس', 'Add behavior without modifying the class'), 'Decorator'],
          [t('library خارجية interface بتاعها مش مناسب', 'A third-party interface does not fit'), 'Adapter'],
          [t('الـ business logic مخلوط بالـ SQL', 'Business logic mixed with SQL'), 'Repository'],
        ),
        tip(
          'اربط كل pattern بمثال من framework بتستخدمه: Angular DI، Express middleware (Chain of Responsibility)، RxJS (Observer)، Laravel Facades. ده بيقنع أكتر من التعريف.',
          'Tie each pattern to a framework you use: Angular DI, Express middleware (Chain of Responsibility), RxJS (Observer), Laravel Facades. That convinces more than a definition.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('عندك function فيها `switch` على `paymentMethod` (card, wallet, cash) وكل شوية بيتضاف نوع. تعمل refactor إزاي؟', 'You have a function with a `switch` on `paymentMethod` (card, wallet, cash) and new types keep being added. How do you refactor it?'),
        a: t(
          "ده **Strategy**: كل طريقة دفع class بتعمل implement لـ interface واحد `PaymentStrategy`، والـ caller بيختار الـ strategy من map (registry) ويناديها. ده بيحقق **Open/Closed**: إضافة Fawry مثلا = class جديد + سطر registration، من غير ما تلمس الكود الموجود أو الـ tests بتاعته. في TypeScript ممكن تبقى الـ strategies مجرد functions لو مفيش state. خلي بالك: لو الـ switch في مكان واحد وثابت، سيبه — الـ pattern بيستاهل لما الـ switch يتكرر أو يكبر.",
          'This is **Strategy**: each payment method is a class implementing one `PaymentStrategy` interface, and the caller picks the strategy from a map (registry) and invokes it. It satisfies **Open/Closed**: adding Fawry, for example, is a new class + one registration line, without touching existing code or its tests. In TypeScript, strategies can be plain functions if they hold no state. Note: if the switch is in one place and stable, leave it — the pattern pays off when the switch repeats or keeps growing.',
        ),
        level: 'junior',
        kind: 'coding',
        code: { lang: 'typescript', code: `interface PaymentStrategy {
  pay(amount: number): Promise<{ ref: string }>;
}

class CardPayment implements PaymentStrategy {
  async pay(amount: number) { /* call gateway */ return { ref: 'card_1' }; }
}
class WalletPayment implements PaymentStrategy {
  async pay(amount: number) { return { ref: 'wal_1' }; }
}

const strategies: Record<string, PaymentStrategy> = {
  card: new CardPayment(),
  wallet: new WalletPayment(),
};

export function checkout(method: string, amount: number) {
  const s = strategies[method];
  if (!s) throw new Error(\`Unsupported method: \${method}\`);
  return s.pay(amount);
}` },
        followUps: [t('الفرق بين Strategy و State؟', 'Difference between Strategy and State?')],
        mistakes: [t('عمل class hierarchy عميقة بدل composition', 'Building a deep class hierarchy instead of composition')],
      },
      {
        q: t('Singleton: إيه هو، وليه بيتقال عليه anti-pattern؟', 'Singleton: what is it, and why is it called an anti-pattern?'),
        a: t(
          "Singleton = instance واحدة globally accessible. المشاكل: 1) **hidden dependency** — الكلاس بينادي `Db.getInstance()` جواه فمش باين من الـ constructor إنه محتاج DB. 2) **صعب في الـ testing** — global state بيتسرب بين الـ tests ومش سهل تعمله mock. 3) مشاكل concurrency في اللغات multi-threaded. البديل: خلي الـ **DI container** هو اللي يدير الـ lifetime (singleton scope) وانت تحقن الـ dependency في الـ constructor. في Node، الـ module caching بيخلي `export const db = new Pool()` فعليًا singleton؛ مقبول للـ infrastructure بس برضه حقنه في الـ services عشان الـ tests.",
          'Singleton = one globally accessible instance. Problems: 1) **hidden dependency** — the class calls `Db.getInstance()` internally, so its constructor does not reveal it needs a DB. 2) **hard to test** — global state leaks between tests and is hard to mock. 3) concurrency issues in multi-threaded languages. The alternative: let the **DI container** manage the lifetime (singleton scope) and inject the dependency through the constructor. In Node, module caching makes `export const db = new Pool()` effectively a singleton; acceptable for infrastructure, but still inject it into services for testability.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه الفرق بين singleton pattern و singleton scope في NestJS/Angular؟', 'Difference between the singleton pattern and singleton scope in NestJS/Angular?')],
        mistakes: [t('استخدام singleton كـ global variable متخفي لتخزين request state', 'Using a singleton as a disguised global variable for request state')],
      },
      {
        q: t('اشرح Dependency Injection وعلاقته بـ Dependency Inversion.', 'Explain Dependency Injection and its relation to Dependency Inversion.'),
        a: t(
          "**Dependency Inversion (الـ D في SOLID)** مبدأ: الـ high-level modules والـ low-level يعتمدوا على **abstractions** مش على بعض. **Dependency Injection** تقنية: الكلاس مايعملش `new` للـ dependencies بتاعته، بتتديله من برا (غالبًا في الـ constructor). DI هي الطريقة العملية لتطبيق DIP. الـ **DI container** (Angular، NestJS، Laravel service container) بيعمل الـ wiring أوتوماتيك ويدير الـ lifetimes (singleton، request-scoped، transient). الفايدة الأهم: الـ testability (حقن fake) وفصل الـ configuration عن الـ logic.",
          '**Dependency Inversion (the D in SOLID)** is a principle: high-level and low-level modules both depend on **abstractions**, not on each other. **Dependency Injection** is a technique: a class does not `new` its dependencies; they are provided from outside (usually via the constructor). DI is the practical way to apply DIP. A **DI container** (Angular, NestJS, the Laravel service container) does the wiring automatically and manages lifetimes (singleton, request-scoped, transient). The biggest benefit: testability (inject a fake) and separating configuration from logic.',
        ),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'typescript', code: `// Without DI: hard-wired, untestable
class ReportService {
  private mailer = new SmtpMailer('smtp.prod');
}

// With DI: depends on an abstraction, wired from outside
interface Mailer { send(to: string, body: string): Promise<void>; }
class ReportService2 {
  constructor(private readonly mailer: Mailer) {}
}
// test:
const svc = new ReportService2({ send: async () => {} });` },
        followUps: [t('إيه هو الـ Service Locator وليه أسوأ من DI؟', 'What is a Service Locator and why is it worse than DI?')],
        mistakes: [t('الخلط بين DI (تقنية) و DIP (مبدأ)', 'Confusing DI (a technique) with DIP (a principle)')],
      },
      {
        q: t('الفرق بين Decorator و Proxy و Adapter؟ كلهم wrappers.', 'Difference between Decorator, Proxy and Adapter? They are all wrappers.'),
        a: t(
          "الفرق في **النية**: **Adapter** بيغير الـ interface (عندك `LegacySms.sendText(num, msg)` والكود متوقع `Notifier.notify(user, msg)`). **Decorator** نفس الـ interface بس بيضيف سلوك، وممكن تركبهم فوق بعض (`new Logging(new Retrying(new HttpClient()))`). **Proxy** نفس الـ interface وبيتحكم في **الوصول**: lazy loading، caching، access control، remote proxy. Express middleware و NestJS interceptors أمثلة عملية للـ decorator/chain. خلي بالك: TypeScript `@decorators` اسمها كده بس هي metadata/meta-programming مش بالظبط GoF Decorator.",
          'The difference is **intent**: **Adapter** changes the interface (you have `LegacySms.sendText(num, msg)` but code expects `Notifier.notify(user, msg)`). **Decorator** keeps the same interface but adds behavior, and stacks (`new Logging(new Retrying(new HttpClient()))`). **Proxy** keeps the same interface and controls **access**: lazy loading, caching, access control, remote proxies. Express middleware and NestJS interceptors are practical examples of decorator/chain. Note: TypeScript `@decorators` share the name but are metadata/meta-programming, not exactly the GoF Decorator.',
        ),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'typescript', code: `interface Http { get(url: string): Promise<string>; }

class CachingHttp implements Http {          // Decorator (adds caching)
  private cache = new Map<string, string>();
  constructor(private inner: Http) {}
  async get(url: string) {
    if (!this.cache.has(url)) this.cache.set(url, await this.inner.get(url));
    return this.cache.get(url)!;
  }
}` },
        followUps: [t('إزاي Decorator بيحقق Open/Closed؟', 'How does Decorator satisfy Open/Closed?')],
        mistakes: [t('استخدام inheritance لكل تركيبة (LoggingRetryingHttp، LoggingHttp...) فيحصل class explosion', 'Using inheritance for each combination (LoggingRetryingHttp, LoggingHttp...) causing class explosion')],
      },
      {
        q: t('Observer pattern: اكتب EventEmitter بسيط، وإيه مشاكله في الإنتاج؟', 'Observer pattern: write a simple EventEmitter. What are its production pitfalls?'),
        a: t(
          "الـ subject بيحتفظ بقائمة listeners ويناديهم لما event يحصل. المشاكل: 1) **memory leaks** لو ماعملتش unsubscribe (component اتشال بس الـ listener لسه ماسك reference) — عشان كده `on` بترجع function للـ unsubscribe. 2) **ترتيب التنفيذ** والـ errors: listener واحد يرمي exception يوقف الباقي لو ماعملتش try/catch. 3) **implicit flow** — صعب تتبع مين بيسمع لإيه. RxJS Observables تطوير للفكرة دي مع operators و completion و teardown.",
          'The subject keeps a listener list and calls them when an event occurs. Pitfalls: 1) **memory leaks** if you do not unsubscribe (a component is gone but the listener still holds a reference) — that is why `on` returns an unsubscribe function. 2) **execution order** and errors: one listener throwing stops the rest unless you try/catch. 3) **implicit flow** — hard to trace who listens to what. RxJS Observables evolve this idea with operators, completion and teardown.',
        ),
        level: 'junior',
        kind: 'coding',
        code: { lang: 'typescript', code: `type Handler<T> = (payload: T) => void;

class Emitter<Events extends Record<string, unknown>> {
  private map = new Map<keyof Events, Set<Handler<any>>>();

  on<K extends keyof Events>(event: K, fn: Handler<Events[K]>) {
    if (!this.map.has(event)) this.map.set(event, new Set());
    this.map.get(event)!.add(fn);
    return () => this.map.get(event)!.delete(fn); // unsubscribe
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]) {
    for (const fn of [...(this.map.get(event) ?? [])]) {
      try { fn(payload); } catch (e) { console.error(e); }
    }
  }
}

const bus = new Emitter<{ orderPaid: { id: string } }>();
const off = bus.on('orderPaid', o => console.log('paid', o.id));
bus.emit('orderPaid', { id: 'o1' }); // paid o1
off();` },
        followUps: [t('ليه بنعمل copy للـ Set قبل الـ loop؟', 'Why copy the Set before iterating?')],
        mistakes: [t('نسيان الـ unsubscribe في components', 'Forgetting to unsubscribe in components')],
      },
      {
        q: t('Factory vs Builder vs constructor عادي. إمتى كل واحد؟', 'Factory vs Builder vs a plain constructor. When to use each?'),
        a: t(
          "**Constructor عادي** للحالة الافتراضية — بسيط وواضح. **Factory (function أو method)** لما القرار **أي class** تعمله بيعتمد على input أو config (`createStorage(env)` ترجع S3 أو Local)، أو لما الإنشاء محتاج async أو validation، أو عايز تخبي الـ concrete class. **Builder** لما الـ object له parameters كتير اختيارية أو بيتبني خطوة بخطوة (query builders، test data builders) — بيمنع الـ telescoping constructor `new Req(a, null, null, true, 5)`. في TS، object literal بـ named options غالبًا بيكفي بدل Builder.",
          'A **plain constructor** for the default case — simple and clear. A **Factory (function or method)** when the decision of **which class** to create depends on input or config (`createStorage(env)` returns S3 or Local), when creation needs async work or validation, or to hide the concrete class. A **Builder** when the object has many optional parameters or is assembled step by step (query builders, test data builders) — it prevents telescoping constructors like `new Req(a, null, null, true, 5)`. In TS, an object literal with named options often suffices instead of a Builder.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('اذكر Builder استخدمته في framework (Knex، Laravel query builder، Angular FormBuilder).', 'Name a Builder you used in a framework (Knex, Laravel query builder, Angular FormBuilder).')],
        mistakes: [t('عمل Factory لكل class حتى لو مفيش أي قرار', 'Creating a Factory for every class even when there is no decision')],
      },
      {
        q: t('Repository pattern: ليه نستخدمه لو الـ ORM أصلا abstraction؟', 'Repository pattern: why use it when the ORM is already an abstraction?'),
        a: t(
          "الـ ORM abstraction على الـ **SQL**، مش على **الـ domain**. الـ Repository بيعرض عمليات بلغة الـ business (`findActiveSubscriptionsDueToday()`) بدل ما الـ queries تتبعتر في الـ controllers. الفوايد: queries في مكان واحد، الـ use cases تتختبر بـ in-memory fake، وتقدر تغير طريقة التخزين لجزء معين. العيب: لو عملت generic repository (`getAll/getById/save`) فوق Eloquent أو Prisma بتخسر قوة الـ ORM وبتضيف layer مالهاش لازمة. القرار العملي: repositories بـ methods محددة للـ domains المعقدة، واستخدام الـ ORM مباشرة في CRUD بسيط.",
          'The ORM abstracts **SQL**, not **the domain**. A Repository exposes operations in business language (`findActiveSubscriptionsDueToday()`) instead of queries scattered across controllers. Benefits: queries live in one place, use cases are testable with an in-memory fake, and storage can change for a specific part. Downside: a generic repository (`getAll/getById/save`) on top of Eloquent or Prisma loses the ORM\'s power and adds a useless layer. Practical decision: repositories with specific methods for complex domains, and the ORM directly for simple CRUD.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه هو الـ Unit of Work وإزاي الـ ORMs بتطبقه؟', 'What is Unit of Work and how do ORMs implement it?')],
        mistakes: [t('repository بيرجع query builder فالـ abstraction بتتسرب', 'A repository returning a query builder, leaking the abstraction')],
      },
      {
        q: t('أعطِ مثال لـ Chain of Responsibility في الكود اللي بتكتبه يوميًا.', 'Give an example of Chain of Responsibility in code you write daily.'),
        a: t(
          "Express/Koa middleware و Laravel middleware و Angular HTTP interceptors و NestJS guards/pipes. كل handler بياخد الـ request، يا إما يعالجه ويوقف السلسلة (مثلا auth يرجع 401)، يا إما يمرره لـ `next()`. الفايدة: كل concern (auth، logging، rate limit، parsing) منفصل وقابل لإعادة الترتيب. خلي بالك من **الترتيب**: error handler في Express لازم يبقى آخر واحد، والـ CORS قبل الـ auth عشان الـ preflight.",
          'Express/Koa middleware, Laravel middleware, Angular HTTP interceptors and NestJS guards/pipes. Each handler takes the request and either handles it and stops the chain (e.g. auth returns 401) or passes it to `next()`. Benefit: each concern (auth, logging, rate limiting, parsing) is isolated and reorderable. Watch the **order**: the Express error handler must be last, and CORS must come before auth because of preflight requests.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تكتب compose لـ middlewares بنفسك؟', 'How would you write your own middleware compose function?')],
        mistakes: [t('نسيان `next()` فالـ request يفضل معلق', 'Forgetting `next()` so the request hangs')],
      },
      {
        q: t('إمتى الـ design pattern بيبقى ضرر؟', 'When does a design pattern become harmful?'),
        a: t(
          "لما يتطبق **قبل** ما المشكلة تظهر (speculative generality). علامات: interface عليه implementation واحد ومفيش خطة لتاني، factory بترجع نفس الـ class دايمًا، 5 طبقات indirection عشان تقرا row. مبدأ **YAGNI** و **Rule of Three**: استنى لحد ما تشوف التكرار 3 مرات قبل ما تعمل abstraction. الـ abstraction الغلط أغلى من التكرار، لأن كل الكود بيتشكل حواليها. الـ patterns لغة مشتركة للتواصل، مش checklist.",
          'When applied **before** the problem appears (speculative generality). Signs: an interface with one implementation and no plan for another, a factory that always returns the same class, 5 layers of indirection to read a row. Apply **YAGNI** and the **Rule of Three**: wait until you see duplication three times before abstracting. The wrong abstraction is more expensive than duplication, because all the code shapes itself around it. Patterns are a shared vocabulary, not a checklist.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('احكي عن مرة شيلت abstraction بدل ما تضيف واحدة.', 'Tell me about a time you removed an abstraction rather than adding one.')],
        mistakes: [t('الإجابة بإن الـ patterns دايمًا كويسة', 'Answering that patterns are always good')],
      },
    ],
    related: ['patterns', 'se-principles', 'interview-prep-software-engineering', 'interview-prep-backend-architecture'],
    realWorld: [
      t('Angular و NestJS و Laravel كلهم مبنيين على DI container؛ فهمه بيخليك تفهم الـ framework نفسه.', 'Angular, NestJS and Laravel are all built on a DI container; understanding it means understanding the framework itself.'),
      t('Payment gateways وstorage drivers وnotification channels هي أشهر أماكن Strategy و Adapter في الشغل الحقيقي.', 'Payment gateways, storage drivers and notification channels are the most common homes for Strategy and Adapter in real work.'),
    ],
  },
];
export default lessons;
