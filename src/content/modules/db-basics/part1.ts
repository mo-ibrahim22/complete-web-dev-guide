import { t, p, h, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ───────────────────────────────────────────── 1
  {
    id: 'db-basics-what-is-a-database',
    title: t('يعني إيه Database و DBMS؟', 'What Is a Database and a DBMS?'),
    summary: t(
      'إيه الفرق بين ملف عادي وقاعدة بيانات، الـ DBMS بيعمل إيه جوه، والفرق بين relational و non-relational.',
      'How a database differs from a plain file, what a DBMS does internally, and how relational and non-relational systems differ.',
    ),
    difficulty: 'beginner',
    minutes: 15,
    prerequisites: ['backend-basics'],
    objectives: [
      t('تعرف تفرق بين الـ data والـ database والـ DBMS', 'Distinguish data, a database and a DBMS'),
      t('تفهم المشاكل اللي الـ DBMS بيحلها: concurrency و durability و querying', 'Understand the problems a DBMS solves: concurrency, durability and querying'),
      t('تفهم مصطلحات table و row و column و schema', 'Understand tables, rows, columns and schemas'),
      t('تقارن relational و document و key-value وتعرف إمتى تستخدم كل واحد', 'Compare relational, document and key-value databases and know when to use each'),
    ],
    sections: [
      sec('what', t('يعني إيه Database؟', 'What is a database?'), [
        p(
          "بص، الـ **database** هي مجموعة data منظمة ومتخزنة بشكل يخليك تقدر تدور فيها وتعدلها بسرعة وبأمان. أما الـ **DBMS** (Database Management System) فهو البرنامج اللي بيدير الـ data دي: MySQL و PostgreSQL و MongoDB و SQLite كلهم DBMS. إنت كـ developer عمرك ما بتفتح ملفات الـ database بإيدك — إنت بتبعت query للـ DBMS وهو اللي بيقرا ويكتب على الـ disk.",
          "A **database** is an organized collection of data stored so that it can be searched and modified quickly and safely. A **DBMS** (Database Management System) is the software that manages that data: MySQL, PostgreSQL, MongoDB and SQLite are all DBMSs. As a developer you never open the database files yourself — you send a query to the DBMS and it reads and writes the disk for you.",
        ),
        p(
          "تخيل محل بقالة بيكتب الحسابات في كشكول. طول ما فيه كاشير واحد والزباين قليلين الكشكول شغال. لكن لو فتحت 5 فروع وكل فرع عايز يعرف الرصيد في نفس اللحظة، وواحد بيكتب وواحد بيقرا، والكهربا قطعت وإنت بتكتب نص سطر — الكشكول هيبوظ. الـ DBMS هو الحل للمشاكل دي بالظبط.",
          "Picture a grocery store tracking accounts in a notebook. With one cashier and few customers the notebook works. But open five branches that all need the current balance at the same moment, with one writing while another reads, and a power cut halfway through writing a line — the notebook breaks. A DBMS exists to solve exactly these problems.",
        ),
        table(
          [t('المشكلة', 'Problem'), t('ملف JSON/CSV عادي', 'Plain JSON/CSV file'), t('الـ DBMS', 'DBMS')],
          [t('اتنين بيكتبوا في نفس الوقت', 'Two concurrent writers'), t('آخر واحد بيمسح شغل التاني (lost update)', 'The last writer overwrites the other (lost update)'), t('Locks و MVCC بتنظم الـ concurrency', 'Locks and MVCC coordinate concurrency')],
          [t('الكهربا قطعت أثناء الكتابة', 'Crash in the middle of a write'), t('ملف نصه مكتوب = corrupted', 'Half-written file = corruption'), t('Write-Ahead Log بيرجع آخر حالة سليمة', 'The write-ahead log recovers the last consistent state')],
          [t('دور على عميل برقم تليفونه', 'Find a customer by phone'), t('تقرا الملف كله كل مرة O(n)', 'Read the whole file every time, O(n)'), t('Index يوصلك في O(log n)', 'An index gets there in O(log n)')],
          [t('صلاحيات', 'Permissions'), t('يا تقرا الملف كله يا لأ', 'All-or-nothing file access'), t('Users و roles و GRANT على مستوى الجدول', 'Users, roles and table-level GRANTs')],
          [t('قواعد البيانات (مفيش سعر سالب)', 'Data rules (no negative price)'), t('لازم تتأكد في كل حتة في الكود', 'Must be enforced everywhere in code'), t('Constraints جوه الـ database نفسها', 'Constraints inside the database itself')],
        ),
      ]),
      sec('inside-dbms', t('الـ DBMS بيعمل إيه جوه؟', 'What happens inside a DBMS?'), [
        p(
          "لما الـ backend بتاعك (Express أو Laravel) يبعت query، الـ query دي بتعدي على كذا مرحلة جوه الـ DBMS. فهمك للمراحل دي هو اللي هيخليك بعدين تفهم ليه query بطيئة وإزاي تصلحها.",
          "When your backend (Express or Laravel) sends a query, it passes through several stages inside the DBMS. Understanding these stages is what later lets you understand why a query is slow and how to fix it.",
        ),
        diagram(
          t(
            `flowchart LR
              A["التطبيق - Express / Laravel"] -->|"SQL query"| B["Parser - يتأكد من الـ syntax"]
              B --> C["Optimizer - يختار أسرع plan"]
              C --> D["Executor - ينفذ الـ plan"]
              D --> E["Buffer Pool - cache في الـ RAM"]
              E <--> F[("Disk - data files + indexes")]
              D --> G["WAL / Redo log - ضمان الـ durability"]`,
            `flowchart LR
              A["Application - Express / Laravel"] -->|"SQL query"| B["Parser - checks syntax"]
              B --> C["Optimizer - picks the cheapest plan"]
              C --> D["Executor - runs the plan"]
              D --> E["Buffer Pool - RAM cache of pages"]
              E <--> F[("Disk - data files + indexes")]
              D --> G["WAL / Redo log - durability"]`,
          ),
          t('رحلة الـ query جوه الـ DBMS', 'The journey of a query inside a DBMS'),
        ),
        ol(
          ["**Parser**: بيحول الـ text لـ tree ويتأكد إن الجداول والأعمدة موجودة.", "**Parser**: turns the text into a tree and checks that the tables and columns exist."],
          ["**Optimizer**: بيفكر في أكتر من طريقة ينفذ بيها (يقرا الجدول كله؟ يستخدم index؟ يعمل join بأنهي ترتيب؟) ويختار الأرخص بناءً على statistics عن الـ data. ده اللي بتشوفه لما تكتب `EXPLAIN`.", "**Optimizer**: considers several ways to execute (scan the whole table? use an index? which join order?) and picks the cheapest based on statistics about the data. This is what `EXPLAIN` shows you."],
          ["**Executor**: بينفذ الـ plan ويجيب الـ rows.", "**Executor**: runs the plan and produces rows."],
          ["**Storage engine + Buffer pool**: الـ data متخزنة في pages (غالبًا 8KB في PostgreSQL و 16KB في InnoDB). الـ pages اللي بتتقري كتير بتفضل في الـ RAM، عشان كده أول query ممكن تبقى أبطأ من التانية.", "**Storage engine + buffer pool**: data lives in pages (typically 8KB in PostgreSQL, 16KB in InnoDB). Frequently read pages stay in RAM, which is why the first run of a query can be slower than the second."],
          ["**WAL (Write-Ahead Log)**: قبل ما أي تعديل يتكتب في الـ data files، بيتكتب الأول في log متسلسل. لو السيرفر وقع، الـ DBMS بيعمل replay للـ log. ده سر الـ D في ACID.", "**WAL (write-ahead log)**: before any change reaches the data files it is appended to a sequential log. If the server crashes, the DBMS replays the log. This is the secret behind the D in ACID."],
        ),
      ]),
      sec('tables-rows-columns', t('Tables و Rows و Columns و Schema', 'Tables, rows, columns and schema'), [
        p(
          "في الـ relational database الـ data بتتخزن في **tables**. كل **column** ليه اسم و data type ثابت (زي `INT` أو `VARCHAR(255)`)، وكل **row** هو سجل واحد (عميل واحد، طلب واحد). الـ **schema** هي التعريف ده كله: أسماء الجداول والأعمدة والأنواع والقيود. الكلمة \"schema\" كمان بتستخدم في PostgreSQL بمعنى namespace جوه الـ database (زي `public`).",
          "In a relational database data lives in **tables**. Each **column** has a name and a fixed data type (such as `INT` or `VARCHAR(255)`), and each **row** is one record (one customer, one order). The **schema** is that whole definition: table and column names, types and constraints. In PostgreSQL the word \"schema\" also means a namespace inside a database (such as `public`).",
        ),
        code('sql', `
          CREATE TABLE customers (
            id         BIGINT       PRIMARY KEY,
            name       VARCHAR(100) NOT NULL,
            phone      VARCHAR(20)  UNIQUE,
            city       VARCHAR(50)  DEFAULT 'Cairo',
            created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
          );

          INSERT INTO customers (id, name, phone, city)
          VALUES (1, 'Mona Adel', '01001234567', 'Cairo'),
                 (2, 'Karim Samy', '01112223334', 'Alexandria');

          SELECT id, name, city FROM customers;
        `, {
          title: t('أول جدول', 'A first table'),
          notes: [
            [1, 'الـ `CREATE TABLE` جزء من الـ DDL: بيعرّف الـ schema.', '`CREATE TABLE` is DDL: it defines the schema.'],
            [2, 'الـ `PRIMARY KEY` بيضمن إن كل row ليه هوية فريدة ومش NULL.', '`PRIMARY KEY` guarantees each row has a unique, non-null identity.'],
            [4, 'الـ `UNIQUE` معناها مفيش عميلين بنفس الرقم — الـ DBMS هو اللي بيمنع، مش الكود بتاعك.', '`UNIQUE` means no two customers share a phone — the DBMS enforces it, not your code.'],
            [5, 'الـ `DEFAULT` قيمة بتتحط لو ما بعتش العمود في الـ INSERT.', '`DEFAULT` is used when the INSERT omits the column.'],
          ],
          output: `
            +----+------------+------------+
            | id | name       | city       |
            +----+------------+------------+
            |  1 | Mona Adel  | Cairo      |
            |  2 | Karim Samy | Alexandria |
            +----+------------+------------+
            2 rows in set
          `,
        }),
        table(
          [t('المصطلح', 'Term'), t('في الـ SQL', 'In SQL'), t('في MongoDB', 'In MongoDB'), t('مثال', 'Example')],
          ['Database', 'database', 'database', 'shop'],
          [t('مجموعة سجلات', 'Collection of records'), 'table', 'collection', 'customers'],
          [t('سجل واحد', 'One record'), 'row', 'document', t('عميل واحد', 'one customer')],
          [t('خاصية', 'Attribute'), 'column', 'field', 'phone'],
          [t('التعريف', 'Definition'), t('Schema صارمة (schema-on-write)', 'Strict schema (schema-on-write)'), t('مرنة، اختياري validation', 'Flexible, optional validation'), '-'],
        ),
      ]),
      sec('relational-vs-nonrelational', t('Relational ولا Non-relational؟', 'Relational vs non-relational'), [
        p(
          "الـ **relational** databases (MySQL, PostgreSQL, SQL Server, Oracle) بتخزن الـ data في جداول مربوطة ببعض بـ keys، وبتستخدم SQL، وبتدي ضمانات ACID قوية. الـ **non-relational** أو NoSQL اسم شامل لعائلات مختلفة جدًا، كل واحدة متصممة لنوع access pattern معين.",
          "**Relational** databases (MySQL, PostgreSQL, SQL Server, Oracle) store data in tables linked by keys, use SQL, and provide strong ACID guarantees. **Non-relational** or NoSQL is an umbrella term for very different families, each designed for a particular access pattern.",
        ),
        table(
          [t('النوع', 'Type'), t('أمثلة', 'Examples'), t('شكل الـ data', 'Data shape'), t('أحسن استخدام', 'Best for')],
          ['Relational', 'PostgreSQL, MySQL', t('جداول + relations', 'Tables + relations'), t('فلوس، طلبات، أي حاجة محتاجة consistency و joins', 'Money, orders, anything needing consistency and joins')],
          ['Document', 'MongoDB, Firestore', t('JSON documents متداخلة', 'Nested JSON documents'), t('كتالوج منتجات، CMS، data شكلها بيتغير', 'Product catalogs, CMS, evolving data shapes')],
          ['Key-Value', 'Redis, DynamoDB', t('key ← value', 'key → value'), t('Cache، sessions، counters', 'Caching, sessions, counters')],
          ['Wide-column', 'Cassandra, ScyllaDB', t('rows بأعمدة متغيرة متقسمة بـ partition key', 'Rows with variable columns, partitioned by key'), t('كتابة ضخمة جدًا: logs، IoT', 'Massive write volume: logs, IoT')],
          ['Graph', 'Neo4j', t('nodes و edges', 'Nodes and edges'), t('علاقات معقدة: social network، recommendations', 'Deep relationships: social graphs, recommendations')],
        ),
        p(
          "الفرق الجوهري مش \"SQL قديم و NoSQL حديث\". الفرق في **مين بيضمن شكل الـ data**: في الـ relational الـ database هي اللي بتفرض الـ schema وقت الكتابة (schema-on-write). في MongoDB التطبيق هو المسؤول غالبًا (schema-on-read)، وده بيديك مرونة بس بيحط المسؤولية عليك. عشان كده Mongoose في Node بيضيف schemas فوق MongoDB، و Eloquent في Laravel بيعتمد على الـ schema اللي في MySQL.",
          "The real difference is not \"SQL is old, NoSQL is modern\". It is **who guarantees the shape of the data**: in relational systems the database enforces the schema at write time (schema-on-write). In MongoDB the application is usually responsible (schema-on-read), which gives flexibility but moves responsibility onto you. That is why Mongoose adds schemas on top of MongoDB in Node, while Eloquent in Laravel relies on the schema defined in MySQL.",
        ),
        info(
          "هتتعمق في الـ SQL في موديول [[sql]] وفي MongoDB في موديول [[mongodb]]، والاختيار بينهم بالتفصيل في [[db-design-choosing-database]].",
          "You will go deep into SQL in the [[sql]] module and MongoDB in the [[mongodb]] module; choosing between them is covered in [[db-design-choosing-database]].",
        ),
      ]),
      sec('orm-relation', t('الـ ORM والـ database: مين بيكلم مين؟', 'ORMs and the database: who talks to whom?'), [
        p(
          "في الشغل الحقيقي نادرًا ما بتكتب SQL خام. في Laravel بتستخدم **Eloquent**، وفي Node ممكن تستخدم **Mongoose** مع MongoDB أو Prisma/Sequelize مع SQL. بس خلي بالك: الـ ORM مش سحر، هو بيترجم كودك لـ queries. لو مش فاهم الـ query اللي اتولدت، مش هتعرف ليه الصفحة بطيئة.",
          "In real projects you rarely write raw SQL. In Laravel you use **Eloquent**; in Node you might use **Mongoose** with MongoDB or Prisma/Sequelize with SQL. But remember: an ORM is not magic — it translates your code into queries. If you do not understand the generated query, you will not know why a page is slow.",
        ),
        code('php', `
          // Laravel Eloquent
          $customers = Customer::where('city', 'Cairo')
              ->orderBy('created_at', 'desc')
              ->limit(10)
              ->get();
        `, {
          title: t('Eloquent', 'Eloquent'),
          notes: [[2, 'الـ `where` بيتحول لـ `WHERE city = ?` بـ parameter binding (حماية من SQL injection).', '`where` becomes `WHERE city = ?` with parameter binding (protects against SQL injection).']],
          output: `select * from "customers" where "city" = ? order by "created_at" desc limit 10   -- bindings: ['Cairo']`,
        }),
        code('javascript', `
          // Mongoose (MongoDB)
          const customers = await Customer.find({ city: 'Cairo' })
            .sort({ createdAt: -1 })
            .limit(10);
        `, {
          title: t('Mongoose', 'Mongoose'),
          output: `customers.find({ city: 'Cairo' }, { sort: { createdAt: -1 }, limit: 10 })`,
        }),
        tip(
          "اتعود تشغل query log وإنت بتطور: `DB::enableQueryLog()` أو Laravel Debugbar في Laravel، و `mongoose.set('debug', true)` في Mongoose. هتتفاجئ بعدد الـ queries اللي بتتبعت.",
          "Get used to enabling a query log in development: `DB::enableQueryLog()` or Laravel Debugbar in Laravel, and `mongoose.set('debug', true)` in Mongoose. You will be surprised how many queries are sent.",
        ),
      ]),
      sec('mistakes', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "إنك تختار MongoDB \"عشان مفيش schema\" وبعدين تكتشف إن الـ data بتاعتك كلها relations (users ← orders ← items ← products) ومحتاج transactions في كل حتة.",
          "Choosing MongoDB \"because there is no schema\", then discovering your data is all relations (users → orders → items → products) and you need transactions everywhere.",
        ),
        mistake(
          "إنك تخزن data مهمة في ملفات JSON على السيرفر. أول ما يبقى عندك 2 instances من التطبيق ورا load balancer، كل واحد هيشوف ملف مختلف.",
          "Storing important data in JSON files on the server. As soon as you run two app instances behind a load balancer, each one sees a different file.",
        ),
        best(
          "ابدأ بـ PostgreSQL أو MySQL كـ default لأي تطبيق business، وخلي الـ NoSQL قرار مبرر بـ access pattern واضح، مش موضة.",
          "Start with PostgreSQL or MySQL as the default for any business application, and make NoSQL a decision justified by a clear access pattern, not fashion.",
        ),
        best(
          "خلي الـ database هي خط الدفاع الأخير عن صحة الـ data: `NOT NULL` و `UNIQUE` و `FOREIGN KEY` و `CHECK` — حتى لو الكود بيعمل validation.",
          "Make the database the last line of defense for data correctness: `NOT NULL`, `UNIQUE`, `FOREIGN KEY` and `CHECK` — even if your code validates too.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('مين المسؤول عن اختيار طريقة تنفيذ الـ query (index ولا full scan)؟', 'Which component decides how to execute a query (index or full scan)?'),
        options: [t('الـ Parser', 'The parser'), t('الـ Optimizer', 'The optimizer'), t('الـ ORM', 'The ORM'), t('الـ WAL', 'The WAL')],
        answer: 1,
        explanation: t('الـ optimizer بيقارن تكلفة الـ plans المختلفة بناءً على statistics ويختار الأرخص.', 'The optimizer compares the cost of candidate plans using statistics and picks the cheapest.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه اللي بيضمن إن الـ data ما تضيعش لو السيرفر وقع بعد COMMIT؟', 'What guarantees committed data survives a server crash?'),
        options: [t('الـ Buffer pool', 'The buffer pool'), t('الـ Index', 'An index'), t('الـ Write-Ahead Log', 'The write-ahead log'), t('الـ Schema', 'The schema')],
        answer: 2,
        explanation: t('التعديل بيتكتب في الـ WAL ويتعمله flush على الـ disk قبل ما الـ COMMIT يرجع، وبعد الـ crash بيتعمل replay.', 'The change is appended to the WAL and flushed to disk before COMMIT returns; after a crash the log is replayed.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي نوع database مناسب أكتر لتخزين sessions و cache؟', 'Which database type best fits sessions and caching?'),
        options: [t('Graph', 'Graph'), t('Key-Value زي Redis', 'Key-value such as Redis'), t('Wide-column', 'Wide-column'), t('Relational', 'Relational')],
        answer: 1,
        explanation: t('الـ sessions بتتقري وتتكتب بالـ key بس، و Redis بيخزنها في الـ RAM بـ TTL.', 'Sessions are read and written by key only, and Redis keeps them in RAM with a TTL.'),
        difficulty: 'beginner',
      },
      {
        q: t('يعني إيه schema-on-write؟', 'What does schema-on-write mean?'),
        options: [
          t('الـ database بترفض أي data مش مطابقة للـ schema وقت الكتابة', 'The database rejects data that does not match the schema at write time'),
          t('الـ schema بتتكتب في ملف منفصل', 'The schema is written to a separate file'),
          t('التطبيق بيفسر الـ data وقت القراية', 'The application interprets data when reading'),
          t('مفيش schema خالص', 'There is no schema at all'),
        ],
        answer: 0,
        explanation: t('ده سلوك الـ relational databases؛ العكس (schema-on-read) هو الـ default في MongoDB.', 'That is the relational behavior; the opposite (schema-on-read) is MongoDB\'s default.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صنف الـ storage المناسب', 'Pick the right storage'),
        difficulty: 'beginner',
        requirements: [
          t('لكل حالة من دول اختار نوع database وبرر في سطر: (1) محفظة إلكترونية فيها تحويلات فلوس، (2) كتالوج منتجات كل category ليها attributes مختلفة، (3) عداد مشاهدات لكل فيديو، (4) "ناس ممكن تعرفهم" في social app.', 'For each case pick a database type and justify it in one line: (1) an e-wallet with money transfers, (2) a product catalog where each category has different attributes, (3) a per-video view counter, (4) "people you may know" in a social app.'),
        ],
        hints: [t('فكر في الـ access pattern والـ consistency المطلوبة.', 'Think about the access pattern and the consistency required.')],
        expected: t('4 اختيارات مع تبرير لكل واحد.', 'Four choices, each with a justification.'),
        solution: {
          lang: 'text',
          code: `1) E-wallet        -> Relational (PostgreSQL): ACID transactions, constraints (balance >= 0), auditing.
2) Product catalog -> Document (MongoDB) or PostgreSQL JSONB: per-category attributes vary per product.
3) View counter    -> Key-value (Redis INCR), flushed periodically to the main DB: very hot, simple increments.
4) Friend suggest. -> Graph (Neo4j) or precomputed tables: multi-hop traversals (friends of friends).`,
        },
        explanation: t('مفيش database واحدة أحسن في كل حاجة؛ الاختيار بيتبني على شكل الـ data وطريقة الوصول ليها والضمانات المطلوبة.', 'No single database is best at everything; the choice follows data shape, access pattern and required guarantees.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين database و DBMS؟', 'What is the difference between a database and a DBMS?'),
        a: t('الـ database هي الـ data نفسها المنظمة؛ الـ DBMS هو الـ software اللي بيديرها: بيعمل parsing و optimization للـ queries، بيدير الـ concurrency بالـ locks/MVCC، بيضمن الـ durability بالـ WAL، وبيطبق الـ constraints والصلاحيات.', 'The database is the organized data itself; the DBMS is the software managing it: it parses and optimizes queries, manages concurrency with locks/MVCC, guarantees durability with a WAL, and enforces constraints and permissions.'),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('يعني إيه Write-Ahead Logging؟', 'What is write-ahead logging?')],
        mistakes: [t('إنك تقول MySQL هي الـ database — MySQL هو الـ DBMS.', 'Saying MySQL is the database — MySQL is the DBMS.')],
      },
      {
        q: t('إمتى تختار NoSQL بدل relational؟', 'When would you choose NoSQL over relational?'),
        a: t('لما الـ access pattern يبرر: data شكلها متغير ومتداخل بتتقري كوحدة واحدة (document)، أو قراءة/كتابة بالـ key بس بسرعة عالية (key-value)، أو حجم كتابة ضخم موزع (wide-column)، أو traversals للعلاقات (graph). لو محتاج joins كتير و transactions على أكتر من entity، الـ relational غالبًا أحسن.', 'When the access pattern justifies it: variably shaped nested data read as a unit (document), key-only reads/writes at high speed (key-value), massive distributed write volume (wide-column), or relationship traversals (graph). If you need many joins and multi-entity transactions, relational is usually better.'),
        level: 'junior',
        kind: 'scenario',
        followUps: [t('PostgreSQL JSONB بيغير الإجابة دي إزاي؟', 'How does PostgreSQL JSONB change this answer?')],
        mistakes: [t('"NoSQL أسرع" كإجابة عامة من غير سياق.', 'Answering "NoSQL is faster" without context.')],
      },
    ],
    related: ['db-basics-keys-relationships', 'db-design-choosing-database', 'sql', 'mongodb'],
    realWorld: [
      t('أي تطبيق Laravel أو Express بيبدأ بـ connection لـ DBMS (MySQL/PostgreSQL/MongoDB) في ملف `.env`.', 'Every Laravel or Express app starts with a DBMS connection (MySQL/PostgreSQL/MongoDB) configured in `.env`.'),
      t('تطبيقات الدفع زي فوري و فودافون كاش بتعتمد على relational databases عشان ضمانات ACID.', 'Payment apps rely on relational databases for ACID guarantees.'),
      t('أغلب الشركات بتستخدم أكتر من نوع: PostgreSQL للطلبات، Redis للـ cache، Elasticsearch للبحث.', 'Most companies use several types: PostgreSQL for orders, Redis for caching, Elasticsearch for search.'),
    ],
  },

  // ───────────────────────────────────────────── 2
  {
    id: 'db-basics-keys-relationships',
    title: t('الـ Keys والـ Relationships', 'Keys and Relationships'),
    summary: t(
      'Primary keys و foreign keys وأنواع العلاقات 1-1 و 1-N و M-N وإزاي بتتنفذ فعلًا في الجداول.',
      'Primary keys, foreign keys and 1-1, 1-N and M-N relationships, and how they are physically implemented in tables.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    prerequisites: ['db-basics-what-is-a-database'],
    objectives: [
      t('تختار primary key مناسب (natural ولا surrogate، INT ولا UUID)', 'Choose an appropriate primary key (natural vs surrogate, INT vs UUID)'),
      t('تفهم الـ foreign key وسلوك ON DELETE', 'Understand foreign keys and ON DELETE behavior'),
      t('تنفذ علاقات 1-1 و 1-N و M-N بجداول حقيقية', 'Implement 1-1, 1-N and M-N relationships with real tables'),
      t('تربط ده بـ Eloquent relationships', 'Map this to Eloquent relationships'),
    ],
    sections: [
      sec('primary-keys', t('الـ Primary Key', 'Primary keys'), [
        p(
          "الـ **primary key** هو العمود (أو مجموعة الأعمدة) اللي بيحدد كل row بشكل فريد. شروطه: **unique** و **NOT NULL** و (يُفضل) **ما يتغيرش أبدًا**. الـ DBMS بيعمل عليه index تلقائي. في InnoDB (MySQL) الـ primary key هو كمان **clustered index**: الـ rows نفسها متخزنة مترتبة بيه على الـ disk.",
          "A **primary key** is the column (or set of columns) that uniquely identifies each row. Requirements: **unique**, **NOT NULL** and (ideally) **never changes**. The DBMS indexes it automatically. In InnoDB (MySQL) the primary key is also the **clustered index**: the rows themselves are stored on disk ordered by it.",
        ),
        table(
          [t('النوع', 'Type'), t('مثال', 'Example'), t('مميزات', 'Pros'), t('عيوب', 'Cons')],
          [t('Natural key', 'Natural key'), t('الرقم القومي، الإيميل', 'National ID, email'), t('معناه business حقيقي', 'Real business meaning'), t('ممكن يتغير (إيميل) أو يتسرب (data حساسة)', 'May change (email) or leak sensitive data')],
          [t('Surrogate auto-increment', 'Surrogate auto-increment'), '1, 2, 3...', t('صغير (8 bytes)، مترتب، insert سريع', 'Small (8 bytes), ordered, fast inserts'), t('بيكشف عدد الـ records، صعب في الـ distributed', 'Reveals record counts, awkward in distributed systems')],
          ['UUID v4', 'f47ac10b-58cc-...', t('ينفع يتولد في التطبيق، مش قابل للتخمين', 'Generated client-side, unguessable'), t('16 byte، عشوائي → page splits في الـ clustered index', '16 bytes, random → page splits in a clustered index')],
          ['UUID v7 / ULID', '018f3a2c-...', t('فريد عالميًا وكمان مترتب بالوقت', 'Globally unique and time-ordered'), t('أكبر من INT', 'Larger than INT')],
        ),
        best(
          "استخدم surrogate key (`BIGINT` auto-increment أو UUIDv7) كـ primary key، وحط `UNIQUE` constraint على الـ natural key (زي الإيميل). كده تقدر تغير الإيميل من غير ما تكسر كل الـ foreign keys.",
          "Use a surrogate key (`BIGINT` auto-increment or UUIDv7) as the primary key, and put a `UNIQUE` constraint on the natural key (such as email). That way you can change an email without breaking every foreign key.",
        ),
      ]),
      sec('foreign-keys', t('الـ Foreign Key', 'Foreign keys'), [
        p(
          "الـ **foreign key** هو عمود في جدول بيشاور على الـ primary key في جدول تاني. الأهم إنه **constraint**: الـ DBMS بيرفض أي order بـ `customer_id` مش موجود. ده اسمه **referential integrity**. من غيره هيبقى عندك \"orphan rows\" — طلبات لعملاء اتمسحوا.",
          "A **foreign key** is a column in one table that points to the primary key of another. Crucially it is a **constraint**: the DBMS rejects any order whose `customer_id` does not exist. This is **referential integrity**. Without it you get \"orphan rows\" — orders belonging to deleted customers.",
        ),
        code('sql', `
          CREATE TABLE orders (
            id          BIGINT PRIMARY KEY,
            customer_id BIGINT NOT NULL,
            total       DECIMAL(10,2) NOT NULL,
            CONSTRAINT fk_orders_customer
              FOREIGN KEY (customer_id) REFERENCES customers(id)
              ON DELETE RESTRICT
          );

          INSERT INTO orders (id, customer_id, total) VALUES (10, 99, 250.00);
        `, {
          notes: [
            [3, 'الـ FK نفسه عمود عادي؛ الـ constraint هو اللي بيديله المعنى.', 'The FK is an ordinary column; the constraint gives it meaning.'],
            ['5-7', 'الـ `ON DELETE RESTRICT`: ممنوع تمسح عميل عنده طلبات.', '`ON DELETE RESTRICT`: you cannot delete a customer who has orders.'],
            [10, 'مفيش عميل رقم 99 فالـ insert هيترفض.', 'There is no customer 99, so the insert is rejected.'],
          ],
          output: `ERROR 1452 (23000): Cannot add or update a child row: a foreign key constraint fails
          (shop.orders, CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers (id))`,
        }),
        table(
          [t('الخيار', 'Option'), t('لما الـ parent يتمسح', 'When the parent is deleted'), t('استخدامه', 'Use it for')],
          ['RESTRICT / NO ACTION', t('المسح يترفض', 'Delete is rejected'), t('طلبات، فواتير، أي حاجة مالية', 'Orders, invoices, anything financial')],
          ['CASCADE', t('الـ children يتمسحوا معاه', 'Children are deleted too'), t('order_items لما الـ order يتمسح، صور المنتج', 'order_items of a deleted order, product images')],
          ['SET NULL', t('الـ FK يبقى NULL', 'FK becomes NULL'), t('مقالات لكاتب مشي (الـ post يفضل)', 'Posts whose author left (keep the post)')],
        ),
        warn(
          "الـ `ON DELETE CASCADE` قوي وخطير: مسح user واحد ممكن يمسح آلاف الـ rows في سلسلة جداول. استخدمه بس للـ children اللي ملهاش معنى من غير الـ parent.",
          "`ON DELETE CASCADE` is powerful and dangerous: deleting one user can delete thousands of rows across a chain of tables. Use it only for children that are meaningless without the parent.",
        ),
      ]),
      sec('relationship-types', t('أنواع العلاقات', 'Relationship types'), [
        h('One-to-One (1-1)', 'One-to-One (1-1)'),
        p(
          "كل user ليه profile واحد بالظبط. بتتنفذ بـ FK عليه `UNIQUE` في الجدول التاني. بنفصلها لما الـ profile فيه أعمدة كتير مش محتاجينها في كل query، أو data حساسة محتاجة صلاحيات مختلفة.",
          "Each user has exactly one profile. Implemented with a `UNIQUE` FK in the second table. We split it when the profile has many columns not needed in every query, or sensitive data needing different permissions.",
        ),
        h('One-to-Many (1-N)', 'One-to-Many (1-N)'),
        p(
          "عميل واحد ليه طلبات كتير. الـ FK دايمًا بيتحط في جدول الـ \"many\" (`orders.customer_id`) — مستحيل تحط list من الـ order ids في عمود في customers، ده هيكسر الـ 1NF زي ما هنشوف في [[db-basics-normalization]].",
          "One customer has many orders. The FK always lives on the \"many\" side (`orders.customer_id`) — you cannot store a list of order ids in a customers column; that breaks 1NF, as we will see in [[db-basics-normalization]].",
        ),
        h('Many-to-Many (M-N)', 'Many-to-Many (M-N)'),
        p(
          "طالب بيدرس كورسات كتير، وكل كورس فيه طلاب كتير. مفيش مكان تحط فيه FK واحد، فبتعمل **junction table** (أو pivot) فيها FK للاتنين. الجدول ده كمان مكان طبيعي لـ attributes العلاقة نفسها (تاريخ التسجيل، الدرجة).",
          "A student takes many courses, and each course has many students. There is no single place for one FK, so you create a **junction table** (pivot) holding FKs to both. That table is also the natural home for attributes of the relationship itself (enrollment date, grade).",
        ),
        diagram(`
          erDiagram
            USERS ||--|| PROFILES : "has one"
            USERS ||--o{ ORDERS : "places"
            STUDENTS ||--o{ ENROLLMENTS : "has"
            COURSES ||--o{ ENROLLMENTS : "has"
            USERS {
              bigint id PK
              varchar email UK
            }
            PROFILES {
              bigint id PK
              bigint user_id FK "UNIQUE"
              text bio
            }
            ORDERS {
              bigint id PK
              bigint user_id FK
              decimal total
            }
            STUDENTS {
              bigint id PK
              varchar name
            }
            COURSES {
              bigint id PK
              varchar title
            }
            ENROLLMENTS {
              bigint student_id PK,FK
              bigint course_id PK,FK
              date enrolled_at
              smallint grade
            }
        `, t('العلاقات التلاتة في ER diagram (crow\'s foot notation)', 'The three relationship types in an ER diagram (crow\'s foot notation)')),
        code('sql', `
          CREATE TABLE enrollments (
            student_id  BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
            course_id   BIGINT NOT NULL REFERENCES courses(id)  ON DELETE CASCADE,
            enrolled_at DATE   NOT NULL DEFAULT CURRENT_DATE,
            grade       SMALLINT CHECK (grade BETWEEN 0 AND 100),
            PRIMARY KEY (student_id, course_id)
          );

          SELECT s.name, c.title, e.grade
          FROM enrollments e
          JOIN students s ON s.id = e.student_id
          JOIN courses  c ON c.id = e.course_id
          ORDER BY s.name;
        `, {
          title: t('Junction table لعلاقة M-N', 'Junction table for an M-N relationship'),
          notes: [
            ['2-3', 'كل row بيربط طالب بكورس؛ الـ CASCADE هنا منطقي لأن التسجيل ملوش معنى من غير الطالب.', 'Each row links a student to a course; CASCADE makes sense because an enrollment means nothing without the student.'],
            [6, 'الـ composite primary key بيمنع إن نفس الطالب يتسجل في نفس الكورس مرتين.', 'The composite primary key prevents enrolling the same student in the same course twice.'],
          ],
          output: `
             name  |    title     | grade
            -------+--------------+-------
             Ahmed | Databases    |    91
             Ahmed | Laravel      |    78
             Sara  | Databases    |    85
            (3 rows)
          `,
        }),
      ]),
      sec('eloquent', t('العلاقات في Eloquent و Mongoose', 'Relationships in Eloquent and Mongoose'), [
        p(
          "الـ relationships في Eloquent هي مجرد تسمية للـ FKs اللي إنت عاملها: `hasOne`/`belongsTo` للـ 1-1، `hasMany`/`belongsTo` للـ 1-N، و `belongsToMany` للـ M-N (وبيدور على pivot table اسمها `course_student` بالترتيب الأبجدي). Eloquent مش بيعمل FK constraints لوحده — الـ migration هي اللي بتعملها بـ `foreignId()->constrained()`.",
          "Eloquent relationships are just names for the FKs you created: `hasOne`/`belongsTo` for 1-1, `hasMany`/`belongsTo` for 1-N, and `belongsToMany` for M-N (it looks for a pivot table named `course_student` in alphabetical order). Eloquent does not create FK constraints itself — the migration does, via `foreignId()->constrained()`.",
        ),
        code('php', `
          class Student extends Model {
              public function courses() {
                  return $this->belongsToMany(Course::class, 'enrollments')
                              ->withPivot('grade', 'enrolled_at');
              }
          }

          $student->courses;  // lazy load
        `, {
          notes: [[3, 'بنحدد اسم الـ pivot table لأننا مش ماشيين على الـ convention.', 'We pass the pivot table name because we are not following the naming convention.']],
          output: `select courses.*, enrollments.student_id as pivot_student_id, enrollments.course_id as pivot_course_id,
                 enrollments.grade as pivot_grade, enrollments.enrolled_at as pivot_enrolled_at
          from courses inner join enrollments on courses.id = enrollments.course_id
          where enrollments.student_id = ?`,
        }),
        p(
          "في MongoDB مفيش FK constraints خالص. الـ `ref` في Mongoose و `populate()` مجرد query تانية بتجيب الـ documents بالـ `_id` — الـ database مش هتمنعك تحط `_id` لـ document مش موجود. ده فرق جوهري هتشوفه في [[mongodb-data-modeling]].",
          "MongoDB has no FK constraints at all. Mongoose's `ref` and `populate()` are just a second query fetching documents by `_id` — the database will not stop you from storing the `_id` of a non-existent document. This is a fundamental difference you will see in [[mongodb-data-modeling]].",
        ),
      ]),
      sec('mistakes', t('أخطاء وأفضل ممارسات', 'Mistakes and best practices'), [
        mistake(
          "تخزين IDs كـ comma-separated string: `tags = '3,7,12'`. مش هتعرف تعمل join، ولا FK، ولا index، و `LIKE '%7%'` هيجيب 17 و 70 كمان.",
          "Storing IDs as a comma-separated string: `tags = '3,7,12'`. No joins, no FK, no index, and `LIKE '%7%'` also matches 17 and 70.",
        ),
        mistake(
          "إنك تنسى index على عمود الـ FK. PostgreSQL مش بيعمل index تلقائي على الـ FK (MySQL InnoDB بيعمل)، فـ `WHERE customer_id = ?` والـ cascading deletes هيبقوا full scan.",
          "Forgetting an index on the FK column. PostgreSQL does not auto-index FKs (MySQL InnoDB does), so `WHERE customer_id = ?` and cascading deletes become full scans.",
        ),
        best(
          "سمي الـ FKs بشكل ثابت `<table_singular>_id` (`customer_id`)، ده اللي Eloquent متوقعه، وبيخلي الـ schema مقروءة.",
          "Name FKs consistently as `<singular_table>_id` (`customer_id`); this is what Eloquent expects and keeps the schema readable.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('في علاقة 1-N بين customers و orders، الـ FK بيتحط فين؟', 'In a 1-N customers/orders relationship, where does the FK go?'),
        options: [t('في customers', 'In customers'), t('في orders', 'In orders'), t('في جدول ثالث', 'In a third table'), t('في الاتنين', 'In both')],
        answer: 1,
        explanation: t('الـ FK دايمًا في جانب الـ many، كل order بيشاور على عميل واحد.', 'The FK always lives on the many side; each order points to one customer.'),
        difficulty: 'beginner',
      },
      {
        q: t('إزاي تنفذ علاقة 1-1 بين users و profiles؟', 'How do you implement a 1-1 users/profiles relationship?'),
        options: [t('FK في profiles عليه UNIQUE', 'A UNIQUE FK in profiles'), t('Junction table', 'A junction table'), t('عمود JSON', 'A JSON column'), t('FK من غير UNIQUE', 'An FK without UNIQUE')],
        answer: 0,
        explanation: t('من غير UNIQUE هتبقى 1-N لأن أكتر من profile ممكن يشاور على نفس الـ user.', 'Without UNIQUE it becomes 1-N because several profiles could point to the same user.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه UUIDv4 كـ primary key ممكن يبطء الـ inserts في InnoDB؟', 'Why can UUIDv4 primary keys slow inserts in InnoDB?'),
        options: [t('لأنه string', 'Because it is a string'), t('لأنه عشوائي فبيتحط في نص الـ clustered index ويعمل page splits', 'Because it is random, so inserts land mid-index causing page splits'), t('لأنه مش unique', 'Because it is not unique'), t('مش بيبطء', 'It does not')],
        answer: 1,
        explanation: t('الـ rows مترتبة بالـ PK؛ القيم العشوائية بتتكتب في أماكن متفرقة بدل آخر الـ index. UUIDv7 بيحل ده لأنه مترتب بالوقت.', 'Rows are ordered by PK; random values land in scattered pages instead of the end of the index. UUIDv7 fixes this because it is time-ordered.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('صمم علاقات مكتبة', 'Design library relationships'),
        difficulty: 'beginner',
        requirements: [
          t('عندك books و authors (الكتاب ممكن يكون ليه أكتر من مؤلف) و members و loans (العضو بيستعير نسخة من كتاب وليها تاريخ إرجاع).', 'You have books, authors (a book may have several authors), members and loans (a member borrows a book with a due date).'),
          t('اكتب الـ CREATE TABLE بالـ PKs والـ FKs والـ ON DELETE المناسب.', 'Write CREATE TABLE statements with PKs, FKs and appropriate ON DELETE behavior.'),
        ],
        hints: [t('books و authors علاقة M-N. الـ loan نفسه entity ليه attributes.', 'books/authors is M-N. A loan is itself an entity with attributes.')],
        expected: t('5 جداول: authors, books, book_authors, members, loans.', 'Five tables: authors, books, book_authors, members, loans.'),
        solution: {
          lang: 'sql',
          code: `CREATE TABLE authors (id BIGINT PRIMARY KEY, name VARCHAR(100) NOT NULL);
CREATE TABLE books   (id BIGINT PRIMARY KEY, title VARCHAR(200) NOT NULL, isbn VARCHAR(13) UNIQUE);
CREATE TABLE book_authors (
  book_id   BIGINT REFERENCES books(id)   ON DELETE CASCADE,
  author_id BIGINT REFERENCES authors(id) ON DELETE RESTRICT,
  PRIMARY KEY (book_id, author_id)
);
CREATE TABLE members (id BIGINT PRIMARY KEY, name VARCHAR(100) NOT NULL, phone VARCHAR(20) UNIQUE);
CREATE TABLE loans (
  id          BIGINT PRIMARY KEY,
  book_id     BIGINT NOT NULL REFERENCES books(id)   ON DELETE RESTRICT,
  member_id   BIGINT NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
  borrowed_at DATE NOT NULL DEFAULT CURRENT_DATE,
  due_at      DATE NOT NULL,
  returned_at DATE,
  CHECK (due_at > borrowed_at)
);
CREATE INDEX idx_loans_member ON loans(member_id);`,
        },
        explanation: t('الـ loans مش junction بسيط لأن نفس العضو ممكن يستعير نفس الكتاب أكتر من مرة، فليه id خاص بيه. RESTRICT على الـ loans عشان التاريخ ما يضيعش.', 'loans is not a plain junction because a member can borrow the same book many times, so it gets its own id. RESTRICT on loans preserves history.'),
      },
    ],
    interview: [
      {
        q: t('Natural key ولا surrogate key؟', 'Natural key or surrogate key?'),
        a: t('غالبًا surrogate كـ PK لأنه ثابت وصغير وما بيتأثرش بتغيير الـ business rules، مع UNIQUE constraint على الـ natural key. الـ natural key ينفع لو مضمون إنه ثابت للأبد زي ISO country code.', 'Usually a surrogate PK because it is stable, small and unaffected by business-rule changes, with a UNIQUE constraint on the natural key. A natural key is fine if it is guaranteed stable forever, like an ISO country code.'),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إمتى تستخدم UUID بدل auto-increment؟', 'When would you use a UUID instead of auto-increment?')],
        mistakes: [t('استخدام الإيميل كـ PK ثم الاضطرار لتحديث كل الـ FKs لما المستخدم يغيره.', 'Using email as the PK and then having to update every FK when it changes.')],
      },
      {
        q: t('ليه ممكن فريق يقرر ما يستخدمش FK constraints؟ وإيه رأيك؟', 'Why might a team skip FK constraints, and what do you think?'),
        a: t('بعض الشركات الكبيرة (مع sharding أو online schema change tools زي gh-ost) بتشيلها عشان الـ FKs ما بتشتغلش عبر shards وبتعقد الـ migrations وبتزود locking. التمن إن الـ integrity بقت مسؤولية التطبيق وبتحتاج jobs تنضف الـ orphans. لأغلب التطبيقات، خلي الـ FKs.', 'Some large companies (with sharding or online schema change tools like gh-ost) drop them because FKs do not work across shards, complicate migrations and add locking. The price is that integrity becomes the application\'s job and needs orphan-cleanup jobs. For most applications, keep FKs.'),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إزاي تكتشف orphan rows؟', 'How would you detect orphan rows?')],
      },
    ],
    related: ['db-basics-er-design', 'sql-ddl-constraints', 'mongodb-data-modeling', 'laravel'],
    realWorld: [
      t('Laravel migrations: `$table->foreignId(\'user_id\')->constrained()->cascadeOnDelete();`.', 'Laravel migrations: `$table->foreignId(\'user_id\')->constrained()->cascadeOnDelete();`.'),
      t('جداول الـ pivot زي `role_user` في أنظمة الصلاحيات.', 'Pivot tables such as `role_user` in permission systems.'),
      t('الـ public IDs في الـ URLs بتبقى UUID/ULID عشان ما تكشفش عدد العملاء.', 'Public IDs in URLs are UUIDs/ULIDs so they do not reveal customer counts.'),
    ],
  },

  // ───────────────────────────────────────────── 3
  {
    id: 'db-basics-er-design',
    title: t('تصميم قاعدة البيانات و ER Diagrams', 'Database Design and ER Diagrams'),
    summary: t(
      'إزاي تحول requirements مكتوبة لـ entities وعلاقات و ER diagram ثم لجداول حقيقية، خطوة بخطوة.',
      'How to turn written requirements into entities, relationships, an ER diagram and finally real tables, step by step.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    prerequisites: ['db-basics-keys-relationships'],
    objectives: [
      t('تستخرج entities و attributes من requirements', 'Extract entities and attributes from requirements'),
      t('تحدد الـ cardinality لكل علاقة', 'Determine the cardinality of each relationship'),
      t('ترسم ER diagram بـ crow\'s foot notation وتقراه', 'Draw and read ER diagrams in crow\'s foot notation'),
      t('تحول الـ ER diagram لـ schema', 'Translate an ER diagram into a schema'),
    ],
    sections: [
      sec('process', t('خطوات التصميم', 'The design process'), [
        p(
          "تصميم الـ database مش إنك تفتح phpMyAdmin وتبدأ تعمل جداول. هو عملية: تفهم الـ business، تطلع الـ **entities** (الأسماء المهمة)، الـ **attributes** (خصائصها)، والـ **relationships** (الأفعال اللي بتربطهم)، وبعدين تحولهم لجداول وتعمل normalization.",
          "Database design is not opening phpMyAdmin and creating tables. It is a process: understand the business, extract **entities** (the important nouns), their **attributes** (properties) and **relationships** (the verbs linking them), then turn them into tables and normalize.",
        ),
        diagram(
          t(
            `flowchart TD
              A["Requirements - كلام الـ client"] --> B["Entities - الأسماء"]
              B --> C["Attributes + Keys"]
              C --> D["Relationships + Cardinality"]
              D --> E["ER Diagram"]
              E --> F["Tables - DDL"]
              F --> G["Normalization لحد 3NF"]
              G --> H["Access patterns - indexes و denormalization محسوبة"]
              H -->|"مراجعة"| A`,
            `flowchart TD
              A["Requirements - what the client says"] --> B["Entities - the nouns"]
              B --> C["Attributes + Keys"]
              C --> D["Relationships + Cardinality"]
              D --> E["ER Diagram"]
              E --> F["Tables - DDL"]
              F --> G["Normalize to 3NF"]
              G --> H["Access patterns - indexes and deliberate denormalization"]
              H -->|"review"| A`,
          ),
        ),
      ]),
      sec('example-requirements', t('مثال: تطبيق توصيل أكل', 'Example: a food delivery app'), [
        p(
          "الـ requirements: \"العميل بيطلب من مطعم. المطعم ليه منيو فيها أصناف وكل صنف ليه سعر. الطلب فيه كذا صنف بكميات. كل طلب بيتوصل بـ delivery واحد. العميل ممكن يكون عنده أكتر من عنوان، والطلب بيروح لعنوان منهم. العميل يقدر يقيم الطلب.\"",
          "Requirements: \"A customer orders from a restaurant. The restaurant has a menu of items, each with a price. An order contains several items with quantities. Each order is delivered by one courier. A customer can have several addresses, and an order goes to one of them. The customer can rate the order.\"",
        ),
        table(
          [t('Entity', 'Entity'), t('Attributes', 'Attributes'), t('ملاحظات', 'Notes')],
          ['Customer', 'id, name, phone (UK), created_at', '-'],
          ['Address', 'id, customer_id, label, street, area, lat, lng', t('1-N مع Customer', '1-N with Customer')],
          ['Restaurant', 'id, name, area, is_open', '-'],
          ['MenuItem', 'id, restaurant_id, name, price, is_available', t('1-N مع Restaurant', '1-N with Restaurant')],
          ['Order', 'id, customer_id, restaurant_id, address_id, courier_id, status, total, created_at', t('الكيان المركزي', 'The central entity')],
          ['OrderItem', 'order_id, menu_item_id, quantity, unit_price', t('بيحل M-N بين Order و MenuItem', 'Resolves M-N between Order and MenuItem')],
          ['Courier', 'id, name, phone, vehicle', '-'],
          ['Rating', 'order_id (PK, FK), stars, comment', t('1-1 مع Order', '1-1 with Order')],
        ),
        tip(
          "لاحظ `unit_price` في `OrderItem`: ده **snapshot** لسعر الصنف وقت الطلب. لو المطعم غير السعر بكرة، الفواتير القديمة لازم تفضل زي ما هي. ده مش duplication غلط — ده data تاريخية مختلفة.",
          "Note `unit_price` in `OrderItem`: it is a **snapshot** of the price at order time. If the restaurant changes the price tomorrow, old invoices must stay unchanged. This is not bad duplication — it is different, historical data.",
        ),
      ]),
      sec('er-diagram', t('الـ ER Diagram', 'The ER diagram'), [
        p(
          "في crow's foot notation: `||` يعني \"واحد بالظبط\"، `o|` يعني \"صفر أو واحد\"، `|{` يعني \"واحد أو أكتر\"، و `o{` يعني \"صفر أو أكتر\". اقرا العلاقة من الناحيتين: \"العميل يقدر يعمل صفر أو أكتر طلب، وكل طلب لعميل واحد بالظبط\".",
          "In crow's foot notation: `||` means \"exactly one\", `o|` \"zero or one\", `|{` \"one or more\", and `o{` \"zero or more\". Read each relationship in both directions: \"a customer places zero or more orders; each order belongs to exactly one customer\".",
        ),
        diagram(`
          erDiagram
            CUSTOMER ||--o{ ADDRESS : "has"
            CUSTOMER ||--o{ ORDER : "places"
            RESTAURANT ||--o{ MENU_ITEM : "offers"
            RESTAURANT ||--o{ ORDER : "receives"
            ADDRESS ||--o{ ORDER : "delivered to"
            COURIER |o--o{ ORDER : "delivers"
            ORDER ||--|{ ORDER_ITEM : "contains"
            MENU_ITEM ||--o{ ORDER_ITEM : "appears in"
            ORDER ||--o| RATING : "rated by"
            CUSTOMER {
              bigint id PK
              varchar name
              varchar phone UK
            }
            ADDRESS {
              bigint id PK
              bigint customer_id FK
              varchar label
              varchar area
            }
            RESTAURANT {
              bigint id PK
              varchar name
              boolean is_open
            }
            MENU_ITEM {
              bigint id PK
              bigint restaurant_id FK
              varchar name
              decimal price
            }
            ORDER {
              bigint id PK
              bigint customer_id FK
              bigint restaurant_id FK
              bigint address_id FK
              bigint courier_id FK "nullable"
              varchar status
              decimal total
            }
            ORDER_ITEM {
              bigint order_id PK,FK
              bigint menu_item_id PK,FK
              int quantity
              decimal unit_price
            }
            COURIER {
              bigint id PK
              varchar name
            }
            RATING {
              bigint order_id PK,FK
              smallint stars
              text comment
            }
        `, t('ER diagram لتطبيق توصيل أكل', 'ER diagram for a food delivery app')),
        p(
          "لاحظ `COURIER |o--o{ ORDER`: الطلب ممكن يكون لسه ما اتعينلوش delivery (`courier_id` nullable). و `ORDER ||--|{ ORDER_ITEM`: مفيش طلب فاضي — لازم صنف واحد على الأقل (القاعدة دي بتتطبق في التطبيق أو بـ trigger، الـ FK لوحده مش بيقدر يضمنها).",
          "Note `COURIER |o--o{ ORDER`: an order may not have a courier yet (`courier_id` nullable). And `ORDER ||--|{ ORDER_ITEM`: no empty orders — at least one item (this rule is enforced in the application or with a trigger; an FK alone cannot guarantee it).",
        ),
      ]),
      sec('to-tables', t('من الـ Diagram للـ DDL', 'From diagram to DDL'), [
        code('sql', `
          CREATE TABLE orders (
            id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            customer_id   BIGINT NOT NULL REFERENCES customers(id),
            restaurant_id BIGINT NOT NULL REFERENCES restaurants(id),
            address_id    BIGINT NOT NULL REFERENCES addresses(id),
            courier_id    BIGINT REFERENCES couriers(id),
            status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending','accepted','on_the_way','delivered','cancelled')),
            total         DECIMAL(10,2) NOT NULL CHECK (total >= 0),
            created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
          );

          CREATE TABLE order_items (
            order_id     BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
            menu_item_id BIGINT NOT NULL REFERENCES menu_items(id),
            quantity     INT NOT NULL CHECK (quantity > 0),
            unit_price   DECIMAL(10,2) NOT NULL,
            PRIMARY KEY (order_id, menu_item_id)
          );

          CREATE INDEX idx_orders_customer_created ON orders (customer_id, created_at DESC);
        `, {
          title: t('PostgreSQL DDL', 'PostgreSQL DDL'),
          notes: [
            [2, 'الـ `GENERATED ALWAYS AS IDENTITY` هو الطريقة الـ standard الحديثة في PostgreSQL بدل `SERIAL`.', '`GENERATED ALWAYS AS IDENTITY` is the modern standard PostgreSQL approach instead of `SERIAL`.'],
            [6, 'من غير `NOT NULL` عشان الـ courier اختياري — ده ترجمة `|o` في الـ diagram.', 'No `NOT NULL` because the courier is optional — the translation of `|o` in the diagram.'],
            ['7-8', 'الـ `CHECK` بيحمي من status غلط حتى لو حد كتب SQL بإيده.', '`CHECK` guards against invalid statuses even if someone writes SQL by hand.'],
            [21, 'الـ index ده متصمم للـ access pattern \"آخر طلبات العميل\".', 'This index is designed for the \"customer\'s latest orders\" access pattern.'],
          ],
        }),
        best(
          "صمم للـ access patterns: اكتب أهم 5–10 queries التطبيق هيعملها (صفحة \"طلباتي\"، dashboard المطعم) قبل ما تقفل التصميم، واتأكد إن كل واحدة ليها index مناسب.",
          "Design for access patterns: write down the 5–10 most important queries (the \"my orders\" page, the restaurant dashboard) before finalizing the design, and make sure each has a suitable index.",
        ),
        mistake(
          "إنك تعمل جدول واحد ضخم `orders` فيه `item1_name, item1_qty, item2_name, ...`. أول ما حد يطلب 6 أصناف التصميم يقع.",
          "Building one huge `orders` table with `item1_name, item1_qty, item2_name, ...`. The design collapses the moment someone orders six items.",
        ),
        mistake(
          "إنك تحسب الـ `total` ومش تخزنه أبدًا، أو تخزنه ومش تعرف تحسبه. في الطلبات المالية خزن الـ total كـ snapshot، واعمل reconciliation job تتأكد إنه = مجموع الـ items.",
          "Never storing `total`, or storing it with no way to recompute it. For financial orders store the total as a snapshot and run a reconciliation job checking it equals the sum of items.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`|o--o{` بين COURIER و ORDER معناها إيه؟', 'What does `|o--o{` between COURIER and ORDER mean?'),
        options: [
          t('كل طلب ليه صفر أو delivery واحد، والـ delivery ليه صفر أو أكتر طلب', 'Each order has zero or one courier; a courier has zero or more orders'),
          t('كل طلب لازم يكون ليه delivery', 'Every order must have a courier'),
          t('علاقة M-N', 'An M-N relationship'),
          t('علاقة 1-1', 'A 1-1 relationship'),
        ],
        answer: 0,
        explanation: t('الـ `o|` من ناحية الـ courier معناها اختياري، و `o{` من ناحية الطلبات معناها صفر أو أكتر.', '`o|` on the courier side means optional; `o{` on the order side means zero or more.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه بنخزن `unit_price` في order_items مع إنه موجود في menu_items؟', 'Why store `unit_price` in order_items when it exists in menu_items?'),
        options: [t('للسرعة بس', 'Only for speed'), t('عشان السعر وقت الطلب ما يتغيرش لو المنيو اتغير', 'So the price at order time survives menu price changes'), t('غلطة تصميم', 'It is a design mistake'), t('عشان الـ FK', 'Because of the FK')],
        answer: 1,
        explanation: t('ده snapshot تاريخي؛ معناه مختلف عن السعر الحالي.', 'It is a historical snapshot with a different meaning from the current price.'),
        difficulty: 'beginner',
      },
      {
        q: t('علاقة M-N في الـ ER diagram بتتحول لإيه في الجداول؟', 'What does an M-N relationship become in tables?'),
        options: [t('FK في الجدولين', 'An FK in both tables'), t('Junction table', 'A junction table'), t('عمود array', 'An array column'), t('جدول واحد', 'One merged table')],
        answer: 1,
        explanation: t('الـ junction table فيها FK لكل طرف، وغالبًا composite PK.', 'The junction table has an FK to each side, often with a composite PK.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('ER diagram لعيادة', 'ER diagram for a clinic'),
        difficulty: 'intermediate',
        requirements: [
          t('عيادة فيها دكاترة، كل دكتور ليه تخصص واحد. المرضى بيحجزوا مواعيد (appointment) مع دكتور في تاريخ ووقت. الموعد ممكن ينتج عنه روشتة فيها أدوية كتير بجرعات.', 'A clinic has doctors, each with one specialty. Patients book appointments with a doctor at a date/time. An appointment may produce a prescription containing many medicines with dosages.'),
          t('ارسم ER diagram بـ Mermaid erDiagram بالـ PK/FK والـ cardinality.', 'Draw a Mermaid erDiagram with PK/FK and cardinality.'),
          t('حدد قيد يمنع حجز الدكتور مرتين في نفس الوقت.', 'Specify a constraint preventing double-booking a doctor at the same time.'),
        ],
        hints: [
          t('الروشتة وأدويتها علاقة M-N محتاجة junction فيها الجرعة.', 'Prescription-medicine is M-N needing a junction with the dosage.'),
          t('فكر في UNIQUE (doctor_id, starts_at).', 'Think about UNIQUE (doctor_id, starts_at).'),
        ],
        expected: t('Entities: specialties, doctors, patients, appointments, prescriptions, medicines, prescription_items.', 'Entities: specialties, doctors, patients, appointments, prescriptions, medicines, prescription_items.'),
        solution: {
          lang: 'text',
          code: `erDiagram
  SPECIALTY ||--o{ DOCTOR : "has"
  DOCTOR ||--o{ APPOINTMENT : "attends"
  PATIENT ||--o{ APPOINTMENT : "books"
  APPOINTMENT ||--o| PRESCRIPTION : "produces"
  PRESCRIPTION ||--|{ PRESCRIPTION_ITEM : "lists"
  MEDICINE ||--o{ PRESCRIPTION_ITEM : "used in"
  APPOINTMENT {
    bigint id PK
    bigint doctor_id FK
    bigint patient_id FK
    timestamptz starts_at
    varchar status
  }
  PRESCRIPTION {
    bigint id PK
    bigint appointment_id FK "UNIQUE"
  }
  PRESCRIPTION_ITEM {
    bigint prescription_id PK,FK
    bigint medicine_id PK,FK
    varchar dosage
    int days
  }

-- Double-booking guard:
ALTER TABLE appointments ADD CONSTRAINT uq_doctor_slot UNIQUE (doctor_id, starts_at);`,
        },
        explanation: t('الـ UNIQUE بيمنع نفس الـ slot بالظبط. لو المواعيد بمدد مختلفة ومتداخلة، PostgreSQL عنده EXCLUDE constraint بـ tstzrange يمنع التداخل نفسه.', 'UNIQUE prevents the exact same slot. If appointments have different, overlapping durations, PostgreSQL\'s EXCLUDE constraint with tstzrange prevents overlaps.'),
      },
    ],
    interview: [
      {
        q: t('اوصف الخطوات اللي بتمشي عليها لما تصمم database لـ feature جديدة.', 'Describe the steps you follow when designing a database for a new feature.'),
        a: t('أفهم الـ requirements والـ access patterns، أطلع الـ entities والـ attributes، أحدد العلاقات والـ cardinality، أرسم ER diagram وأراجعه مع الفريق، أحوله لـ DDL بـ constraints، أعمل normalization لحد 3NF، وبعدين أضيف indexes لأهم queries وأي denormalization محسوبة ومبررة بالقياس.', 'Understand requirements and access patterns, extract entities and attributes, define relationships and cardinality, draw and review an ER diagram, translate it to DDL with constraints, normalize to 3NF, then add indexes for key queries and any measured, justified denormalization.'),
        level: 'junior',
        kind: 'system-design',
        followUps: [t('إزاي بتتعامل مع requirement بيتغير بعد الـ launch؟', 'How do you handle a requirement that changes after launch?')],
        mistakes: [t('البدء بالجداول قبل فهم الـ queries المطلوبة.', 'Starting with tables before understanding the required queries.')],
      },
      {
        q: t('صمم الـ schema لنظام تقييمات زي اللي في تطبيقات التوصيل.', 'Design the schema for a rating system like in delivery apps.'),
        a: t('`ratings(order_id PK FK, stars CHECK 1..5, comment, created_at)` — الـ PK على order_id بيضمن تقييم واحد لكل طلب. للعرض السريع خزن `rating_avg` و `rating_count` على المطعم وحدثهم في نفس الـ transaction أو بـ job، بدل AVG على ملايين الـ rows في كل صفحة.', '`ratings(order_id PK FK, stars CHECK 1..5, comment, created_at)` — the PK on order_id guarantees one rating per order. For fast display store `rating_avg` and `rating_count` on the restaurant, updated in the same transaction or by a job, rather than AVG over millions of rows per page view.'),
        level: 'mid',
        kind: 'system-design',
        followUps: [t('إزاي تحدث المتوسط من غير ما تعيد حسابه من الأول؟', 'How do you update the average without recomputing from scratch?')],
      },
    ],
    related: ['db-basics-normalization', 'db-design-relational-modeling', 'sql-ddl-constraints'],
    realWorld: [
      t('أي feature كبيرة في شركة محترمة بتبدأ بـ design doc فيه ER diagram بيتراجع قبل الكود.', 'Every significant feature in a mature company starts with a design doc containing an ER diagram reviewed before coding.'),
      t('أدوات زي dbdiagram.io و DBeaver بتولد ER diagrams من database موجودة.', 'Tools like dbdiagram.io and DBeaver generate ER diagrams from an existing database.'),
    ],
  },
];
export default lessons;
