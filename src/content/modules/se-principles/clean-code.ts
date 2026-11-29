import { t, p, h, ul, code, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'se-principles-clean-code',
  title: t('الـ Clean Code: كود يتقري زي الكتاب', 'Clean Code: Code That Reads Like Prose'),
  summary: t(
    'إزاي تكتب أسماء وfunctions وconditions تخلي أي حد يفهم الكود من أول قراية، ومن غير ما يحتاج يسألك.',
    'How to write names, functions and conditionals that let anyone understand the code on first read, without having to ask you.',
  ),
  difficulty: 'beginner',
  minutes: 18,
  group: t('مبادئ أساسية', 'Core Principles'),
  prerequisites: ['js-basics', 'typescript'],
  objectives: [
    t('تختار أسماء بتوصف النية (intent) مش طريقة التنفيذ', 'Choose names that reveal intent rather than implementation'),
    t('تكسر function طويلة لـ functions صغيرة بمستوى تجريد (abstraction level) واحد', 'Break a long function into small functions that each sit at one level of abstraction'),
    t('تستخدم الـ guard clauses بدل الـ nested if', 'Use guard clauses instead of deeply nested ifs'),
    t('تفرّق بين comment مفيد وcomment بيغطي على كود وحش', 'Tell a useful comment apart from one that hides bad code'),
  ],
  sections: [
    sec('what', t('يعني إيه Clean Code؟', 'What is clean code?'), [
      p(
        'بص، الكود بيتقري أضعاف ما بيتكتب. انت بتكتب الـ function مرة، بس هي هتتقري عشرات المرات: في الـ code review، وانت بتصلح bug بعد ست شهور، وزميلك بيضيف feature. الـ Clean Code يعني كود **القارئ يفهم نيته بأقل مجهود** — مش كود قصير، ومش كود "شيك"، لكن كود مفيهوش مفاجآت.',
        'Code is read far more often than it is written. You write a function once, but it gets read dozens of times: in code review, when you fix a bug six months later, when a teammate adds a feature. Clean code means code whose **intent the reader grasps with minimum effort** — not short code, not clever code, but code without surprises.',
      ),
      p(
        'المقياس العملي: لو حد جديد في الفريق قرا الـ function، هل يقدر يقول هي بتعمل إيه من غير ما يقرا الـ implementation؟ لو محتاج يتتبع كل سطر عشان يفهم، يبقى فيه مشكلة في الأسماء أو في التقسيم.',
        'A practical yardstick: if a new teammate reads the function, can they say what it does without reading its implementation? If they must trace every line to understand it, the names or the decomposition are wrong.',
      ),
      table(
        [t('الخاصية', 'Property'), t('كود نضيف', 'Clean code'), t('كود مش نضيف', 'Unclean code')],
        [t('الأسماء', 'Names'), t('`activeUsers`, `isExpired`', '`activeUsers`, `isExpired`'), t('`data2`, `flag`, `tmp`', '`data2`, `flag`, `tmp`')],
        [t('حجم الـ function', 'Function size'), t('بتعمل حاجة واحدة، 5–20 سطر غالباً', 'Does one thing, usually 5–20 lines'), t('200 سطر بتعمل validation و DB و email', '200 lines doing validation, DB and email')],
        [t('الـ conditions', 'Conditionals'), t('guard clauses وأسماء boolean واضحة', 'Guard clauses and named booleans'), t('if جوه if جوه if', 'if inside if inside if')],
        [t('الأرقام', 'Numbers'), t('`MAX_LOGIN_ATTEMPTS`', '`MAX_LOGIN_ATTEMPTS`'), t('`if (n > 5)`', '`if (n > 5)`')],
      ),
    ]),
    sec('naming', t('الأسماء: أهم قرار بتاخده', 'Naming: your most important decision'), [
      p(
        'الاسم الكويس بيجاوب على 3 أسئلة: الحاجة دي موجودة ليه؟ بتعمل إيه؟ بتستخدمها إزاي؟ القواعد العملية: الـ variables والـ classes أسماء (nouns)، الـ functions أفعال (verbs)، والـ booleans بتبدأ بـ `is/has/can/should`. وطول الاسم يتناسب مع الـ scope بتاعه: `i` مقبولة في loop من سطرين، لكن مش مقبولة كـ property في class.',
        'A good name answers three questions: why does this exist, what does it do, how is it used? Practical rules: variables and classes are nouns, functions are verbs, booleans start with `is/has/can/should`. Name length should scale with scope: `i` is fine in a two-line loop but not as a class property.',
      ),
      code('typescript', `
        // ❌ Before
        function calc(d: any[], f: boolean) {
          let t = 0;
          for (const x of d) {
            if (f && x.s === 2) continue;
            t += x.p * x.q;
          }
          return t * 1.14;
        }

        // ✅ After
        const VAT_RATE = 0.14; // Egypt standard VAT

        interface OrderLine { unitPrice: number; quantity: number; status: LineStatus }
        enum LineStatus { Active = 1, Cancelled = 2 }

        function calculateOrderTotal(lines: OrderLine[], excludeCancelled: boolean): number {
          const billable = excludeCancelled
            ? lines.filter((line) => line.status !== LineStatus.Cancelled)
            : lines;
          const subtotal = billable.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
          return subtotal * (1 + VAT_RATE);
        }
      `, {
        notes: [
          [2, 'اسم `calc` و `d` و `f` مش بيقولوا أي حاجة — لازم تقرا الجسم كله عشان تفهم.', '`calc`, `d` and `f` say nothing — you must read the whole body to understand them.'],
          [5, 'الرقم `2` هنا "magic number": مين يعرف إن 2 معناها ملغي؟', 'The `2` is a magic number: who knows that 2 means cancelled?'],
          [8, 'و `1.14` كمان magic number — لو الضريبة اتغيرت هتدور عليه في كل حتة.', '`1.14` is another magic number — if VAT changes you will hunt for it everywhere.'],
          [12, 'الـ constant ليه اسم وتعليق بيشرح *ليه* القيمة دي.', 'The constant has a name and a comment explaining *why* the value is what it is.'],
          [15, 'الـ enum بيحوّل الرقم لمعنى، والـ type system بيحميك.', 'The enum turns the number into meaning and the type system protects you.'],
          [17, 'اسم الـ function والـ parameters بيوصفوا النية بالكامل.', 'The function and parameter names fully describe the intent.'],
        ],
      }),
      mistake(
        'أسماء فيها نوع الـ data زي `userList` و `strName` و `IUserInterface` (Hungarian notation). الـ TypeScript عارف النوع؛ الاسم المفروض يقول المعنى: `users`، `name`، `User`.',
        'Names that encode the type, like `userList`, `strName` or `IUserInterface` (Hungarian notation). TypeScript already knows the type; the name should carry meaning: `users`, `name`, `User`.',
      ),
      tip(
        'لو مش عارف تسمّي function، غالباً هي بتعمل أكتر من حاجة. الاسم الصعب علامة على تصميم محتاج يتقسم.',
        'If you cannot name a function, it probably does more than one thing. A hard-to-name function is a design smell, not a vocabulary problem.',
      ),
    ]),
    sec('functions', t('functions صغيرة بمستوى تجريد واحد', 'Small functions at one level of abstraction'), [
      p(
        'القاعدة مش "الـ function لازم تبقى 5 سطور". القاعدة إن الـ function تشتغل على **مستوى تجريد واحد**: يا إما بتنسّق خطوات عالية (validate → save → notify)، يا إما بتعمل تفاصيل منخفضة (SQL، string parsing). لما تخلط الاتنين، القارئ بيتنطط بين "الصورة الكبيرة" و"التفاصيل" وبيتوه.',
        'The rule is not "functions must be 5 lines". The rule is that a function works at **one level of abstraction**: either it orchestrates high-level steps (validate → save → notify) or it does low-level details (SQL, string parsing). Mixing them forces the reader to jump between the big picture and the weeds.',
      ),
      code('php', `
        <?php
        // ❌ One method mixing every level of abstraction
        public function register(array $input): User
        {
            if (!filter_var($input['email'] ?? '', FILTER_VALIDATE_EMAIL)) {
                throw new InvalidArgumentException('Invalid email');
            }
            if (strlen($input['password'] ?? '') < 12) {
                throw new InvalidArgumentException('Password too short');
            }
            $stmt = $this->pdo->prepare('INSERT INTO users (email, password) VALUES (?, ?)');
            $stmt->execute([$input['email'], password_hash($input['password'], PASSWORD_ARGON2ID)]);
            $user = new User((int) $this->pdo->lastInsertId(), $input['email']);
            mail($user->email, 'Welcome!', 'Thanks for joining');
            return $user;
        }

        // ✅ The orchestrator reads like a sentence; details live one level down
        public function register(RegisterUserData $data): User
        {
            $this->validator->assertValid($data);
            $user = $this->users->create($data->email, $this->hasher->make($data->password));
            $this->mailer->sendWelcome($user);

            return $user;
        }
      `, {
        notes: [
          [5, 'validation تفاصيل منخفضة جوه نفس الـ method اللي بتعمل SQL و email.', 'Low-level validation lives in the same method that does SQL and email.'],
          [11, 'SQL خام وسط الـ business flow — صعب تختبره من غير database.', 'Raw SQL in the middle of the business flow — hard to test without a database.'],
          [14, '`mail()` مباشرة: مفيش طريقة تعمل fake للإيميل في الـ tests.', 'Calling `mail()` directly: no way to fake email in tests.'],
          ['19-23', 'الـ method الجديدة 4 سطور وكل سطر خطوة business واضحة؛ كل تفصيلة ليها class مسؤول عنها.', 'The new method is four lines, each a clear business step; every detail has its own responsible collaborator.'],
        ],
      }),
      h('عدد الـ arguments', 'Number of arguments'),
      p(
        'كل argument زيادة بيضاعف الحالات اللي لازم تفكر فيها وتختبرها. أكتر من 3 غالباً معناها إنهم "data clump" لازم يتجمعوا في object. والـ boolean flag argument زي `render(true)` معناه إن الـ function بتعمل حاجتين — الأحسن تعمل `renderForPrint()` و `renderForScreen()`.',
        'Every extra argument multiplies the cases you must reason about and test. More than three usually means a "data clump" that wants to be an object. A boolean flag argument like `render(true)` means the function does two things — prefer `renderForPrint()` and `renderForScreen()`.',
      ),
      code('typescript', `
        // ❌ What does true, false, 3 mean at the call site?
        createUser('Mona', 'mona@example.com', true, false, 3);

        // ✅ Named options object: self-documenting and order-independent
        createUser({
          name: 'Mona',
          email: 'mona@example.com',
          sendWelcomeEmail: true,
          isAdmin: false,
          maxSessions: 3,
        });
      `, {
        notes: [
          [2, 'الـ call site مش مفهوم من غير ما تفتح الـ signature.', 'The call site is unreadable without opening the signature.'],
          ['5-11', 'الـ options object بيخلي كل قيمة ليها اسم، وإضافة option جديدة مش بتكسر الـ callers.', 'The options object names every value, and adding an option does not break existing callers.'],
        ],
      }),
    ]),
    sec('conditionals', t('الـ conditions: guard clauses وأسماء boolean', 'Conditionals: guard clauses and named booleans'), [
      p(
        'الـ nested if بيعمل "سهم" (arrow code) والقارئ لازم يفتكر كل الشروط اللي فوق وهو بيقرا اللي تحت. الـ guard clause بتطلع بدري من الحالات الاستثنائية، فالـ happy path يفضل على الشمال ومقروء.',
        'Nested ifs create "arrow code", and the reader must remember every enclosing condition while reading the inner one. Guard clauses exit early on exceptional cases, so the happy path stays flush-left and readable.',
      ),
      code('typescript', `
        // ❌ Arrow code
        function applyCoupon(order: Order, coupon?: Coupon): number {
          if (coupon) {
            if (!coupon.isExpired()) {
              if (order.total >= coupon.minimumTotal) {
                return order.total - coupon.discount;
              } else {
                return order.total;
              }
            } else {
              return order.total;
            }
          }
          return order.total;
        }

        // ✅ Guard clauses + a named condition
        function applyCoupon(order: Order, coupon?: Coupon): number {
          if (!coupon || coupon.isExpired()) return order.total;

          const meetsMinimum = order.total >= coupon.minimumTotal;
          if (!meetsMinimum) return order.total;

          return order.total - coupon.discount;
        }
      `, {
        notes: [
          ['3-12', 'تلات مستويات indentation و4 return statements متفرقين.', 'Three indentation levels and four scattered return statements.'],
          [18, 'الـ guard clause بتتعامل مع الحالات "الغلط" الأول وتخرج.', 'The guard clause handles the "invalid" cases first and exits.'],
          [20, 'إعطاء اسم للشرط (`meetsMinimum`) بيشرح القاعدة الـ business.', 'Naming the condition (`meetsMinimum`) documents the business rule.'],
        ],
        output: 'applyCoupon({ total: 500 }, { discount: 50, minimumTotal: 300, isExpired: () => false }) → 450',
      }),
    ]),
    sec('comments', t('الـ comments: إمتى تكتبها وإمتى تمسحها', 'Comments: when to write them, when to delete them'), [
      p(
        'الكود بيقول **إيه** اللي بيحصل؛ الـ comment الكويس بيقول **ليه**. لو محتاج comment يشرح *إيه* الكود بيعمله، غالباً الأحسن تغير الاسم أو تعمل extract لـ function. الـ comments بتكدب مع الوقت: الكود بيتعدل والـ comment بيفضل زي ما هو.',
        'Code says **what** happens; a good comment says **why**. If you need a comment to explain *what* the code does, rename or extract a function instead. Comments rot: the code changes and the comment stays the same.',
      ),
      code('typescript', `
        // ❌ Redundant: repeats the code
        // increment retries by one
        retries++;

        // ❌ Compensating for a bad name
        // check if user can access the admin panel
        if (u.r === 3 && u.v) { /* ... */ }

        // ✅ Replace the comment with a name
        if (user.isVerifiedAdmin()) { /* ... */ }

        // ✅ Explains WHY — information the code cannot express
        // Paymob callbacks can arrive before our redirect handler commits the order,
        // so we retry the lookup for up to 3 seconds instead of failing immediately.
        const order = await retry(() => orders.findByReference(ref), { timeoutMs: 3000 });
      `, {
        notes: [
          [2, 'comment بيكرر الكود — ضوضاء.', 'A comment that restates the code — pure noise.'],
          [7, 'الـ comment موجود بس عشان `u.r === 3` مش مفهومة.', 'The comment only exists because `u.r === 3` is unreadable.'],
          [10, 'method باسم واضح بتلغي الحاجة للـ comment.', 'A well-named method removes the need for the comment.'],
          ['12-14', 'ده comment ممتاز: بيشرح قرار وسببه (race condition مع الـ payment gateway).', 'An excellent comment: it records a decision and its reason (a race with the payment gateway).'],
        ],
      }),
      ul(
        ['comments مفيدة: سبب قرار غريب، تحذير (`// not thread-safe`)، link لـ ticket أو RFC، TODO عليه اسم وتاريخ.', 'Useful comments: the reason behind a surprising decision, warnings (`// not thread-safe`), links to a ticket or RFC, TODOs with an owner.'],
        ['comments ضارة: commented-out code (الـ Git فاكره)، changelog جوه الملف، comments بتكرر الـ type.', 'Harmful comments: commented-out code (Git remembers it), changelogs inside files, comments that repeat the type.'],
        ['الـ public API (library) محتاجة JSDoc/PHPDoc حتى لو الاسم واضح، عشان الـ IDE tooltips.', 'A public API (library) deserves JSDoc/PHPDoc even with clear names, for IDE tooltips.'],
      ),
    ]),
    sec('formatting', t('الـ formatting والـ consistency', 'Formatting and consistency'), [
      p(
        'الفريق المفروض ما يتناقشش في المسافات والفواصل في الـ code review. خلي الأدوات تعمل ده: Prettier و ESLint للـ TypeScript، و Laravel Pint (مبني على PHP-CS-Fixer بـ PSR-12 preset) للـ PHP، وشغلهم في الـ pre-commit hook وفي الـ CI. كده الـ review يركز على المنطق.',
        'A team should never argue about whitespace in code review. Let tools decide: Prettier and ESLint for TypeScript, Laravel Pint (built on PHP-CS-Fixer with a PSR-12-based preset) for PHP, run in a pre-commit hook and in CI. Reviews then focus on logic.',
      ),
      code('json', `
        {
          "scripts": {
            "lint": "eslint . --max-warnings=0",
            "format": "prettier --write .",
            "format:check": "prettier --check ."
          },
          "lint-staged": {
            "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
            "*.php": ["./vendor/bin/pint"]
          }
        }
      `, {
        notes: [
          [3, '`--max-warnings=0` بيخلي الـ CI يفشل لو فيه أي warning، فالـ warnings ما تتراكمش.', '`--max-warnings=0` fails CI on any warning so warnings never pile up.'],
          ['8-11', '`lint-staged` بيشغل الأدوات على الملفات الـ staged بس قبل الـ commit.', '`lint-staged` runs the tools only on staged files before each commit.'],
        ],
      }),
      best(
        'اتفقوا على style guide واحد وخلوه automated. أي قاعدة مش automated هتتكسر، وأي قاعدة automated مش محتاجة نقاش.',
        'Agree on one style guide and automate it. Any rule that is not automated will be broken; any automated rule needs no discussion.',
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        'إنك تفتكر إن الـ clean code يعني أقل عدد سطور. سطر واحد فيه 3 ternaries و`reduce` متداخل أصعب في القراية من 6 سطور واضحين.',
        'Believing clean code means fewer lines. A one-liner with three nested ternaries and a nested `reduce` is harder to read than six clear lines.',
      ),
      mistake(
        'إنك تعمل refactor للـ style في نفس الـ PR اللي فيه feature. الـ reviewer مش هيعرف يفرّق بين تغيير السلوك وتغيير الشكل. اعمل PR منفصل.',
        'Mixing style refactors into a feature PR. The reviewer cannot separate behavior changes from cosmetic ones. Use a separate PR.',
      ),
      best(
        'طبّق "قاعدة الكشافة" (Boy Scout Rule): سيب الملف أنضف شوية من ما لقيته — اسم أحسن، guard clause، constant بدل magic number — من غير ما تعمل rewrite.',
        'Apply the Boy Scout Rule: leave each file a little cleaner than you found it — a better name, a guard clause, a constant instead of a magic number — without rewriting it.',
      ),
      p(
        'الـ clean code هو الأساس لكل اللي جاي: [[se-principles-dry-kiss-yagni]] بيتكلم عن التكرار والبساطة، و[[se-principles-solid]] بيطبق نفس الأفكار على مستوى الـ classes، و[[se-principles-refactoring]] بيعلمك تنقل كود قديم للشكل ده بأمان.',
        'Clean code is the foundation for what follows: [[se-principles-dry-kiss-yagni]] covers duplication and simplicity, [[se-principles-solid]] applies the same ideas at class level, and [[se-principles-refactoring]] teaches you to move legacy code toward this shape safely.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي اسم أنسب لـ boolean بيحدد إذا كان الـ token انتهى؟', 'Which is the best name for a boolean indicating whether a token has expired?'),
      options: [t('`tokenFlag`', '`tokenFlag`'), t('`isTokenExpired`', '`isTokenExpired`'), t('`checkToken`', '`checkToken`'), t('`expiry`', '`expiry`')],
      answer: 1,
      explanation: t('الـ booleans بتبدأ بـ is/has/can وبتتقري كسؤال إجابته yes/no. `checkToken` فعل (function)، و `expiry` شكله تاريخ.', 'Booleans read as yes/no questions with is/has/can. `checkToken` sounds like a function and `expiry` sounds like a date.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه المشكلة الأساسية في `sendReport(true)`؟', 'What is the main problem with `sendReport(true)`?'),
      options: [
        t('الـ booleans أبطأ في الـ runtime', 'Booleans are slower at runtime'),
        t('الـ flag argument معناه إن الـ function بتعمل حاجتين والـ call site مش مفهوم', 'A flag argument means the function does two things and the call site is unreadable'),
        t('لازم تستخدم number بدل boolean', 'You should use a number instead of a boolean'),
        t('مفيش مشكلة', 'There is no problem'),
      ],
      answer: 1,
      explanation: t('`true` مش بتقول حاجة للقارئ، وغالباً جوه الـ function فيه if كبير بيقسمها لسلوكين. الأحسن functions منفصلة أو options object.', '`true` tells the reader nothing, and the function usually contains a big if splitting it into two behaviors. Prefer separate functions or an options object.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي comment يستاهل يفضل في الكود؟', 'Which comment deserves to stay in the code?'),
      options: [
        t('`// loop over users`', '`// loop over users`'),
        t('`// old implementation:` وتحته كود متعلق عليه', '`// old implementation:` followed by commented-out code'),
        t('`// Bank API rejects amounts with >2 decimals, so we round here (see TICKET-142)`', '`// Bank API rejects amounts with >2 decimals, so we round here (see TICKET-142)`'),
        t('`// this is the total`', '`// this is the total`'),
      ],
      answer: 2,
      explanation: t('ده الوحيد اللي بيشرح *ليه* — قيد خارجي مش باين من الكود — ومعاه reference.', 'It is the only one explaining *why* — an external constraint invisible in the code — and it links a reference.'),
      difficulty: 'beginner',
    },
    {
      q: t('function بتعمل validation وتنفذ SQL وتبعت email. أنهي مبدأ بتكسره أساساً؟', 'A function validates input, runs SQL and sends email. Which principle does it mainly violate?'),
      options: [
        t('مستوى تجريد واحد لكل function', 'One level of abstraction per function'),
        t('الـ formatting', 'Formatting'),
        t('تسمية الـ booleans', 'Boolean naming'),
        t('الـ immutability', 'Immutability'),
      ],
      answer: 0,
      explanation: t('بتخلط orchestration مع تفاصيل منخفضة من 3 مجالات مختلفة. الحل orchestrator صغير بيكلم collaborators.', 'It mixes orchestration with low-level details from three domains. The fix is a small orchestrator calling collaborators.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('نضّف function الشحن', 'Clean up the shipping function'),
      difficulty: 'beginner',
      requirements: [
        t('غيّر الأسماء لأسماء بتوصف النية', 'Rename everything to reveal intent'),
        t('شيل الـ magic numbers وحطها في constants', 'Replace magic numbers with named constants'),
        t('استخدم guard clauses بدل الـ nesting', 'Use guard clauses instead of nesting'),
        t('حافظ على نفس السلوك بالظبط', 'Keep behavior exactly the same'),
      ],
      hints: [
        t('`w` هو الوزن بالكيلو، و `c` هي المحافظة', '`w` is weight in kg and `c` is the governorate'),
        t('الشحن مجاني لو الطلب فوق 1000 جنيه', 'Shipping is free for orders above 1000 EGP'),
      ],
      expected: t('function مقروءة بدون nesting، كل رقم ليه اسم، ونفس النتايج لنفس المدخلات.', 'A readable function with no nesting, every number named, same outputs for same inputs.'),
      solution: {
        lang: 'typescript',
        code: `// Before:
// function ship(t: number, w: number, c: string) {
//   if (t < 1000) { if (c === 'Cairo' || c === 'Giza') { return 30 + w * 5; } else { return 60 + w * 8; } }
//   return 0;
// }

const FREE_SHIPPING_THRESHOLD_EGP = 1000;
const GREATER_CAIRO = new Set(['Cairo', 'Giza']);
const RATES = {
  local: { base: 30, perKg: 5 },
  national: { base: 60, perKg: 8 },
} as const;

function calculateShippingFee(orderTotal: number, weightKg: number, governorate: string): number {
  if (orderTotal >= FREE_SHIPPING_THRESHOLD_EGP) return 0;

  const rate = GREATER_CAIRO.has(governorate) ? RATES.local : RATES.national;
  return rate.base + weightKg * rate.perKg;
}

console.log(calculateShippingFee(500, 2, 'Giza'));   // 40
console.log(calculateShippingFee(500, 2, 'Aswan'));  // 76
console.log(calculateShippingFee(1500, 2, 'Aswan')); // 0`,
      },
      explanation: t(
        'الـ guard clause بتتعامل مع الشحن المجاني الأول، والـ rates بقت data بدل أرقام مدفونة في الـ if، فإضافة منطقة جديدة بقت تعديل في object مش في الـ logic.',
        'The guard clause handles free shipping first, and rates became data instead of numbers buried in ifs, so adding a region is a data change, not a logic change.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تعرّف clean code لـ junior؟ وإزاي تقيسه؟', 'How would you define clean code to a junior, and how would you measure it?'),
      a: t(
        'كود القارئ يفهم نيته بسرعة ويعدّله بأمان. القياس عملي: وقت الـ onboarding، عدد الأسئلة في الـ review، سهولة كتابة test، ومؤشرات زي الـ cyclomatic complexity وطول الـ functions. بس الأهم هو "هل حد جديد يقدر يغيّر الكود ده من غير ما يكسر حاجة؟".',
        'Code whose intent a reader grasps quickly and can change safely. Measure it practically: onboarding time, number of clarifying questions in review, ease of writing a test, plus signals like cyclomatic complexity and function length. The real test: can a newcomer change it without breaking something?',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إيه الفرق بين clean code و clever code؟', 'What is the difference between clean code and clever code?')],
      mistakes: [t('إنك تقول "كود قصير" أو "كود فيه comments كتير".', 'Saying "short code" or "code with lots of comments".')],
    },
    {
      q: t('امتى الـ comment يبقى ضروري رغم إن الكود نضيف؟', 'When is a comment necessary even if the code is clean?'),
      a: t(
        'لما يشرح *ليه*: قيد خارجي (API بتاع بنك، bug في library)، قرار performance مقصود، workaround مؤقت عليه ticket، أو تحذير. والـ public APIs محتاجة docblocks.',
        'When it explains *why*: an external constraint (a bank API quirk, a library bug), a deliberate performance trade-off, a temporary workaround with a ticket, or a warning. Public APIs also need docblocks.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('تعمل إيه في comment لقيته مش مطابق للكود؟', 'What do you do with a comment that no longer matches the code?')],
      mistakes: [t('إنك تسيب commented-out code "احتياطي".', 'Keeping commented-out code "just in case".')],
    },
    {
      q: t('ورثت function فيها 300 سطر من غير tests. هتنضفها إزاي؟', 'You inherited a 300-line function with no tests. How do you clean it?'),
      a: t(
        'الأول characterization tests تثبّت السلوك الحالي (حتى لو غلط). بعدين خطوات صغيرة: rename، extract function لكل block ليه معنى، guard clauses، وكل خطوة commit لوحدها والـ tests خضرا. ما تعملش rewrite مرة واحدة. شوف [[se-principles-refactoring]].',
        'First write characterization tests that pin current behavior (even if buggy). Then take small steps: rename, extract a function per meaningful block, introduce guard clauses — each its own commit with green tests. Never rewrite in one go. See [[se-principles-refactoring]].',
      ),
      level: 'mid',
      kind: 'scenario',
      followUps: [t('لو مفيش وقت للـ tests خالص؟', 'What if there is no time for tests at all?')],
      mistakes: [t('rewrite كامل من غير safety net.', 'A full rewrite with no safety net.')],
    },
  ],
  related: ['se-principles-dry-kiss-yagni', 'se-principles-solid', 'se-principles-refactoring', 'typescript', 'php'],
  realWorld: [
    t('الـ PR reviews في الشركات الكبيرة بتركز على الأسماء والتقسيم قبل أي حاجة تانية.', 'PR reviews at large companies focus on naming and decomposition before anything else.'),
    t('Laravel framework نفسه مثال: methods زي `$user->hasVerifiedEmail()` بتتقري كجملة.', 'The Laravel framework itself is an example: methods like `$user->hasVerifiedEmail()` read as sentences.'),
    t('أدوات زي ESLint و Pint في الـ CI بتمنع الـ style debates.', 'Tools like ESLint and Pint in CI eliminate style debates.'),
  ],
};
export default lesson;
