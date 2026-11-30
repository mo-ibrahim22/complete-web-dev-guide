import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const db = t('قواعد البيانات', 'Databases');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-pdo
  {
    id: 'php-pdo',
    title: t('PDO و Prepared Statements و CRUD', 'PDO, Prepared Statements and CRUD'),
    summary: t(
      'الاتصال بـ MySQL بـ PDO بالإعدادات الصح، ليه الـ prepared statements بتمنع SQL injection، الـ CRUD الكامل، والـ transactions — ومقارنة سريعة بـ MySQLi.',
      'Connecting to MySQL with PDO using the right options, why prepared statements prevent SQL injection, full CRUD, and transactions — with a quick comparison to MySQLi.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: db,
    prerequisites: ['php-errors-exceptions', 'php-composer-psr'],
    objectives: [
      t('تعمل PDO connection بـ `ERRMODE_EXCEPTION` و `utf8mb4` والـ native prepares', 'Create a PDO connection with `ERRMODE_EXCEPTION`, `utf8mb4` and native prepares'),
      t('تشرح إزاي SQL injection بيحصل وإزاي الـ placeholders بتمنعه', 'Explain how SQL injection happens and how placeholders prevent it'),
      t('تكتب CRUD كامل بـ named placeholders', 'Write full CRUD with named placeholders'),
      t('تستخدم transactions عشان عمليات متعددة تنجح أو تفشل مع بعض', 'Use transactions so multi-step operations succeed or fail together'),
    ],
    sections: [
      sec('connect', t('الاتصال بـ MySQL', 'Connecting to MySQL'), [
        p(
          "PHP عندها طريقتين للـ MySQL: **MySQLi** (MySQL بس) و **PDO** (PHP Data Objects: نفس الـ API لـ MySQL و PostgreSQL و SQLite و SQL Server). PDO هو الاختيار الافتراضي في المشاريع الحديثة، وهو اللي Laravel مبني عليه.",
          'PHP has two ways to talk to MySQL: **MySQLi** (MySQL only) and **PDO** (PHP Data Objects: one API for MySQL, PostgreSQL, SQLite, SQL Server). PDO is the modern default and what Laravel is built on.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          function makePdo(array $cfg): PDO
          {
              return new PDO($cfg['dsn'], $cfg['user'], $cfg['pass'], [
                  PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                  PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                  PDO::ATTR_EMULATE_PREPARES => false,
              ]);
          }

          $pdo = makePdo([
              'dsn' => 'mysql:host=127.0.0.1;port=3306;dbname=shop;charset=utf8mb4',
              'user' => $_ENV['DB_USER'] ?? 'shop',
              'pass' => $_ENV['DB_PASS'] ?? '',
          ]);

          echo $pdo->query('SELECT VERSION()')->fetchColumn();
        `, {
          notes: [
            [7, 'أي SQL error يبقى `PDOException` بدل `false` بصمت (default من PHP 8، بس اكتبه صريح).', 'Any SQL error becomes a `PDOException` instead of a silent `false` (default since PHP 8, but be explicit).'],
            [8, 'الـ rows ترجع associative arrays بدل الاتنين (numeric + assoc).', 'Rows come back as associative arrays rather than both numeric and assoc.'],
            [9, 'prepared statements حقيقية على السيرفر + الأنواع (int/float) ترجع صح.', 'Real server-side prepared statements, and native int/float types are returned.'],
            [14, '`charset=utf8mb4` في الـ DSN — مش `utf8` (اللي مش بيدعم الـ emoji). شوف [[php-strings-dates]].', '`charset=utf8mb4` in the DSN — not `utf8`, which cannot store emoji. See [[php-strings-dates]].'],
          ],
          output: '8.4.3',
        }),
        warn(
          "رسالة الـ `PDOException` في الاتصال ممكن تحتوي الـ host واليوزر. متعرضهاش للمستخدم أبدا؛ اعملها log ورجّع 500 عام.",
          'A connection `PDOException` message can include host and user. Never show it to users; log it and return a generic 500.',
        ),
      ]),
      sec('injection', t('الـ SQL Injection والـ Prepared Statements', 'SQL injection and prepared statements'), [
        p(
          "الـ SQL injection بيحصل لما تلزق input المستخدم جوه الـ SQL string، فالـ input يبقى **كود** مش **داتا**. الـ prepared statement بيبعت الـ query structure لوحدها والقيم لوحدها، فالـ DB عمرها ما هتفسر القيمة كـ SQL.",
          'SQL injection happens when user input is concatenated into the SQL string, so input becomes **code** rather than **data**. A prepared statement sends the query structure and the values separately, so the database never interprets a value as SQL.',
        ),
        code('php', `
          <?php
          // VULNERABLE: never do this
          $email = $_GET['email']; // attacker sends:  ' OR '1'='1
          $sql = "SELECT * FROM users WHERE email = '{$email}'";
          // becomes: SELECT * FROM users WHERE email = '' OR '1'='1'  -> every user!

          // SAFE: placeholders
          $stmt = $pdo->prepare('SELECT id, name FROM users WHERE email = :email');
          $stmt->execute(['email' => $_GET['email']]);
          $user = $stmt->fetch(); // array or false
        `, {
          notes: [
            [4, 'الـ quote اللي في الـ input قفل الـ string وفتح شرط جديد.', 'The quote in the input closes the string and opens a new condition.'],
            [8, 'الـ `:email` placeholder؛ الـ query دي ممكن تتعمل prepare مرة وتتنفذ كتير.', '`:email` is a placeholder; the statement can be prepared once and executed many times.'],
            [10, '`fetch()` بيرجع `false` لو مفيش صف.', '`fetch()` returns `false` when no row matches.'],
          ],
        }),
        diagram(`
          sequenceDiagram
            participant P as PHP
            participant D as MySQL
            P->>D: PREPARE SELECT ... WHERE email = ?
            D-->>P: statement id + parsed plan
            P->>D: EXECUTE id with value "' OR '1'='1"
            D-->>P: 0 rows - value treated as plain text
        `, t('الـ structure اتحلل قبل ما القيمة توصل، فالقيمة مش ممكن تغيره.', 'The structure is parsed before the value arrives, so the value cannot change it.')),
        table(
          [t('الجزء', 'Part'), t('ينفع placeholder؟', 'Placeholder allowed?'), t('الحل', 'Solution')],
          [t('القيم (WHERE, VALUES, SET)', 'Values (WHERE, VALUES, SET)'), t('أيوه', 'Yes'), '`:name` / `?`'],
          [t('أسماء الـ columns/tables', 'Column/table names'), t('لأ', 'No'), t('whitelist array', 'Whitelist array')],
          ['`ORDER BY` direction', t('لأ', 'No'), t('`in_array($dir, [\'ASC\',\'DESC\'])`', '`in_array($dir, [\'ASC\',\'DESC\'])`')],
          ['`LIMIT`/`OFFSET`', t('أيوه (int) مع native prepares', 'Yes (int) with native prepares'), '`bindValue(..., PDO::PARAM_INT)`'],
          ['`IN (...)` list', t('placeholder لكل عنصر', 'One placeholder per item'), "`implode(',', array_fill(0, n, '?'))`"],
        ),
        mistake(
          "إنك تعتمد على `addslashes` أو `htmlspecialchars` أو \"escaping\" يدوي بدل الـ prepared statements. الطرق دي فيها ثغرات (charsets، أرقام من غير quotes).",
          'Relying on `addslashes`, `htmlspecialchars` or hand-made escaping instead of prepared statements. They have known bypasses (charsets, unquoted numbers).',
        ),
      ]),
      sec('crud', t('CRUD كامل', 'Full CRUD'), [
        code('php', `
          <?php
          declare(strict_types=1);

          // CREATE
          $stmt = $pdo->prepare('INSERT INTO products (name, price, stock) VALUES (:name, :price, :stock)');
          $stmt->execute(['name' => 'Fuul sandwich', 'price' => 1500, 'stock' => 40]);
          $id = (int) $pdo->lastInsertId();

          // READ one
          $stmt = $pdo->prepare('SELECT id, name, price, stock FROM products WHERE id = ?');
          $stmt->execute([$id]);
          $product = $stmt->fetch() ?: throw new RuntimeException('Not found');

          // READ many
          $stmt = $pdo->prepare('SELECT id, name FROM products WHERE price <= :max ORDER BY name');
          $stmt->execute(['max' => 2000]);
          $cheap = $stmt->fetchAll();

          // UPDATE
          $stmt = $pdo->prepare('UPDATE products SET stock = stock - :qty WHERE id = :id AND stock >= :qty2');
          $stmt->execute(['qty' => 3, 'qty2' => 3, 'id' => $id]);
          echo 'updated rows: ', $stmt->rowCount(), PHP_EOL;

          // DELETE
          $pdo->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);

          // IN (...) with a dynamic list
          $ids = [3, 7, 9];
          $in = implode(',', array_fill(0, count($ids), '?'));
          $stmt = $pdo->prepare("SELECT id, name FROM products WHERE id IN ({$in})");
          $stmt->execute($ids);
          $list = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);
        `, {
          notes: [
            [5, 'السعر بالقروش كـ int — متخزنش فلوس كـ float.', 'Price in piasters as an int — never store money as float.'],
            [7, '`lastInsertId` بيرجع string؛ اعمل cast.', '`lastInsertId` returns a string; cast it.'],
            [20, 'الشرط `stock >= :qty2` بيمنع الـ stock يبقى سالب (atomic check-and-update). مع native prepares مينفعش تكرر نفس الاسم، فبنستخدم اسمين.', 'The `stock >= :qty2` condition prevents negative stock atomically. With native prepares a name cannot repeat, hence two names.'],
            [22, '`rowCount` = عدد الصفوف اللي اتأثرت؛ 0 يعني الـ stock مش كفاية.', '`rowCount` is the affected row count; 0 means insufficient stock.'],
            [30, 'الـ placeholders اتولدت، والقيم لسه منفصلة — آمن.', 'Placeholders are generated; values stay separate — safe.'],
            [32, '`FETCH_KEY_PAIR` بيرجع `[id => name]` مباشرة.', '`FETCH_KEY_PAIR` returns `[id => name]` directly.'],
          ],
          output: 'updated rows: 1',
        }),
        tip(
          "استخدم `PDO::FETCH_CLASS` أو map يدوي لـ DTO/readonly class بدل ما الـ arrays تلف في الكود كله: `$stmt->fetchAll(PDO::FETCH_FUNC, fn (...$r) => new ProductDto(...$r))`.",
          'Use `PDO::FETCH_CLASS` or manual mapping to a DTO/readonly class instead of passing arrays everywhere: `$stmt->fetchAll(PDO::FETCH_FUNC, fn (...$r) => new ProductDto(...$r))`.',
        ),
      ]),
      sec('transactions', t('الـ Transactions', 'Transactions'), [
        p(
          "عملية الطلب = إنشاء order + إنشاء order_items + خصم stock + تسجيل payment. لو واحدة فشلت في النص، مش عايز order من غير items أو stock اتخصم من غير order. الـ transaction بيخلي الكل **atomic**: يا كله يتحفظ (`commit`) يا ولا حاجة (`rollBack`).",
          'Placing an order means: create the order, create order items, decrement stock, record payment. If one step fails midway you do not want an order without items or stock decremented with no order. A transaction makes it **atomic**: all saved (`commit`) or nothing (`rollBack`).',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          function placeOrder(PDO $pdo, int $userId, array $lines): int
          {
              $pdo->beginTransaction();
              try {
                  $pdo->prepare('INSERT INTO orders (user_id, status) VALUES (?, ?)')
                      ->execute([$userId, 'pending']);
                  $orderId = (int) $pdo->lastInsertId();

                  $lock = $pdo->prepare('SELECT price, stock FROM products WHERE id = ? FOR UPDATE');
                  $item = $pdo->prepare('INSERT INTO order_items (order_id, product_id, qty, unit_price) VALUES (?, ?, ?, ?)');
                  $dec = $pdo->prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

                  foreach ($lines as ['product_id' => $pid, 'qty' => $qty]) {
                      $lock->execute([$pid]);
                      $p = $lock->fetch() ?: throw new DomainException("Product {$pid} missing");
                      if ($p['stock'] < $qty) {
                          throw new DomainException("Insufficient stock for {$pid}");
                      }
                      $item->execute([$orderId, $pid, $qty, $p['price']]);
                      $dec->execute([$qty, $pid]);
                  }

                  $pdo->commit();
                  return $orderId;
              } catch (Throwable $e) {
                  if ($pdo->inTransaction()) {
                      $pdo->rollBack();
                  }
                  throw $e;
              }
          }
        `, {
          notes: [
            [6, 'من هنا لحد `commit`، التغييرات مش ظاهرة لأي connection تانية.', 'Until `commit`, changes are invisible to other connections.'],
            [12, '`FOR UPDATE` بيقفل الصف لحد آخر الـ transaction عشان اتنين مايشتروش آخر قطعة في نفس اللحظة.', '`FOR UPDATE` locks the row until the transaction ends so two buyers cannot take the last item simultaneously.'],
            [16, 'الـ prepared statements بتتعمل مرة وتتنفذ في الـ loop.', 'Statements are prepared once and executed in the loop.'],
            [22, 'بنحفظ السعر وقت الشراء — السعر في `products` ممكن يتغير بعدين.', 'Store the price at purchase time — the product price may change later.'],
            [28, '`Throwable` يمسك الـ Errors كمان؛ وبعدين نعيد رمي الـ exception عشان الـ caller يعرف.', '`Throwable` also catches Errors; then rethrow so the caller knows.'],
          ],
        }),
        info(
          "الـ transactions شغالة بس مع InnoDB (الـ default). وأي DDL (`CREATE TABLE`, `ALTER`) في MySQL بيعمل implicit commit.",
          'Transactions require InnoDB (the default). Any DDL (`CREATE TABLE`, `ALTER`) in MySQL causes an implicit commit.',
        ),
      ]),
      sec('mysqli', t('PDO ولا MySQLi؟', 'PDO or MySQLi?'), [
        table(
          ['', 'PDO', 'MySQLi'],
          [t('قواعد البيانات', 'Databases'), t('12+ driver', '12+ drivers'), t('MySQL/MariaDB بس', 'MySQL/MariaDB only')],
          ['Named placeholders', t('أيوه `:name`', 'Yes `:name`'), t('لأ (`?` بس)', 'No (`?` only)')],
          ['API', t('OOP بس', 'OOP only'), t('OOP + procedural', 'OOP + procedural')],
          [t('مميزات MySQL خاصة', 'MySQL-specific features'), t('أقل', 'Fewer'), t('async queries، multi-statements', 'Async queries, multi-statements')],
          [t('الاستخدام في الـ frameworks', 'Framework usage'), 'Laravel, Doctrine, Symfony', t('نادر', 'Rare')],
        ),
        code('php', `
          <?php
          // MySQLi equivalent, for reading legacy code
          mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
          $db = new mysqli('127.0.0.1', 'shop', 'secret', 'shop');
          $db->set_charset('utf8mb4');
          $stmt = $db->prepare('SELECT name FROM users WHERE id = ?');
          $stmt->bind_param('i', $id);
          $stmt->execute();
          $row = $stmt->get_result()->fetch_assoc();
        `, {
          notes: [
            [3, 'من غير السطر ده (قبل PHP 8.1) الأخطاء كانت بترجع `false` بصمت.', 'Without this (before PHP 8.1) errors silently returned `false`.'],
            [7, '`\'i\'` = integer. الأنواع: `i`, `d`, `s`, `b`.', '`\'i\'` means integer. Types: `i`, `d`, `s`, `b`.'],
          ],
        }),
      ]),
      sec('practices', t('أخطاء وأفضل ممارسات', 'Mistakes and best practices'), [
        mistake(
          "connection جديدة في كل function. اعمل PDO واحد لكل request واحقنه (شوف [[php-oop-dependency-injection]]).",
          'Creating a new connection in every function. Create one PDO per request and inject it (see [[php-oop-dependency-injection]]).',
        ),
        mistake(
          "`SELECT *` في كل حتة: بيجيب columns مش محتاجها (زي `password_hash`) ويكسر لو الـ schema اتغير.",
          '`SELECT *` everywhere: it fetches columns you do not need (like `password_hash`) and breaks when the schema changes.',
        ),
        best(
          "يوزر DB للـ app بصلاحيات `SELECT/INSERT/UPDATE/DELETE` بس — مش root. لو حصل injection الضرر محدود.",
          'Give the app a DB user with only `SELECT/INSERT/UPDATE/DELETE` — never root. If injection ever happens, damage is limited.',
        ),
        ul(
          ['كل قيمة من بره = placeholder. من غير استثناء.', 'Every external value is a placeholder — no exceptions.'],
          ['الـ identifiers الديناميكية (sort column) من whitelist.', 'Dynamic identifiers (sort column) come from a whitelist.'],
          ['transactions قصيرة: متعملش HTTP call جوه transaction.', 'Keep transactions short: no HTTP calls inside a transaction.'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه `PDO::ATTR_EMULATE_PREPARES => false`؟', 'Why set `PDO::ATTR_EMULATE_PREPARES => false`?'),
        options: [t('عشان الـ prepares تبقى حقيقية على السيرفر والأنواع ترجع native', 'For real server-side prepares and native types'), t('عشان يبقى أسرع في كل الحالات', 'Because it is always faster'), t('عشان يسمح بـ multiple statements', 'To allow multiple statements')],
        answer: 0,
        explanation: t('الـ emulation بيعمل escaping في PHP؛ الـ native بيفصل الـ structure عن الداتا على السيرفر.', 'Emulation escapes in PHP; native mode separates structure and data on the server.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ينفع `ORDER BY :column`؟', 'Does `ORDER BY :column` work?'),
        options: [t('أيوه', 'Yes'), t('لأ، placeholders للقيم بس؛ استخدم whitelist', 'No, placeholders are for values only; use a whitelist')],
        answer: 1,
        explanation: t('هيترتب حسب string ثابت مش column.', 'It would sort by a constant string, not a column.'),
        difficulty: 'intermediate',
      },
      {
        q: t('exception حصلت بعد إنشاء الـ order وقبل الـ items. إيه اللي يضمن إن الـ order ميتحفظش؟', 'An exception occurs after inserting the order but before its items. What ensures the order is not saved?'),
        options: [t('`rollBack()` جوه transaction', '`rollBack()` inside a transaction'), t('`rowCount()`', '`rowCount()`'), t('`lastInsertId()`', '`lastInsertId()`')],
        answer: 0,
        explanation: t('الـ transaction بيلغي كل التغييرات من `beginTransaction`.', 'The transaction undoes everything since `beginTransaction`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('تحويل رصيد بين محفظتين', 'Transfer balance between two wallets'),
        difficulty: 'advanced',
        requirements: [
          t('اكتب function `transfer(PDO $pdo, int $from, int $to, int $amount): void`', 'A function `transfer(PDO $pdo, int $from, int $to, int $amount): void`'),
          t('اقفل الصفين بـ `FOR UPDATE` بترتيب ثابت (الـ id الأصغر الأول) عشان تتجنب deadlock', 'Lock both rows with `FOR UPDATE` in a fixed order (smaller id first) to avoid deadlocks'),
          t('ارمي exception لو الرصيد مش كفاية، و rollback', 'Throw and roll back on insufficient balance'),
        ],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

function transfer(PDO $pdo, int $from, int $to, int $amount): void
{
    if ($amount <= 0 || $from === $to) {
        throw new InvalidArgumentException('Invalid transfer');
    }
    $pdo->beginTransaction();
    try {
        $ids = [$from, $to];
        sort($ids);
        $stmt = $pdo->prepare('SELECT id, balance FROM wallets WHERE id IN (?, ?) ORDER BY id FOR UPDATE');
        $stmt->execute($ids);
        $balances = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);

        if (count($balances) !== 2) {
            throw new DomainException('Wallet not found');
        }
        if ($balances[$from] < $amount) {
            throw new DomainException('Insufficient balance');
        }

        $upd = $pdo->prepare('UPDATE wallets SET balance = balance + ? WHERE id = ?');
        $upd->execute([-$amount, $from]);
        $upd->execute([$amount, $to]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}`,
        },
        explanation: t('الترتيب الثابت للأقفال بيمنع اتنين transfers عكس بعض يستنوا بعض للأبد.', 'A consistent lock order prevents two opposite transfers from waiting on each other forever.'),
      },
    ],
    interview: [
      {
        q: t('اشرح إزاي prepared statements بتمنع SQL injection.', 'Explain how prepared statements prevent SQL injection.'),
        a: t(
          "الـ query بيتبعت للـ DB الأول بـ placeholders وبيتعمله parse وplan. بعدين القيم بتتبعت لوحدها كـ data في protocol منفصل، فمستحيل تتفسر كـ SQL syntax مهما كان فيها quotes. مع `EMULATE_PREPARES=false` ده بيحصل فعلا على السيرفر.",
          'The query is sent first with placeholders and is parsed and planned. Values are then sent separately as data in a distinct protocol message, so they can never be interpreted as SQL syntax regardless of quotes. With `EMULATE_PREPARES=false` this genuinely happens on the server.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('اتنين users بيشتروا آخر قطعة في نفس اللحظة. إزاي تمنع الـ overselling؟', 'Two users buy the last item at the same moment. How do you prevent overselling?'),
        a: t(
          "يا إما atomic conditional update: `UPDATE ... SET stock = stock - 1 WHERE id = ? AND stock >= 1` وتشيك على `rowCount()`، يا إما transaction مع `SELECT ... FOR UPDATE` قبل الخصم. الطريقة الأولى أخف وأسرع؛ التانية لما محتاج تقرا وتقرر بمنطق أكتر.",
          'Either an atomic conditional update — `UPDATE ... SET stock = stock - 1 WHERE id = ? AND stock >= 1` and check `rowCount()` — or a transaction with `SELECT ... FOR UPDATE` before decrementing. The first is lighter; the second suits more complex read-then-decide logic.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['php-database-patterns', 'php-security-auth', 'php-rest-api', 'sql', 'db-basics'],
    realWorld: [
      t('Laravel query builder و Eloquent بيبنوا prepared statements فوق PDO.', 'Laravel\'s query builder and Eloquent build prepared statements on top of PDO.'),
      t('الـ checkout في أي متجر = transaction فيها order و items و stock.', 'Any store checkout is a transaction covering order, items and stock.'),
    ],
  },
];

export default lessons;
