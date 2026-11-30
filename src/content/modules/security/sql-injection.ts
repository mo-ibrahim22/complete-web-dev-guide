import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-sql-injection',
  title: t('الـ SQL Injection وأخواتها (Injection Attacks)', 'SQL Injection and Other Injection Attacks'),
  summary: t(
    'إزاي الـ SQL injection بيحصل، أنواعه (classic و blind و second-order)، الـ parameterized queries في Node و PHP و ORMs، الحالات اللي الـ ORM مش بيحميك فيها، والـ NoSQL و command injection.',
    'How SQL injection happens, its variants (classic, blind, second-order), parameterized queries in Node, PHP and ORMs, cases where the ORM does not protect you, plus NoSQL and command injection.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('ثغرات الويب', 'Web Vulnerabilities'),
  prerequisites: ['security-authn-vs-authz'],
  objectives: [
    t('تشرح ليه الـ string concatenation في الـ SQL خطر', 'Explain why string concatenation in SQL is dangerous'),
    t('تكتب parameterized queries في pg و mysql2 و PDO و Eloquent و Prisma', 'Write parameterized queries with pg, mysql2, PDO, Eloquent and Prisma'),
    t('تتعامل مع الـ dynamic identifiers (ORDER BY، أسماء columns) بأمان', 'Handle dynamic identifiers (ORDER BY, column names) safely'),
    t('تتعرف على NoSQL و OS command injection', 'Recognize NoSQL and OS command injection'),
  ],
  sections: [
    sec('how', t('الـ Injection بيحصل إزاي؟', 'How injection happens'), [
      p(
        "الـ injection في جملة واحدة: **البيانات اتعاملت كأنها كود**. لما تبني الـ SQL بـ string concatenation، الـ database مش بتعرف تفرق بين الجزء اللي انت كاتبه والجزء اللي اليوزر كتبه. اليوزر يكتب `' OR '1'='1` فيتحول الشرط لـ true دايماً، أو `'; DROP TABLE users; --` لو الـ driver بيسمح بـ multiple statements.",
        "Injection in one sentence: **data was treated as code**. When you build SQL by string concatenation, the database cannot distinguish the part you wrote from the part the user typed. The user types `' OR '1'='1` and the condition is always true, or `'; DROP TABLE users; --` if the driver allows multiple statements.",
      ),
      code('typescript', `
        // ❌ Vulnerable login
        const sql = \`SELECT * FROM users WHERE email = '\${email}' AND password_hash = '\${hash}'\`;
        // email = admin@site.com' --
        // becomes: SELECT * FROM users WHERE email = 'admin@site.com' --' AND password_hash = '...'
      `, {
        notes: [[4, 'الـ `--` بيعمل comment لباقي السطر، فالـ password check اختفى.', '`--` comments out the rest of the line, so the password check disappears.']],
      }),
      table(
        [t('النوع', 'Type'), t('إزاي بيطلع البيانات', 'How data is extracted'), t('مثال', 'Example')],
        ['In-band / UNION', t('النتيجة بتظهر في الـ response', 'Results appear in the response'), "`?id=1 UNION SELECT email, password_hash FROM users`"],
        ['Error-based', t('رسايل الـ DB errors بتسرب بيانات', 'DB error messages leak data'), "`CAST((SELECT version()) AS int)`"],
        ['Blind boolean', t('الصفحة بتتغير حسب true/false', 'The page differs on true/false'), "`?id=1 AND substr(password_hash,1,1)='$'`"],
        ['Blind time-based', t('الـ response بيتأخر', 'The response is delayed'), "`?id=1; SELECT pg_sleep(5)`"],
        ['Second-order', t('input اتخزن سليم واستخدم بعدين في query متركبة', 'Input stored safely, later used in a concatenated query'), t('username = `x\' --` بيستخدم في report', 'username = `x\' --` used in a report')],
      ),
      warn(
        "الـ escaping اليدوي (`replace(\"'\", \"''\")`) مش حل: في encodings وحالات numeric و LIKE و identifiers بتعدي منه. الحل الوحيد الموثوق: **parameterized queries**.",
        "Manual escaping (`replace(\"'\", \"''\")`) is not a fix: encodings, numeric contexts, LIKE patterns and identifiers slip past it. The only reliable fix: **parameterized queries**.",
      ),
    ]),
    sec('params', t('الحل: Parameterized Queries', 'The fix: parameterized queries'), [
      diagram(`
        flowchart LR
          A["SQL template with placeholders"] -- "1. PREPARE" --> DB["Database parses + plans"]
          B["User values"] -- "2. BIND as data only" --> DB
          DB --> R["Values can never change the query structure"]
      `),
      code('typescript', `
        // node-postgres
        const { rows } = await pool.query(
          'SELECT id, email FROM users WHERE email = $1 AND org_id = $2',
          [email, orgId],
        );

        // mysql2 — use execute() for real server-side prepared statements
        const [users] = await conn.execute('SELECT id FROM users WHERE email = ?', [email]);

        // Prisma — tagged template is parameterized automatically
        const r = await prisma.$queryRaw\`SELECT id FROM users WHERE email = \${email}\`;

        // ❌ Prisma escape hatch that is NOT safe with user input
        await prisma.$queryRawUnsafe(\`SELECT id FROM users WHERE email = '\${email}'\`);
      `, {
        notes: [
          [3, 'الـ `$1` placeholder: القيمة بتتبعت منفصلة عن الـ SQL text.', 'The `$1` placeholder: the value is sent separately from the SQL text.'],
          [11, 'الـ tagged template بيحول `${email}` لـ parameter مش string interpolation.', 'The tagged template turns `${email}` into a parameter, not string interpolation.'],
          [14, 'أي function فيها كلمة `Unsafe` أو `raw` تبقى red flag في الـ code review.', 'Any function named `Unsafe` or `raw` is a red flag in code review.'],
        ],
      }),
      code('php', `
        // PDO — also disable emulation so the DB does real prepares
        $pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        ]);
        $stmt = $pdo->prepare('SELECT id FROM users WHERE email = :email');
        $stmt->execute(['email' => $email]);

        // Laravel — the query builder binds values
        User::where('email', $email)->first();
        DB::select('SELECT * FROM orders WHERE total > ?', [$min]);

        // ❌ Raw expressions are concatenated as-is
        User::whereRaw("email = '$email'")->get();
        // ✅ Raw with bindings
        User::whereRaw('lower(email) = ?', [strtolower($email)])->get();
      `),
    ]),
    sec('orm-gaps', t('امتى الـ ORM مش بيحميك؟', 'When the ORM does not protect you'), [
      p(
        "الـ placeholders بتشتغل للـ **values** بس. أسماء الـ columns والـ tables واتجاه الـ sort (`ASC/DESC`) مايتعملهمش bind. فلو عندك `?sort=created_at&dir=desc` وحطيتهم في `ORDER BY` مباشرة، رجعنا للـ injection حتى لو بتستخدم Laravel أو Knex. الحل: **allow-list**.",
        "Placeholders work only for **values**. Column names, table names and sort direction (`ASC/DESC`) cannot be bound. So if `?sort=created_at&dir=desc` goes straight into `ORDER BY`, you are back to injection even with Laravel or Knex. The fix: an **allow-list**.",
      ),
      code('typescript', `
        const SORTABLE = { created: 'created_at', total: 'total_cents', customer: 'customer_name' } as const;

        function orderBy(q: { sort?: string; dir?: string }) {
          const column = SORTABLE[q.sort as keyof typeof SORTABLE] ?? 'created_at';
          const dir = q.dir === 'asc' ? 'ASC' : 'DESC';
          return \`ORDER BY \${column} \${dir}\`;      // safe: only our own strings reach SQL
        }
      `),
      ul(
        ["**`LIKE`**: الـ value parameterized، بس escape الـ `%` و `_` لو مش عايز اليوزر يعمل wildcard scan تقيل.", "**`LIKE`**: the value is parameterized, but escape `%` and `_` if you do not want users triggering heavy wildcard scans."],
        ["**`IN (...)`**: ولّد placeholders بعدد العناصر (`$1,$2,$3`) أو استخدم `= ANY($1)` في Postgres.", "**`IN (...)`**: generate one placeholder per element (`$1,$2,$3`) or use `= ANY($1)` in Postgres."],
        ["**Least privilege**: الـ DB user بتاع الـ app مايبقاش owner ولا superuser، ومالوش `DROP`. ده بيقلل الضرر لو حصلت ثغرة.", "**Least privilege**: the app's DB user should not be owner or superuser and should lack `DROP`. This limits damage if a flaw exists."],
      ),
    ]),
    sec('other', t('Injection مش SQL بس', 'Injection is not only SQL'), [
      code('typescript', `
        // NoSQL (MongoDB) operator injection
        // body: { "email": "admin@site.com", "password": { "$ne": null } }
        const user = await users.findOne({ email: req.body.email, password: req.body.password }); // ❌ matches!

        // ✅ validate types first
        const Login = z.object({ email: z.string().email(), password: z.string().min(1).max(256) });
        const { email, password } = Login.parse(req.body);

        // OS command injection
        exec(\`convert \${req.query.file} out.png\`);              // ❌ file = "a.jpg; rm -rf /"
        execFile('convert', [safePath, 'out.png']);              // ✅ no shell, args as array
      `, {
        notes: [
          [3, 'الـ `$ne` operator اتبعت كـ object من الـ JSON body، فالشرط بقى "الـ password مش null".', 'The `$ne` operator arrived as a JSON object, so the condition became "password is not null".'],
          [11, '`execFile` / `spawn` من غير `shell: true` مابيمرروش الـ args على shell، فالـ `;` مالهاش معنى.', '`execFile` / `spawn` without `shell: true` do not pass args through a shell, so `;` has no meaning.'],
        ],
      }),
      table(
        [t('السياق', 'Context'), t('الدفاع', 'Defence')],
        ['SQL', t('Parameterized queries + allow-list للـ identifiers', 'Parameterized queries + allow-list for identifiers')],
        ['NoSQL', t('Schema validation للـ types، وشيل المفاتيح اللي بتبدأ بـ `$`', 'Type validation; strip keys starting with `$`')],
        ['OS command', t('`execFile` بـ array، أو library بدل shell', '`execFile` with an array, or a library instead of a shell')],
        ['LDAP / XPath', t('APIs بتعمل escape خاص بالسياق', 'Context-specific escaping APIs')],
        [t('HTML (XSS)', 'HTML (XSS)'), t('Output encoding — شوف [[security-xss]]', 'Output encoding — see [[security-xss]]')],
      ),
      mistake(
        "رسائل الـ DB errors بتوصل لليوزر (`SQLSTATE[42000]: Syntax error near...`). دي هدية للمهاجم. اعرض رسالة عامة وسجل التفاصيل في الـ logs.",
        "DB error messages reaching the user (`SQLSTATE[42000]: Syntax error near...`). That is a gift to attackers. Show a generic message and log the details.",
      ),
      best(
        "اعمل lint rule أو grep في الـ CI يمنع `queryRawUnsafe` و `whereRaw(\"...$`، وشغّل SAST (Semgrep/CodeQL). وجرّب الـ endpoints بتاعتك بـ `sqlmap` في staging.",
        "Add a lint rule or CI grep blocking `queryRawUnsafe` and `whereRaw(\"...$`, and run SAST (Semgrep/CodeQL). Test your endpoints with `sqlmap` in staging.",
      ),
      tip(
        "الـ input validation (Zod، Laravel FormRequest) خط دفاع تاني مهم، لكنه مش بديل للـ parameterization: اسم زي `O'Brien` input سليم ولازم يتخزن صح.",
        "Input validation (Zod, Laravel FormRequest) is an important second line, but not a substitute for parameterization: a name like `O'Brien` is valid input and must be stored correctly.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الحل الأساسي للـ SQL injection؟', 'What is the primary fix for SQL injection?'),
      options: [t('escape للـ quotes', 'Escaping quotes'), t('Parameterized queries', 'Parameterized queries'), t('WAF', 'A WAF'), t('تشفير الـ DB', 'Encrypting the DB')],
      answer: 1,
      explanation: t('الـ values بتتبعت منفصلة عن الـ SQL فمش ممكن تغير الـ structure.', 'Values travel separately from the SQL and cannot change its structure.'),
      difficulty: 'beginner',
    },
    {
      q: t('`ORDER BY ${req.query.sort}` في Knex... آمن؟', '`ORDER BY ${req.query.sort}` in Knex... safe?'),
      options: [t('أيوه، الـ ORM بيحمي', 'Yes, the ORM protects it'), t('لأ، الـ identifiers مابتتعملهاش bind، لازم allow-list', 'No, identifiers cannot be bound; use an allow-list'), t('آمن لو الـ DB هي Postgres', 'Safe on Postgres'), t('آمن لو فيه HTTPS', 'Safe with HTTPS')],
      answer: 1,
      explanation: t('الـ placeholders للـ values بس.', 'Placeholders are for values only.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`{ "password": { "$ne": null } }` في MongoDB ده إيه؟', 'What is `{ "password": { "$ne": null } }` in MongoDB?'),
      options: ['XSS', t('NoSQL operator injection', 'NoSQL operator injection'), 'CSRF', 'SSRF'],
      answer: 1,
      explanation: t('الحل validation إن الـ password string.', 'The fix is validating that password is a string.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Search endpoint آمن', 'A safe search endpoint'),
      difficulty: 'intermediate',
      requirements: [
        t('اعمل endpoint `GET /products?q=&category=&sort=price|name&dir=asc|desc&ids=1,2,3`', 'Build the endpoint `GET /products?q=&category=&sort=price|name&dir=asc|desc&ids=1,2,3`'),
        t('كل الـ values parameterized، والـ sort بـ allow-list، والـ ids بـ `ANY`.', 'All values parameterized, sort via allow-list, ids via `ANY`.'),
      ],
      hints: [t('ابني array للـ conditions و array للـ params وزوّد الـ index.', 'Build an array of conditions and an array of params, incrementing the index.')],
      solution: {
        lang: 'typescript',
        code: `const SORT = { price: 'price_cents', name: 'name' } as const;

app.get('/products', async (req, res) => {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, v: unknown) => { params.push(v); where.push(sql.replace('?', '$' + params.length)); };

  if (typeof req.query.q === 'string' && req.query.q)
    add("name ILIKE ? ESCAPE '\\\\'", '%' + req.query.q.replace(/[\\\\%_]/g, (m) => '\\\\' + m) + '%');
  if (typeof req.query.category === 'string') add('category = ?', req.query.category);
  if (typeof req.query.ids === 'string') add('id = ANY(?)', req.query.ids.split(',').map(Number).filter(Number.isInteger));

  const col = SORT[req.query.sort as keyof typeof SORT] ?? 'name';
  const dir = req.query.dir === 'desc' ? 'DESC' : 'ASC';
  const sql = 'SELECT id, name, price_cents FROM products'
    + (where.length ? ' WHERE ' + where.join(' AND ') : '')
    + \` ORDER BY \${col} \${dir} LIMIT 50\`;
  const { rows } = await pool.query(sql, params);
  res.json(rows);
});`,
      },
      explanation: t('مفيش أي قيمة من اليوزر بتدخل الـ SQL text؛ بس strings احنا اللي كاتبينها.', 'No user value enters the SQL text; only strings we wrote ourselves do.'),
    },
  ],
  interview: [
    {
      q: t('بتستخدم ORM، يبقى انت في أمان من SQL injection؟', 'You use an ORM, so you are safe from SQL injection?'),
      a: t(
        "غالباً بس مش دايماً. الـ raw methods (`whereRaw`، `$queryRawUnsafe`، `DB::raw`)، والـ dynamic identifiers (ORDER BY، column names)، والـ JSON path expressions كلها بتعدي من الحماية. لازم allow-lists و bindings في الـ raw، ومراجعة أي raw في الـ code review، وDB user بـ least privilege.",
        "Mostly, but not always. Raw methods (`whereRaw`, `$queryRawUnsafe`, `DB::raw`), dynamic identifiers (ORDER BY, column names) and JSON path expressions bypass the protection. You need allow-lists, bindings in raw calls, review of every raw usage, and a least-privilege DB user.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إيه هو الـ second-order SQL injection؟', 'What is second-order SQL injection?'),
      a: t(
        "الـ payload بيتخزن بشكل سليم (parameterized insert)، لكن بعدين جزء تاني من الـ system (report، cron job) بيقراه من الـ DB ويحطه في query بـ concatenation على أساس إنه \"بيانات داخلية موثوقة\". الدرس: أي بيانات، حتى من الـ DB بتاعتك، تتعامل كـ untrusted في الـ SQL.",
        "The payload is stored safely (parameterized insert), but later another part of the system (a report, a cron job) reads it from the DB and concatenates it into a query, assuming it is \"trusted internal data\". Lesson: any data, even from your own DB, is untrusted when building SQL.",
      ),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['security-xss', 'security-owasp-top10', 'security-rbac-permissions', 'sql', 'laravel', 'express'],
  realWorld: [
    t('تسريب Heartland Payment Systems (2008) بدأ بـ SQL injection وأدى لسرقة 130 مليون كارت.', 'The Heartland Payment Systems breach (2008) began with SQL injection and led to 130 million stolen cards.'),
    t('ثغرة MOVEit (2023) كانت SQL injection في product تجاري وأثرت على آلاف المؤسسات.', 'The MOVEit flaw (2023) was SQL injection in a commercial product and affected thousands of organizations.'),
  ],
};
export default lesson;
