import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── classes
  {
    id: 'js-advanced-classes',
    title: t('الـ Classes والـ Inheritance والـ Encapsulation', 'Classes, Inheritance and Encapsulation'),
    summary: t(
      'الـ class syntax وإيه اللي بيحصل تحته على الـ prototypes، الـ inheritance بـ extends و super، الـ #private fields، الـ getters/setters، والـ static.',
      'Class syntax and what it does on top of prototypes, inheritance with extends and super, #private fields, getters/setters, and static members.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['js-advanced-prototypes', 'js-advanced-this'],
    objectives: [
      t('تكتب class بـ constructor و methods و fields', 'Write a class with a constructor, methods and fields'),
      t('تفهم إن الـ class syntactic sugar فوق الـ prototypes مع فروق حقيقية', 'Understand that classes are sugar over prototypes, with real differences'),
      t('تعمل inheritance بـ `extends` و `super` وتفهم ترتيب الـ initialization', 'Use `extends` and `super` and understand initialization order'),
      t('تستخدم `#private` fields و methods للـ encapsulation الحقيقي', 'Use `#private` fields and methods for true encapsulation'),
      t('تستخدم getters/setters و `static` صح', 'Use getters/setters and `static` correctly'),
      t('تعرف إمتى composition أحسن من inheritance', 'Know when composition beats inheritance'),
    ],
    sections: [
      sec('basics', t('أول Class', 'A first class'), [
        p(
          "الـ **class** هي template بتعمل منه objects من نفس الشكل. بدل ما تكتب constructor function وتحط الـ methods على `prototype` بإيدك (زي ما عملنا في [[js-advanced-prototypes]])، الـ class بتعمل ده بـ syntax أنضف.",
          "A **class** is a template for creating objects of the same shape. Instead of writing a constructor function and attaching methods to `prototype` by hand (as in [[js-advanced-prototypes]]), a class does it with cleaner syntax.",
        ),
        code('javascript', `
          class Order {
            status = 'pending';            // public instance field

            constructor(id, items) {
              this.id = id;
              this.items = items;
            }

            total() {
              return this.items.reduce((sum, i) => sum + i.price * i.qty, 0);
            }

            markPaid() {
              this.status = 'paid';
              return this;                 // enables chaining
            }
          }

          const order = new Order(17, [{ price: 30, qty: 2 }, { price: 15, qty: 1 }]);
          console.log(order.total(), order.markPaid().status);
          console.log(typeof Order, Object.getPrototypeOf(order) === Order.prototype);
          console.log(Object.keys(order));
        `, {
          notes: [
            [2, 'الـ class field بيتعمل على كل instance (own property) قبل باقي الـ constructor.', 'A class field is created on each instance (own property) before the constructor body runs.'],
            [4, 'الـ `constructor` بيتنادى أوتوماتيك مع `new`.', '`constructor` runs automatically with `new`.'],
            [9, 'الـ methods بتتحط على `Order.prototype` مرة واحدة ومشتركة بين كل الـ instances.', 'Methods live once on `Order.prototype` and are shared by all instances.'],
            [21, 'الـ class في الآخر function، والـ instance مربوط بـ `Order.prototype`.', 'A class is ultimately a function, and instances link to `Order.prototype`.'],
            [22, 'الـ methods مش own properties، فمش بتظهر في `Object.keys`.', 'Methods are not own properties, so they do not appear in `Object.keys`.'],
          ],
          output: `
            75 paid
            function true
            ['status', 'id', 'items']
          `,
        }),
        h('Sugar بس مش 100%', 'Sugar, but not 100%'),
        table(
          [t('الفرق', 'Difference'), 'class', t('Constructor function', 'Constructor function')],
          [t('النداء من غير `new`', 'Calling without `new`'), 'TypeError', t('بيشتغل وبيلوّث `this`', 'Runs and pollutes `this`')],
          ['Hoisting', t('TDZ زي `let`', 'TDZ like `let`'), t('Hoisted كاملة', 'Fully hoisted')],
          ['Strict mode', t('دايمًا', 'Always'), t('حسب الملف', 'Depends on the file')],
          [t('الـ methods enumerable؟', 'Methods enumerable?'), t('لأ', 'No'), t('أيوه لو اتعملت بـ assignment', 'Yes if assigned')],
          [t('#private', '#private'), t('مدعوم', 'Supported'), t('مش مدعوم', 'Not available')],
        ),
      ]),

      sec('inheritance', t('الـ Inheritance بـ extends و super', 'Inheritance with extends and super'), [
        code('javascript', `
          class Employee {
            constructor(name, salary) {
              this.name = name;
              this.salary = salary;
            }
            describe() {
              return \`\${this.name} earns \${this.salary}\`;
            }
          }

          class Manager extends Employee {
            constructor(name, salary, team) {
              super(name, salary);
              this.team = team;
            }
            describe() {
              return super.describe() + \` and manages \${this.team.length} people\`;
            }
          }

          const m = new Manager('Hoda', 30000, ['Ali', 'Sara']);
          console.log(m.describe());
          console.log(m instanceof Manager, m instanceof Employee);
        `, {
          notes: [
            [11, '`extends` بيربط `Manager.prototype` بـ `Employee.prototype`، وكمان `Manager` نفسه بـ `Employee` (عشان الـ static).', '`extends` links `Manager.prototype` to `Employee.prototype`, and `Manager` itself to `Employee` (for statics).'],
            [13, 'في الـ derived class لازم `super(...)` **قبل** أي استخدام لـ `this`؛ الـ parent هو اللي بيعمل الـ object.', 'In a derived class you must call `super(...)` **before** using `this`; the parent creates the object.'],
            [17, '`super.describe()` بينادي نسخة الـ parent من الـ method (override + extend).', '`super.describe()` calls the parent\'s version (override and extend).'],
          ],
          output: `
            Hoda earns 30000 and manages 2 people
            true true
          `,
        }),
        diagram(`
          flowchart LR
            m["m (instance)"] -->|"[[Prototype]]"| MP["Manager.prototype: describe"]
            MP -->|"[[Prototype]]"| EP["Employee.prototype: describe"]
            EP -->|"[[Prototype]]"| OP["Object.prototype"]
            OP --> N["null"]
        `, t('الـ prototype chain بتاعة `m`: الـ lookup بيلاقي `describe` في `Manager.prototype` الأول.', 'The prototype chain of `m`: the lookup finds `describe` on `Manager.prototype` first.')),
        h('ترتيب الـ initialization', 'Initialization order'),
        ol(
          ["`new Manager(...)` بيبدأ الـ constructor بتاع `Manager`. `this` لسه مش موجود.", "`new Manager(...)` enters `Manager`'s constructor. `this` does not exist yet."],
          ["`super(...)` بينادي constructor الـ `Employee` اللي بيعمل الـ object، والـ fields بتاعة `Employee` بتتعمل.", "`super(...)` calls `Employee`'s constructor, which creates the object, and `Employee`'s fields are initialised."],
          ["بعد ما `super` يرجع، الـ fields بتاعة `Manager` بتتعمل.", "After `super` returns, `Manager`'s fields are initialised."],
          ["باقي body الـ constructor بتاع `Manager` بيكمل.", "The rest of `Manager`'s constructor body runs."],
        ),
        warn(
          "لو الـ parent constructor نادى method اتعملها override في الـ child، الـ override هيشتغل **قبل** ما الـ child fields تتعمل، فهيلاقيها `undefined`. ماتناديش methods ممكن تتعملها override من جوه الـ constructor.",
          "If a parent constructor calls a method overridden by the child, the override runs **before** the child's fields exist and sees `undefined`. Avoid calling overridable methods from constructors.",
        ),
      ]),

      sec('private', t('الـ Encapsulation بـ #private', 'Encapsulation with #private'), [
        version("الـ `#private` fields و methods من ES2022: Chrome 74+/84+، Firefox 90+، Safari 15+، Node 12+/14.6+.", "`#private` fields and methods are ES2022: Chrome 74+/84+, Firefox 90+, Safari 15+, Node 12+/14.6+."),
        p(
          "قبل كده الناس كانت بتكتب `_balance` كـ convention يعني \"ماتلمسش\"، بس أي حد يقدر يغيره. الـ `#` بيعمل **private حقيقي** بيفرضه الـ engine: أي محاولة وصول من بره الـ class **SyntaxError** وقت الـ parsing. ومش بيظهر في `Object.keys` ولا `JSON.stringify` ولا حتى بالـ Proxy.",
          "People used to write `_balance` as a \"do not touch\" convention, yet anyone could change it. `#` creates **true privacy** enforced by the engine: any access from outside the class is a **SyntaxError** at parse time. It does not show up in `Object.keys`, `JSON.stringify`, or even through a Proxy.",
        ),
        code('javascript', `
          class BankAccount {
            #balance = 0;
            #transactions = [];
            static #count = 0;

            constructor(owner) {
              this.owner = owner;
              BankAccount.#count++;
            }

            deposit(amount) {
              this.#validate(amount);
              this.#balance += amount;
              this.#transactions.push(+amount);
            }

            #validate(amount) {
              if (!(amount > 0)) throw new RangeError('Amount must be positive');
            }

            get balance() { return this.#balance; }
            static get count() { return BankAccount.#count; }
            static isAccount(obj) { return #balance in obj; }
          }

          const acc = new BankAccount('Mona');
          acc.deposit(500);
          console.log(acc.balance, BankAccount.count, BankAccount.isAccount(acc), BankAccount.isAccount({}));
          console.log(JSON.stringify(acc));
          // acc.#balance; // SyntaxError: Private field '#balance' must be declared in an enclosing class
        `, {
          notes: [
            [2, 'الـ `#balance` per-instance ومستحيل يتوصله من بره.', '`#balance` is per-instance and unreachable from outside.'],
            [4, 'Static private: مشترك على مستوى الـ class.', 'Static private: shared at class level.'],
            [17, 'Private method: helper داخلي مش جزء من الـ API.', 'Private method: an internal helper outside the public API.'],
            [21, 'Getter بس من غير setter: الـ balance read-only من بره.', 'A getter with no setter: balance is read-only from outside.'],
            [23, '`#x in obj` (ES2022) بيشيك لو الـ object فعلًا instance حقيقي من الـ class.', '`#x in obj` (ES2022) checks whether the object is a genuine instance of the class.'],
          ],
          output: `
            500 1 true false
            {"owner":"Mona"}
          `,
        }),
        table(
          [t('الطريقة', 'Approach'), t('Private فعلًا؟', 'Truly private?'), t('الـ methods مشتركة؟', 'Shared methods?'), t('ملاحظات', 'Notes')],
          ['`_name` convention', t('لأ', 'No'), t('أيوه', 'Yes'), t('اتفاق بس', 'Just an agreement')],
          ['Closure (factory)', t('أيوه', 'Yes'), t('لأ: نسخة لكل object', 'No: a copy per object'), t('شوف [[js-advanced-closures]]', 'See [[js-advanced-closures]]')],
          ['`#private`', t('أيوه (engine)', 'Yes (engine-enforced)'), t('أيوه', 'Yes'), t('Proxy مش بيعدي عليه', 'Not reachable through a Proxy')],
          ['TypeScript `private`', t('وقت الـ compile بس', 'Compile time only'), t('أيوه', 'Yes'), t('بيختفي في الـ JS الناتج', 'Erased in emitted JS')],
        ),
      ]),

      sec('accessors-static', t('الـ Getters/Setters والـ static', 'Getters/setters and static'), [
        p(
          "الـ **getter** بيخليك تقرا قيمة محسوبة كأنها property (`temp.fahrenheit` من غير أقواس)، والـ **setter** بيخليك تعمل validation أو تحويل لما حد يكتب قيمة. الـ **static** members بتبقى على الـ class نفسها مش على الـ instances: factory methods، constants، أو cache مشترك.",
          "A **getter** lets you read a computed value as if it were a property (`temp.fahrenheit` without parentheses), and a **setter** lets you validate or transform values on write. **Static** members live on the class itself, not on instances: factory methods, constants, or a shared cache.",
        ),
        code('javascript', `
          class Temperature {
            #celsius;
            static ABSOLUTE_ZERO = -273.15;

            constructor(celsius) { this.celsius = celsius; }

            get celsius() { return this.#celsius; }
            set celsius(value) {
              if (value < Temperature.ABSOLUTE_ZERO) throw new RangeError('Below absolute zero');
              this.#celsius = value;
            }

            get fahrenheit() { return this.#celsius * 9 / 5 + 32; }

            static fromFahrenheit(f) {
              return new Temperature((f - 32) * 5 / 9);
            }
          }

          const t1 = new Temperature(25);
          t1.celsius = 30;
          console.log(t1.fahrenheit, Temperature.fromFahrenheit(212).celsius);
          try { t1.celsius = -300; } catch (e) { console.log(e.message); }
        `, {
          notes: [
            [5, 'الـ constructor بيستخدم الـ setter فالـ validation بيشتغل من أول لحظة.', 'The constructor uses the setter, so validation applies from the start.'],
            [13, 'Computed property: بتتحسب كل مرة تتقري، مفيش state مكرر.', 'A computed property: evaluated on each read, no duplicated state.'],
            [15, 'Static factory: اسم واضح بدل overloads للـ constructor.', 'Static factory: a clear name instead of constructor overloads.'],
          ],
          output: `
            86 100
            Below absolute zero
          `,
        }),
        mistake(
          "Setter بيعمل `this.celsius = value` جواه بدل `this.#celsius`: ده بينادي الـ setter نفسه تاني وتاني لحد `RangeError: Maximum call stack size exceeded`.",
          "A setter that assigns `this.celsius = value` instead of `this.#celsius` calls itself recursively until `RangeError: Maximum call stack size exceeded`.",
        ),
      ]),

      sec('this-binding', t('الـ Methods والـ this اللي بيضيع', 'Methods and the lost this'), [
        p(
          "الـ class methods عادية: `this` بيتحدد وقت النداء. لو بعت `obj.method` كـ callback، الـ `this` بيضيع (والـ class دايمًا strict فبيبقى `undefined`). الحلول: `bind` في الـ constructor، أو **arrow function كـ class field**. التفاصيل في [[js-advanced-this]].",
          "Class methods are ordinary: `this` is decided at call time. Passing `obj.method` as a callback loses `this` (and classes are always strict, so it becomes `undefined`). Fixes: `bind` in the constructor, or an **arrow function as a class field**. Details in [[js-advanced-this]].",
        ),
        code('javascript', `
          class Timer {
            seconds = 0;
            tick() { this.seconds++; }
            safeTick = () => { this.seconds++; };
          }

          const timer = new Timer();
          const { tick, safeTick } = timer;
          safeTick();
          try { tick(); } catch (e) { console.log(e.constructor.name); }
          console.log(timer.seconds);
        `, {
          notes: [
            [4, 'Arrow field: function منفصلة لكل instance وماسكة `this` بتاعها (أوفر في الأمان، أغلى في الـ memory).', 'Arrow field: a separate function per instance bound lexically to `this` (safer, but costs memory).'],
            [10, '`this` = `undefined` فـ `this.seconds` بيرمي TypeError.', '`this` is `undefined`, so `this.seconds` throws a TypeError.'],
          ],
          output: `
            TypeError
            1
          `,
        }),
      ]),

      sec('composition', t('Composition ولا Inheritance؟', 'Composition or inheritance?'), [
        p(
          "الـ inheritance بتعبّر عن علاقة **is-a** (`Manager` is an `Employee`). لما الـ hierarchy بتعمق (4 و 5 مستويات)، أي تغيير في الـ parent بيكسر الـ children (**fragile base class**). الـ **composition** (**has-a**) بتبني الـ object من قطع صغيرة مستقلة، وده غالبًا أمرن. القاعدة المشهورة: *favor composition over inheritance*.",
          "Inheritance expresses an **is-a** relationship (`Manager` is an `Employee`). As hierarchies deepen (4–5 levels), any change to the parent breaks children (the **fragile base class** problem). **Composition** (**has-a**) builds objects from small independent parts, which is usually more flexible. The well-known rule: *favor composition over inheritance*.",
        ),
        code('javascript', `
          class Logger { log(msg) { console.log('[log]', msg); } }
          class HttpClient { get(url) { return Promise.resolve({ url, data: [] }); } }

          class OrderService {
            constructor(http, logger) {
              this.http = http;
              this.logger = logger;
            }
            async list() {
              this.logger.log('fetching orders');
              return (await this.http.get('/api/orders')).data;
            }
          }

          const service = new OrderService(new HttpClient(), new Logger());
          service.list().then((orders) => console.log(orders.length));
        `, {
          notes: [[5, 'الـ dependencies بتتبعت (dependency injection) بدل `extends HttpClient`، فسهل تبدلها بـ mocks في الـ tests.', 'Dependencies are injected instead of `extends HttpClient`, so they are easy to replace with mocks in tests.']],
          output: `
            [log] fetching orders
            0
          `,
        }),
        tip(
          "ده بالظبط الـ pattern اللي Angular و NestJS مبنيين عليه (DI). شوف [[patterns]] و [[se-principles]].",
          "This is exactly the pattern Angular and NestJS are built on (DI). See [[patterns]] and [[se-principles]].",
        ),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          title: t('Classes: inheritance و private', 'Classes: inheritance and private'),
          js: `
            class Shape {
              #id = Math.random().toString(36).slice(2, 6);
              get id() { return this.#id; }
              area() { return 0; }
              toString() { return \`\${this.constructor.name}#\${this.id} area=\${this.area().toFixed(2)}\`; }
            }
            class Circle extends Shape {
              constructor(r) { super(); this.r = r; }
              area() { return Math.PI * this.r ** 2; }
            }
            class Rect extends Shape {
              constructor(w, h) { super(); this.w = w; this.h = h; }
              area() { return this.w * this.h; }
            }
            [new Circle(1), new Rect(2, 3)].forEach((s) => console.log(String(s)));
          `,
        }),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake("تنسى `super()` في derived constructor، أو تستخدم `this` قبله: ReferenceError.", "Forgetting `super()` in a derived constructor, or using `this` before it: ReferenceError."),
        mistake("تعمل hierarchy عميقة عشان تعيد استخدام method واحدة بدل ما تعمل helper أو composition.", "Building a deep hierarchy just to reuse one method instead of a helper or composition."),
        best("استخدم `#private` للـ state الداخلي، وexpose API صغيرة بـ methods و getters.", "Use `#private` for internal state and expose a small API of methods and getters."),
        best("خلي الـ constructor بسيط: assignments و validation بس، مفيش async ولا side effects تقيلة. لو محتاج async init استخدم static factory: `static async create()`.", "Keep constructors simple: assignments and validation only, no async or heavy side effects. For async init, use a static factory: `static async create()`."),
      ]),
    ],
    quiz: [
      {
        q: t('`class A {}; A();` بيعمل إيه؟', 'What does `class A {}; A();` do?'),
        options: [t('بيرجع undefined', 'Returns undefined'), t('TypeError', 'TypeError'), t('بيعمل instance', 'Creates an instance'), t('ReferenceError', 'ReferenceError')],
        answer: 1,
        explanation: t('الـ class constructors مينفعش تتنادي من غير `new`.', 'Class constructors cannot be invoked without `new`.'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ methods اللي بتتعرف في الـ class body بتتحط فين؟', 'Where do methods defined in a class body live?'),
        options: [t('على كل instance', 'On each instance'), t('على `Class.prototype`', 'On `Class.prototype`'), t('على الـ class نفسها', 'On the class itself'), t('في الـ closure', 'In a closure')],
        answer: 1,
        explanation: t('الـ methods العادية على الـ prototype ومشتركة. الـ static على الـ class، والـ arrow fields على كل instance.', 'Regular methods are on the prototype and shared. Statics are on the class; arrow fields are per instance.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه ميزة `#count` عن `_count`؟', 'What does `#count` give you over `_count`?'),
        options: [t('أسرع', 'It is faster'), t('Private بيفرضه الـ engine ومش بيظهر من بره خالص', 'Engine-enforced privacy, invisible from outside'), t('بيتعمله serialize في JSON', 'It is serialized to JSON'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('الوصول لـ `#count` من بره SyntaxError، و `_count` مجرد اسم.', 'Accessing `#count` from outside is a SyntaxError; `_count` is just a name.'),
        difficulty: 'beginner',
      },
      {
        q: t('في derived class، الـ child fields بتتعمل إمتى؟', 'In a derived class, when are the child\'s fields initialised?'),
        options: [t('قبل `super()`', 'Before `super()`'), t('بعد ما `super()` يرجع', 'Right after `super()` returns'), t('في آخر الـ constructor', 'At the end of the constructor'), t('Lazy أول ما تتقري', 'Lazily on first read')],
        answer: 1,
        explanation: t('الـ parent بيعمل الـ object، وبعد ما `super` يرجع الـ child fields بتتضاف وبعدين باقي الـ constructor.', 'The parent creates the object; after `super` returns the child fields are added, then the rest of the constructor runs.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Inventory بـ encapsulation', 'An encapsulated inventory'),
        difficulty: 'intermediate',
        requirements: [
          t('`class Inventory` فيها `#items` (Map من الاسم للكمية).', '`class Inventory` holds `#items` (a Map from name to quantity).'),
          t('`add(name, qty)` و `remove(name, qty)` (ترمي error لو الكمية مش كفاية).', '`add(name, qty)` and `remove(name, qty)` (throws if stock is insufficient).'),
          t('getter `totalUnits` و static `fromObject(obj)`.', 'A `totalUnits` getter and a static `fromObject(obj)`.'),
          t('`class PerishableInventory extends Inventory` بتسجل تاريخ الإضافة وتعمل override لـ `add` مع `super.add`.', '`class PerishableInventory extends Inventory` records the add date and overrides `add` using `super.add`.'),
        ],
        hints: [t('`[...this.#items.values()].reduce(...)` للـ total.', 'Use `[...this.#items.values()].reduce(...)` for the total.')],
        expected: t('`Inventory.fromObject({ rice: 5, oil: 2 }).totalUnits` → 7.', '`Inventory.fromObject({ rice: 5, oil: 2 }).totalUnits` → 7.'),
        solution: {
          lang: 'javascript',
          code: `
class Inventory {
  #items = new Map();

  add(name, qty) {
    if (!(qty > 0)) throw new RangeError('qty must be positive');
    this.#items.set(name, (this.#items.get(name) ?? 0) + qty);
    return this;
  }

  remove(name, qty) {
    const current = this.#items.get(name) ?? 0;
    if (qty > current) throw new Error(\`Only \${current} \${name} left\`);
    this.#items.set(name, current - qty);
    return this;
  }

  get totalUnits() {
    return [...this.#items.values()].reduce((a, b) => a + b, 0);
  }

  static fromObject(obj) {
    const inv = new this();
    for (const [name, qty] of Object.entries(obj)) inv.add(name, qty);
    return inv;
  }
}

class PerishableInventory extends Inventory {
  addedAt = new Map();
  add(name, qty) {
    super.add(name, qty);
    this.addedAt.set(name, new Date());
    return this;
  }
}

console.log(Inventory.fromObject({ rice: 5, oil: 2 }).totalUnits); // 7
const fresh = PerishableInventory.fromObject({ milk: 3 });
console.log(fresh.totalUnits, fresh.addedAt.has('milk'));         // 3 true
`,
        },
        explanation: t(
          '`new this()` جوه الـ static method بيخلي `PerishableInventory.fromObject` يرجع instance من الـ subclass. الـ child بيستخدم `super.add` عشان يعيد استخدام الـ validation بدل ما يكررها، ومايقدرش يلمس `#items` مباشرة لأنها private للـ parent.',
          '`new this()` inside the static method makes `PerishableInventory.fromObject` return a subclass instance. The child reuses validation via `super.add` instead of duplicating it, and cannot touch `#items` directly because it is private to the parent.',
        ),
      },
    ],
    interview: [
      {
        q: t('هل الـ classes في JavaScript مجرد syntactic sugar؟', 'Are JavaScript classes just syntactic sugar?'),
        a: t(
          'في الأساس أيوه: الـ class بتعمل constructor function و methods على الـ prototype، والوراثة prototype chain عادية. بس فيه فروق حقيقية: لازم `new`، TDZ، strict mode دايمًا، methods non-enumerable، `super` و home objects، `#private` (مستحيل تتعمل بالـ functions)، والـ derived constructors بتسيب الـ parent يعمل الـ object، وده اللي بيخلي `extends Array` و `extends Error` يشتغلوا صح.',
          'Mostly yes: a class creates a constructor function with methods on its prototype, and inheritance is an ordinary prototype chain. But there are real differences: `new` is required, TDZ, always-strict, non-enumerable methods, `super` with home objects, `#private` (impossible with plain functions), and derived constructors let the parent allocate the object, which is what makes `extends Array` and `extends Error` work correctly.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('ليه `extends Error` كان بيبوظ مع Babel القديم؟', 'Why did `extends Error` break with old Babel?')],
      },
      {
        q: t('إمتى تختار composition بدل inheritance؟', 'When do you choose composition over inheritance?'),
        a: t(
          'لما العلاقة has-a مش is-a، لما محتاج تخلط behaviors من أكتر من مصدر (مفيش multiple inheritance)، لما الـ hierarchy هتعمق، أو لما محتاج تبدل الأجزاء وقت التشغيل أو في الـ tests. الـ inheritance مناسبة لـ hierarchy ضحلة ومستقرة زي `ValidationError extends Error`.',
          'When the relationship is has-a rather than is-a, when you need to mix behaviours from multiple sources (no multiple inheritance), when the hierarchy would grow deep, or when parts must be swapped at runtime or in tests. Inheritance fits shallow, stable hierarchies such as `ValidationError extends Error`.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['js-advanced-prototypes', 'js-advanced-this', 'js-advanced-closures', 'js-basics-error-handling', 'typescript', 'patterns'],
    realWorld: [
      t('Angular و NestJS بيعتمدوا على classes للـ components والـ services والـ DI.', 'Angular and NestJS rely on classes for components, services and DI.'),
      t('Custom Elements في الـ browser: `class MyButton extends HTMLElement`.', 'Browser Custom Elements: `class MyButton extends HTMLElement`.'),
      t('Custom error hierarchies في أي backend.', 'Custom error hierarchies in any backend.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── memory
  {
    id: 'js-advanced-memory',
    title: t('الـ Memory Management والـ Garbage Collection', 'Memory Management and Garbage Collection'),
    summary: t(
      'الـ stack والـ heap، إزاي الـ GC بيعرف إيه اللي يمسحه (reachability و mark-and-sweep و generations)، أشهر memory leaks، وإزاي تكتشفها بـ DevTools.',
      'Stack and heap, how the GC decides what to free (reachability, mark-and-sweep, generations), the most common memory leaks, and finding them with DevTools.',
    ),
    difficulty: 'advanced',
    minutes: 20,
    prerequisites: ['js-advanced-closures', 'js-basics-variables-types'],
    objectives: [
      t('تفهم دورة حياة الذاكرة: allocate، use، release', 'Understand the memory lifecycle: allocate, use, release'),
      t('تفرق بين الـ stack والـ heap وإيه اللي بيتحط فين', 'Distinguish stack and heap and what goes where'),
      t('تشرح الـ reachability والـ mark-and-sweep والـ generational GC', 'Explain reachability, mark-and-sweep and generational GC'),
      t('تتعرف على أشهر 5 memory leaks وتمنعها', 'Recognise and prevent the five most common memory leaks'),
      t('تستخدم `WeakMap`/`WeakRef` صح', 'Use `WeakMap`/`WeakRef` correctly'),
      t('تكتشف leak بـ Chrome DevTools Memory panel', 'Find a leak with the Chrome DevTools Memory panel'),
    ],
    sections: [
      sec('lifecycle', t('دورة حياة الذاكرة', 'The memory lifecycle'), [
        p(
          "أي برنامج بيمر بـ 3 مراحل مع الذاكرة: **allocate** (احجز مكان)، **use** (اقرا واكتب)، **release** (رجّع المكان). في C إنت اللي بتعمل `malloc` و `free` بإيدك. في JavaScript الـ allocation أوتوماتيك لما تعمل أي object أو string، والـ release بيعمله **Garbage Collector**. ده مريح، بس مش معناه إن مفيش memory leaks: الـ GC بيمسح بس اللي **مش reachable**، ولو إنت لسه ماسك reference لحاجة مش محتاجها، هتفضل موجودة.",
          "Every program goes through three memory phases: **allocate** (reserve space), **use** (read and write), **release** (give it back). In C you call `malloc` and `free` yourself. In JavaScript allocation is automatic whenever you create an object or string, and release is done by the **garbage collector**. That is convenient, but leaks still exist: the GC frees only what is **unreachable**, and if you still hold a reference to something you no longer need, it stays.",
        ),
        table(
          ['', 'Stack', 'Heap'],
          [t('بيتخزن فيه', 'Stores'), t('Execution contexts والـ primitives المحلية والـ references', 'Execution contexts, local primitives and references'), t('Objects و arrays و functions و closures و strings كبيرة', 'Objects, arrays, functions, closures and large strings')],
          [t('الحجم', 'Size'), t('صغير وثابت (overflow لو عدّيته)', 'Small and fixed (overflows if exceeded)'), t('كبير وديناميكي', 'Large and dynamic')],
          [t('التحرير', 'Freeing'), t('أوتوماتيك لما الـ function ترجع', 'Automatic when the function returns'), t('بالـ GC لما يبقى unreachable', 'By the GC once unreachable')],
          [t('السرعة', 'Speed'), t('سريع جدًا', 'Very fast'), t('أبطأ، ومحتاج GC', 'Slower, needs GC')],
        ),
        info(
          "التقسيمة دي تبسيط مفيد. الـ engines زي V8 عندها تفاصيل أكتر (مثلًا الـ small integers بتتخزن مباشرة كـ Smi، والـ closure environments ممكن تتحط في الـ heap)، بس الـ mental model صح للفهم.",
          "This split is a useful simplification. Engines like V8 have more nuance (small integers are stored directly as Smis; closure environments may be heap-allocated), but the mental model is sound.",
        ),
      ]),

      sec('reachability', t('الـ Reachability: الـ GC بيقرر إزاي؟', 'Reachability: how the GC decides'), [
        p(
          "الفكرة الأساسية: فيه **roots** (الـ global object، الـ call stack الحالي بكل الـ local variables، الـ handles اللي الـ browser ماسكها زي الـ event listeners على DOM موجود). أي حاجة تقدر توصلها من root عن طريق سلسلة references تعتبر **reachable** وبتفضل. غير كده **garbage**.",
          "The core idea: there are **roots** (the global object, the current call stack with its locals, handles held by the browser such as listeners on live DOM). Anything reachable from a root through a chain of references is kept. Everything else is **garbage**.",
        ),
        code('javascript', `
          let user = { name: 'Ali', address: { city: 'Cairo' } };
          let addr = user.address;

          user = null;          // the user object is now unreachable -> collectable
          console.log(addr.city);

          addr = null;          // now the address object is unreachable too
        `, {
          notes: [
            [4, 'مفيش أي reference لـ `{ name: \'Ali\' }` فبقى garbage، لكن الـ address لسه reachable عن طريق `addr`.', 'Nothing references `{ name: \'Ali\' }` any more, so it is garbage, but the address is still reachable via `addr`.'],
            [7, 'دلوقتي الـ address كمان مالوش references.', 'Now the address has no references either.'],
          ],
          output: 'Cairo',
        }),
        h('Mark-and-Sweep', 'Mark-and-sweep'),
        ol(
          ["**Mark**: الـ GC بيبدأ من الـ roots ويمشي على كل reference ويعلّم كل object وصله.", "**Mark**: starting from the roots, the GC follows every reference and marks each object it reaches."],
          ["**Sweep**: أي object ماتعلّمش بيتمسح ومكانه بيرجع.", "**Sweep**: every unmarked object is freed."],
          ["**Compact** (اختياري): بيجمّع الـ objects الباقية جنب بعض عشان يقلل الـ fragmentation.", "**Compact** (optional): surviving objects are moved together to reduce fragmentation."],
        ),
        diagram(`
          flowchart LR
            R["Roots: global + stack"] --> A["cart"]
            A --> B["items array"]
            B --> C["item 1"]
            B --> D["item 2"]
            X["old session object"] --> Y["old token"]
            Y --> X
            style X stroke-dasharray: 5 5
            style Y stroke-dasharray: 5 5
        `, t('`X` و `Y` بيشاوروا على بعض (cycle) بس مفيش طريق ليهم من الـ roots، فبيتمسحوا. الـ mark-and-sweep بيحل مشكلة الـ cycles اللي كانت بتغلب الـ reference counting القديم.', '`X` and `Y` reference each other (a cycle) but are unreachable from the roots, so they are collected. Mark-and-sweep handles cycles that defeated old reference counting.')),
        h('الـ Generational GC في V8', 'Generational GC in V8'),
        p(
          "معظم الـ objects بتموت صغيرة (\"generational hypothesis\"): object مؤقت جوه loop، result بتاع `map`. عشان كده V8 بيقسم الـ heap لـ **young generation** (صغيرة، بتتنضف كتير بسرعة بالـ Scavenger) و **old generation** (الـ objects اللي عاشت أكتر من GC cycle، بتتنضف أقل بالـ Mark-Compact). أغلب الشغل بيحصل incremental و concurrent عشان مايوقفش الـ main thread كتير.",
          "Most objects die young (the \"generational hypothesis\"): a temporary object inside a loop, a `map` result. So V8 splits the heap into a **young generation** (small, collected often and quickly by the Scavenger) and an **old generation** (objects that survived a cycle, collected less often by Mark-Compact). Most work is incremental and concurrent to minimise main-thread pauses.",
        ),
        tip(
          "الـ GC pauses بتبان كـ jank في الـ animations. لو بتعمل objects كتير جدًا في كل frame (مثلًا في game loop)، فكّر في reuse بدل allocation.",
          "GC pauses show up as animation jank. If you allocate huge numbers of objects every frame (e.g. in a game loop), consider reusing them instead.",
        ),
      ]),

      sec('leaks', t('أشهر الـ Memory Leaks', 'The most common memory leaks'), [
        p(
          "الـ leak في JavaScript معناه حاجة **reachable** بالغلط: إنت مش محتاجها بس لسه فيه reference ليها. في الـ SPA اللي بتفضل مفتوحة ساعات، الـ leaks الصغيرة بتتراكم لحد ما الـ tab تتقل أو تقع.",
          "A JavaScript leak means something is **reachable by mistake**: you no longer need it but a reference remains. In SPAs that stay open for hours, small leaks accumulate until the tab slows down or crashes.",
        ),
        h('1. Timers و listeners ماتشالتش', '1. Timers and listeners never removed'),
        code('javascript', `
          function startPolling(widget) {
            const id = setInterval(() => widget.refresh(), 5000);
            window.addEventListener('resize', widget.onResize);
            return () => {
              clearInterval(id);
              window.removeEventListener('resize', widget.onResize);
            };
          }
        `, {
          notes: [[2, 'الـ interval callback ماسك `widget` للأبد لحد `clearInterval`، حتى لو الـ widget اتشال من الصفحة.', 'The interval callback holds `widget` forever until `clearInterval`, even after the widget leaves the page.']],
        }),
        h('2. Detached DOM nodes', '2. Detached DOM nodes'),
        code('javascript', `
          const cache = [];
          function showModal() {
            const modal = document.createElement('div');
            document.body.append(modal);
            cache.push(modal);        // leak: still referenced after removal
            modal.remove();
          }
        `, {
          notes: [[5, 'الـ node اتشال من الـ DOM بس الـ array لسه ماسكاه هو وكل الـ subtree بتاعه.', 'The node left the DOM but the array still holds it and its whole subtree.']],
        }),
        h('3. Caches بتكبر للأبد', '3. Ever-growing caches'),
        code('javascript', `
          const responseCache = new Map();
          async function getUser(id) {
            if (!responseCache.has(id)) responseCache.set(id, await fetchUser(id));
            return responseCache.get(id);
          }
        `, {
          notes: [[1, 'مفيش حد أقصى ولا TTL: مع ملايين الـ ids الـ Map بتاكل الذاكرة. استخدم LRU بحجم ثابت.', 'No size limit or TTL: with millions of ids the Map eats memory. Use a fixed-size LRU.']],
        }),
        h('4. Closures ماسكة حاجات كبيرة', '4. Closures capturing large data'),
        p(
          "زي ما شفنا في [[js-advanced-closures]]: callback صغير ماسك array ضخمة لأنها في نفس الـ scope. الحل إنك تطلع منها اللي محتاجه بس قبل ما تعمل الـ closure.",
          "As seen in [[js-advanced-closures]]: a small callback capturing a huge array because it lives in the same scope. The fix is to extract only what you need before creating the closure.",
        ),
        h('5. Globals بالغلط', '5. Accidental globals'),
        p(
          "في sloppy mode، `total = 0` من غير declaration بيعمل property على `window` عايشة للأبد. الـ strict mode والـ modules بيمنعوا ده (ReferenceError).",
          "In sloppy mode, `total = 0` without a declaration creates a property on `window` that lives forever. Strict mode and modules prevent this (ReferenceError).",
        ),
        best(
          "في الـ frameworks: نضف في `useEffect` cleanup (React)، `ngOnDestroy` أو `takeUntilDestroyed` (Angular)، و `AbortController` للـ listeners والـ fetches (signal واحد يلغي كله).",
          "In frameworks: clean up in the `useEffect` cleanup (React), `ngOnDestroy` or `takeUntilDestroyed` (Angular), and use an `AbortController` for listeners and fetches (one signal cancels them all).",
        ),
      ]),

      sec('weak', t('الـ WeakMap و WeakSet و WeakRef', 'WeakMap, WeakSet and WeakRef'), [
        p(
          "الـ `Map` العادي بيمسك الـ keys بـ **strong reference**: لو object key، مش هيتمسح طول ما الـ Map موجود. الـ `WeakMap` بيمسك الـ keys بـ **weak reference**: لو مفيش أي reference تاني للـ key، الـ GC يمسحه والـ entry تختفي معاه. عشان كده الـ WeakMap مش iterable ومالوش `size` (المحتوى ممكن يتغير في أي لحظة).",
          "A regular `Map` holds keys **strongly**: an object key is never collected while the Map lives. A `WeakMap` holds keys **weakly**: if nothing else references the key, the GC may collect it and the entry disappears. That is why WeakMap is not iterable and has no `size` (contents may change at any moment).",
        ),
        code('javascript', `
          const metadata = new WeakMap();

          function track(element) {
            metadata.set(element, { clicks: 0, firstSeen: Date.now() });
          }

          let button = document.createElement('button');
          track(button);
          metadata.get(button).clicks++;

          button = null; // the button and its metadata can now be garbage collected
        `, {
          notes: [
            [1, 'الـ keys لازم objects (أو non-registered symbols)، مش primitives.', 'Keys must be objects (or non-registered symbols), not primitives.'],
            [11, 'مع `Map` عادي، الـ entry كانت هتمسك الـ button للأبد.', 'With a plain `Map`, the entry would keep the button alive forever.'],
          ],
        }),
        table(
          [t('الأداة', 'Tool'), t('بيمسك إيه', 'Holds'), t('Iterable؟', 'Iterable?'), t('استخدام نموذجي', 'Typical use')],
          ['Map', t('keys و values strong', 'Strong keys and values'), t('أيوه', 'Yes'), t('Caches بحجم محدود', 'Bounded caches')],
          ['WeakMap', t('keys weak', 'Weak keys'), t('لأ', 'No'), t('Metadata مربوطة بـ object', 'Metadata attached to objects')],
          ['WeakSet', t('values weak', 'Weak values'), t('لأ', 'No'), t('علّم objects (visited)', 'Tagging objects (visited)')],
          ['WeakRef', t('reference واحدة weak', 'A single weak reference'), '-', t('Caches اختيارية لحاجات تقيلة', 'Optional caches of heavy objects')],
        ),
        warn(
          "`WeakRef` و `FinalizationRegistry` (ES2021) سلوكهم مش deterministic: مفيش ضمان إمتى (أو إذا كان) الـ GC هيشتغل. ماتبنيش logic مهم عليهم؛ استخدمهم للـ optimizations بس.",
          "`WeakRef` and `FinalizationRegistry` (ES2021) are non-deterministic: there is no guarantee when, or whether, the GC runs. Never build essential logic on them; use them only for optimizations.",
        ),
      ]),

      sec('devtools', t('اكتشاف الـ Leaks بـ DevTools', 'Finding leaks with DevTools'), [
        ol(
          ["افتح **DevTools → Memory** واختار **Heap snapshot**، خد snapshot أولاني.", "Open **DevTools → Memory**, choose **Heap snapshot**, and take a baseline snapshot."],
          ["اعمل الـ action المشكوك فيه كذا مرة (افتح واقفل الـ modal 10 مرات).", "Repeat the suspect action several times (open and close the modal 10 times)."],
          ["دوس على زرار الـ GC (أيقونة الزبالة) وخد snapshot تاني.", "Click the collect-garbage (trash) icon and take a second snapshot."],
          ["اختار **Comparison** واعمل sort بـ **# Delta**: الحاجات اللي بتزيد مع كل تكرار هي المشتبه فيها.", "Choose **Comparison** and sort by **# Delta**: things that grow with every repetition are suspects."],
          ["دوّر على `Detached` في الـ filter عشان تلاقي DOM nodes مفصولة، وافتح **Retainers** عشان تشوف مين ماسكها.", "Filter for `Detached` to find detached DOM nodes, and open **Retainers** to see what holds them."],
        ),
        tip(
          "الـ **Performance monitor** (Ctrl+Shift+P → \"Show Performance monitor\") بيوريك JS heap size و عدد الـ DOM nodes و listeners لايف. لو بيطلعوا ومش بينزلوا بعد التنضيف، عندك leak.",
          "The **Performance monitor** (Ctrl+Shift+P → \"Show Performance monitor\") shows JS heap size, DOM node count and listeners live. If they climb and never drop after cleanup, you have a leak.",
        ),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          title: t('LRU cache بحجم ثابت', 'A fixed-size LRU cache'),
          js: `
            class LRU {
              #max; #map = new Map();
              constructor(max) { this.#max = max; }
              get(key) {
                if (!this.#map.has(key)) return undefined;
                const value = this.#map.get(key);
                this.#map.delete(key); this.#map.set(key, value); // mark as recently used
                return value;
              }
              set(key, value) {
                this.#map.delete(key);
                this.#map.set(key, value);
                if (this.#map.size > this.#max) this.#map.delete(this.#map.keys().next().value);
              }
              get keys() { return [...this.#map.keys()]; }
            }
            const cache = new LRU(3);
            ['a', 'b', 'c'].forEach((k) => cache.set(k, k.toUpperCase()));
            cache.get('a');
            cache.set('d', 'D');
            console.log(cache.keys); // ['c', 'a', 'd'] -> 'b' was evicted
          `,
        }),
      ]),
    ],
    quiz: [
      {
        q: t('Object A بيشاور على B و B بيشاور على A، ومفيش حاجة تانية بتشاور عليهم. هيحصل إيه؟', 'A references B and B references A, and nothing else references them. What happens?'),
        options: [t('Leak للأبد', 'A permanent leak'), t('الـ mark-and-sweep بيمسحهم', 'Mark-and-sweep collects them'), t('بيتمسحوا لو عملت `delete`', 'They are freed only with `delete`'), t('Stack overflow', 'Stack overflow')],
        answer: 1,
        explanation: t('مش reachable من الـ roots، فالـ cycle مش مشكلة في الـ mark-and-sweep.', 'They are unreachable from the roots, so the cycle is no problem for mark-and-sweep.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `WeakMap` مالوش `.size` ولا `forEach`؟', 'Why does `WeakMap` have no `.size` or `forEach`?'),
        options: [t('نسيوه في الـ spec', 'Forgotten in the spec'), t('عشان المحتوى بيعتمد على توقيت الـ GC اللي مش deterministic', 'Because contents depend on non-deterministic GC timing'), t('عشان الأداء', 'For performance'), t('عشان الـ keys primitives', 'Because keys are primitives')],
        answer: 1,
        explanation: t('لو كان iterable، الكود هيشوف نتايج مختلفة حسب الـ GC اشتغل ولا لأ.', 'If iterable, code would observe different results depending on whether the GC ran.'),
        difficulty: 'advanced',
      },
      {
        q: t('أنهي واحد **مش** memory leak غالبًا؟', 'Which is **not** typically a memory leak?'),
        options: [t('`setInterval` ماتعملهوش clear', 'An uncleared `setInterval`'), t('Array ماسكة DOM nodes اتشالت', 'An array holding removed DOM nodes'), t('Local array جوه function خلصت ومارجعتش', 'A local array in a function that returned without exposing it'), t('Map cache من غير حد', 'An unbounded Map cache')],
        answer: 2,
        explanation: t('الـ local array بتبقى unreachable أول ما الـ function ترجع (طالما مفيش closure ماسكها).', 'The local array becomes unreachable as soon as the function returns (unless a closure holds it).'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صلّح component بيسرّب', 'Fix a leaking component'),
        difficulty: 'advanced',
        requirements: [
          t('اكتب `mountClock(container)` تعرض الوقت كل ثانية وتسمع لـ `visibilitychange` عشان توقف لما الـ tab مخفية.', 'Write `mountClock(container)` that shows the time every second and listens to `visibilitychange` to pause when the tab is hidden.'),
          t('ترجع `unmount()` تنضف كل حاجة: الـ interval، الـ listener، والـ DOM.', 'Return `unmount()` that cleans up everything: the interval, the listener and the DOM.'),
          t('استخدم `AbortController` عشان تشيل الـ listeners بسطر واحد.', 'Use an `AbortController` to remove listeners in one line.'),
        ],
        hints: [t('`addEventListener(type, fn, { signal })` بيتشال أوتوماتيك مع `controller.abort()`.', '`addEventListener(type, fn, { signal })` is removed automatically by `controller.abort()`.')],
        solution: {
          lang: 'javascript',
          code: `
function mountClock(container) {
  const el = document.createElement('time');
  container.append(el);
  const controller = new AbortController();
  let id = null;

  const render = () => { el.textContent = new Date().toLocaleTimeString(); };
  const start = () => { if (id === null) { render(); id = setInterval(render, 1000); } };
  const stop = () => { clearInterval(id); id = null; };

  document.addEventListener('visibilitychange', () => {
    document.hidden ? stop() : start();
  }, { signal: controller.signal });

  start();

  return function unmount() {
    stop();
    controller.abort();
    el.remove();
  };
}

const unmount = mountClock(document.body);
setTimeout(unmount, 5000);
`,
        },
        explanation: t(
          'كل resource اتعمل ليه تنضيف مقابل: `clearInterval` للـ timer، `abort()` للـ listeners، و `remove()` للـ DOM. بعد `unmount` مفيش أي root (timer queue أو document listeners) بيشاور على الـ closure، فكله يبقى قابل للـ GC.',
          'Each resource has a matching cleanup: `clearInterval` for the timer, `abort()` for listeners, and `remove()` for the DOM. After `unmount`, no root (timer queue or document listeners) references the closure, so everything becomes collectable.',
        ),
      },
    ],
    interview: [
      {
        q: t('إزاي الـ Garbage Collector في JavaScript بيشتغل؟', 'How does the JavaScript garbage collector work?'),
        a: t(
          'بيعتمد على الـ **reachability**: يبدأ من الـ roots (global، الـ stack، الـ handles بتاعة الـ host) ويعلم كل حاجة يوصلها (mark)، وبعدين يمسح الباقي (sweep) وممكن يعمل compact. V8 بيستخدم generational GC: young generation بتتنضف كتير بالـ Scavenger (copying)، و old generation بـ Mark-Compact، ومعظم الشغل incremental/concurrent عشان يقلل الـ pauses. الـ cycles مش مشكلة لأن المعيار reachability مش عدد الـ references.',
          'It is based on **reachability**: starting from roots (global, the stack, host handles) it marks everything reachable, then sweeps the rest and may compact. V8 uses generational GC: the young generation is collected often by the Scavenger (copying), the old generation by Mark-Compact, with most work incremental/concurrent to reduce pauses. Cycles are fine because the criterion is reachability, not reference counts.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إمتى ممكن يحصل leak رغم وجود GC؟', 'How can a leak happen despite a GC?')],
      },
      {
        q: t('الـ SPA بتاعتك بتتقل بعد ساعة استخدام. هتعمل إيه؟', 'Your SPA slows down after an hour of use. What do you do?'),
        a: t(
          'أأكد الأول بالـ Performance monitor إن الـ heap والـ DOM nodes بيزيدوا. بعدين heap snapshots قبل وبعد تكرار الـ navigation المشكوك فيه، Comparison بالـ delta، وأدور على Detached nodes وأشوف الـ Retainers. الأسباب المعتادة: subscriptions/intervals/listeners ماتشالتش في الـ unmount، caches من غير حد، أو store ماسك بيانات صفحات قديمة. الحل cleanup صح (AbortController، `takeUntilDestroyed`، `useEffect` cleanup) وLRU للـ caches، وبعدين أكتب test أو checklist يمنع الرجوع.',
          'First confirm with the Performance monitor that heap and DOM node counts keep rising. Then take heap snapshots before and after repeating the suspect navigation, compare by delta, filter for Detached nodes and inspect Retainers. Usual causes: subscriptions/intervals/listeners not removed on unmount, unbounded caches, or a store retaining old pages\' data. Fix with proper cleanup (AbortController, `takeUntilDestroyed`, `useEffect` cleanup) and LRU caches, then add a test or checklist to prevent regressions.',
        ),
        level: 'advanced',
        kind: 'debugging',
      },
    ],
    related: ['js-advanced-closures', 'js-advanced-execution-context', 'js-advanced-classes', 'browser-events', 'react'],
    realWorld: [
      t('Dashboards و SPAs بتفضل مفتوحة طول اليوم، فأي leak صغير بيتحول لـ crash.', 'Dashboards and SPAs stay open all day, so any small leak becomes a crash.'),
      t('Node servers: leak في cache أو listeners بيخلي الـ process يقع بـ heap out of memory.', 'Node servers: a leaking cache or listener set crashes the process with heap out of memory.'),
      t('الـ frameworks بتستخدم WeakMap داخليًا (Vue reactivity) عشان تربط metadata بالـ objects من غير leaks.', 'Frameworks use WeakMap internally (Vue reactivity) to attach metadata to objects without leaks.'),
    ],
  },
];

export default lessons;
