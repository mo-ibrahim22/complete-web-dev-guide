import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const db = t('قواعد البيانات', 'Databases');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-database-patterns
  {
    id: 'php-database-patterns',
    title: t('العلاقات والـ Pagination والأداء والـ Repository Pattern', 'Relationships, Pagination, Performance and the Repository Pattern'),
    summary: t(
      'إزاي تجيب بيانات مترابطة من غير N+1، تعمل pagination بـ offset و cursor، تقرا `EXPLAIN` وتحط indexes صح، وتعزل الـ SQL كله ورا repository.',
      'How to load related data without N+1, paginate with offset and cursor, read `EXPLAIN` and add the right indexes, and isolate all SQL behind a repository.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    group: db,
    prerequisites: ['php-pdo'],
    objectives: [
      t('تجيب one-to-many و many-to-many بـ JOIN أو بـ query تانية من غير N+1', 'Load one-to-many and many-to-many via JOIN or a second query, without N+1'),
      t('تعمل offset pagination و keyset (cursor) pagination وتعرف الفرق', 'Implement offset and keyset (cursor) pagination and know the difference'),
      t('تستخدم `EXPLAIN` و composite indexes', 'Use `EXPLAIN` and composite indexes'),
      t('تكتب repository بيرجع objects مش arrays', 'Write a repository that returns objects instead of arrays'),
    ],
    sections: [
      sec('schema', t('الـ Schema اللي هنشتغل عليه', 'The schema we will use'), [
        diagram(`
          erDiagram
            USERS ||--o{ POSTS : writes
            POSTS }o--o{ TAGS : tagged
            POSTS ||--o{ POST_TAG : has
            TAGS ||--o{ POST_TAG : has
            USERS { int id PK string name }
            POSTS { int id PK int user_id FK string title datetime created_at }
            TAGS { int id PK string name }
            POST_TAG { int post_id FK int tag_id FK }
        `, t('one-to-many (user → posts) و many-to-many (posts ↔ tags) عن طريق pivot table.', 'One-to-many (user → posts) and many-to-many (posts ↔ tags) through a pivot table.')),
        code('sql', `
          CREATE TABLE posts (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            user_id BIGINT UNSIGNED NOT NULL,
            title VARCHAR(200) NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_posts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_posts_user_created (user_id, created_at)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

          CREATE TABLE post_tag (
            post_id BIGINT UNSIGNED NOT NULL,
            tag_id BIGINT UNSIGNED NOT NULL,
            PRIMARY KEY (post_id, tag_id),
            INDEX idx_tag (tag_id)
          ) ENGINE=InnoDB;
        `, {
          notes: [
            [6, 'الـ foreign key بيضمن integrity: مفيش post ليوزر مش موجود.', 'The foreign key enforces integrity: no post for a missing user.'],
            [7, 'composite index يخدم "posts اليوزر ده مترتبة بالتاريخ".', 'A composite index serving "this user\'s posts ordered by date".'],
            [13, 'الـ composite PK بيمنع التكرار ويخدم البحث بـ `post_id`.', 'The composite PK prevents duplicates and serves lookups by `post_id`.'],
          ],
        }),
      ]),
      sec('n-plus-one', t('مشكلة N+1 والحل', 'The N+1 problem and its fix'), [
        p(
          "الـ N+1: query واحدة تجيب 20 post، وبعدين في loop query لكل post عشان تجيب الـ tags بتاعته = 21 query. على 100ms latency للـ DB ده 2 ثانية. ده نفس اللي Eloquent بيحله بـ `with()`.",
          'N+1: one query fetches 20 posts, then the loop runs one query per post for its tags = 21 queries. At 100ms DB latency that is two seconds. It is the same problem Eloquent solves with `with()`.',
        ),
        code('php', `
          <?php
          // BAD: N+1
          $posts = $pdo->query('SELECT id, title FROM posts ORDER BY id DESC LIMIT 20')->fetchAll();
          foreach ($posts as &$post) {
              $stmt = $pdo->prepare('SELECT t.name FROM tags t JOIN post_tag pt ON pt.tag_id = t.id WHERE pt.post_id = ?');
              $stmt->execute([$post['id']]);
              $post['tags'] = $stmt->fetchAll(PDO::FETCH_COLUMN);
          }

          // GOOD: 2 queries total ("eager loading" by hand)
          $posts = $pdo->query('SELECT p.id, p.title, u.name AS author
                                FROM posts p JOIN users u ON u.id = p.user_id
                                ORDER BY p.id DESC LIMIT 20')->fetchAll(PDO::FETCH_UNIQUE);

          $ids = array_keys($posts);
          $in = implode(',', array_fill(0, count($ids), '?'));
          $stmt = $pdo->prepare("SELECT pt.post_id, t.name FROM post_tag pt
                                 JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id IN ({$in})");
          $stmt->execute($ids);

          foreach ($posts as &$post) { $post['tags'] = []; }
          unset($post);
          foreach ($stmt->fetchAll() as $row) {
              $posts[$row['post_id']]['tags'][] = $row['name'];
          }
        `, {
          notes: [
            [5, 'query جوه loop = علامة N+1 فورا.', 'A query inside a loop is an immediate N+1 red flag.'],
            [11, 'JOIN مناسب للـ belongs-to (كل post ليه author واحد) — مفيش تكرار صفوف.', 'A JOIN suits belongs-to (one author per post) — rows are not duplicated.'],
            [13, '`FETCH_UNIQUE` بيخلي أول column (id) هو الـ key.', '`FETCH_UNIQUE` keys the result by the first column (id).'],
            [17, 'للـ many-to-many query تانية بـ `IN` بدل JOIN يكرر الـ posts.', 'For many-to-many a second `IN` query avoids a JOIN that would duplicate posts.'],
            [22, '`unset($post)` بعد foreach by reference — وإلا آخر عنصر يتكتب عليه بعدين.', '`unset($post)` after a by-reference foreach, or the last element gets overwritten later.'],
          ],
        }),
        tip(
          "عشان تكتشف N+1: اعد الـ queries لكل request (wrapper على PDO أو Laravel Debugbar/Telescope). أكتر من ~10-15 query لصفحة list = شك.",
          'To detect N+1, count queries per request (a PDO wrapper or Laravel Debugbar/Telescope). More than ~10–15 queries for a list page is suspicious.',
        ),
      ]),
      sec('pagination', t('الـ Pagination: offset ضد cursor', 'Pagination: offset vs cursor'), [
        code('php', `
          <?php
          declare(strict_types=1);

          // OFFSET pagination: ?page=3&per_page=20
          function pageByOffset(PDO $pdo, int $page, int $perPage): array
          {
              $perPage = max(1, min($perPage, 100));
              $offset = (max(1, $page) - 1) * $perPage;

              $stmt = $pdo->prepare('SELECT id, title, created_at FROM posts ORDER BY id DESC LIMIT :limit OFFSET :offset');
              $stmt->bindValue('limit', $perPage, PDO::PARAM_INT);
              $stmt->bindValue('offset', $offset, PDO::PARAM_INT);
              $stmt->execute();

              $total = (int) $pdo->query('SELECT COUNT(*) FROM posts')->fetchColumn();
              return ['data' => $stmt->fetchAll(), 'meta' => [
                  'page' => $page, 'per_page' => $perPage, 'total' => $total,
                  'last_page' => (int) ceil($total / $perPage),
              ]];
          }

          // KEYSET (cursor) pagination: ?after=1520
          function pageByCursor(PDO $pdo, ?int $afterId, int $limit = 20): array
          {
              $sql = 'SELECT id, title FROM posts'
                   . ($afterId ? ' WHERE id < :after' : '')
                   . ' ORDER BY id DESC LIMIT :limit';
              $stmt = $pdo->prepare($sql);
              if ($afterId) {
                  $stmt->bindValue('after', $afterId, PDO::PARAM_INT);
              }
              $stmt->bindValue('limit', $limit + 1, PDO::PARAM_INT);
              $stmt->execute();
              $rows = $stmt->fetchAll();

              $hasMore = count($rows) > $limit;
              $rows = array_slice($rows, 0, $limit);
              return ['data' => $rows, 'next_cursor' => $hasMore ? end($rows)['id'] : null];
          }
        `, {
          notes: [
            [7, 'حط حد أقصى لـ `per_page` وإلا حد يطلب مليون صف.', 'Cap `per_page`, or someone will request a million rows.'],
            [11, '`PARAM_INT` ضروري للـ LIMIT/OFFSET.', '`PARAM_INT` is required for LIMIT/OFFSET.'],
            [15, '`COUNT(*)` على جدول ضخم مكلف — ممكن تعمله cache.', '`COUNT(*)` on a huge table is expensive — consider caching it.'],
            [26, 'بدل ما نعدّي صفوف، بنبدأ من آخر id شفناه — الـ index بيروح له على طول.', 'Instead of skipping rows we start from the last seen id — the index jumps straight there.'],
            [32, 'بنجيب صف زيادة عشان نعرف فيه صفحة جاية ولا لأ من غير COUNT.', 'Fetch one extra row to know whether a next page exists without COUNT.'],
          ],
        }),
        table(
          ['', 'Offset', 'Keyset / Cursor'],
          [t('القفز لصفحة رقم N', 'Jump to page N'), t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('الأداء في الصفحات البعيدة', 'Deep page performance'), t('بيبطأ: `OFFSET 100000` بيقرا 100k صف ويرميهم', 'Degrades: `OFFSET 100000` reads and discards 100k rows'), t('ثابت', 'Constant')],
          [t('لو اتضافت rows في النص', 'Rows inserted meanwhile'), t('تكرار أو صفوف بتتنط', 'Duplicates or skipped rows'), t('ثابت', 'Stable')],
          [t('مناسب لـ', 'Best for'), t('admin tables بأرقام صفحات', 'Admin tables with page numbers'), t('infinite scroll، feeds، APIs كبيرة', 'Infinite scroll, feeds, large APIs')],
        ),
      ]),
      sec('optimization', t('تحسين الـ queries بـ EXPLAIN و indexes', 'Optimizing queries with EXPLAIN and indexes'), [
        code('sql', `
          EXPLAIN SELECT id, title FROM posts
          WHERE user_id = 42
          ORDER BY created_at DESC
          LIMIT 10;
        `, {
          output: `
            +----+-------------+-------+------+--------------------------+--------------------------+---------+-------+------+---------------------+
            | id | select_type | table | type | possible_keys            | key                      | key_len | ref   | rows | Extra               |
            +----+-------------+-------+------+--------------------------+--------------------------+---------+-------+------+---------------------+
            |  1 | SIMPLE      | posts | ref  | idx_posts_user_created   | idx_posts_user_created   | 8       | const |   37 | Backward index scan |
            +----+-------------+-------+------+--------------------------+--------------------------+---------+-------+------+---------------------+
          `,
        }),
        table(
          [t('في الـ EXPLAIN', 'In EXPLAIN'), t('معناه', 'Meaning')],
          ['`type: ALL`', t('full table scan — غالبا محتاج index', 'Full table scan — usually needs an index')],
          ['`type: ref/range/const`', t('بيستخدم index — كويس', 'Uses an index — good')],
          ['`Extra: Using filesort`', t('الترتيب في الـ memory/disk بدل الـ index', 'Sorting in memory/disk instead of via index')],
          ['`Extra: Using index`', t('covering index: كل الـ columns من الـ index من غير الجدول', 'Covering index: all columns served from the index')],
          ['`rows`', t('تقدير الصفوف اللي هتتقرا', 'Estimated rows examined')],
        ),
        ul(
          ['الـ composite index `(user_id, created_at)` بيخدم `WHERE user_id = ? ORDER BY created_at` — الترتيب مهم: الـ equality الأول وبعدين الـ range/sort.', 'A composite index `(user_id, created_at)` serves `WHERE user_id = ? ORDER BY created_at` — order matters: equality columns first, then range/sort.'],
          ['`WHERE YEAR(created_at) = 2026` بيمنع استخدام الـ index؛ اكتبها range: `created_at >= \'2026-01-01\' AND created_at < \'2027-01-01\'`.', '`WHERE YEAR(created_at) = 2026` prevents index use; write a range: `created_at >= \'2026-01-01\' AND created_at < \'2027-01-01\'`.'],
          ['`LIKE \'%term\'` مش بيستخدم index؛ استخدم FULLTEXT أو search engine.', '`LIKE \'%term\'` cannot use an index; use FULLTEXT or a search engine.'],
        ),
        warn(
          "كل index بيبطأ الـ INSERT/UPDATE وبياخد مساحة. حط indexes للـ queries الحقيقية اللي في الـ slow query log، مش لكل column.",
          'Every index slows INSERT/UPDATE and costs space. Index the real queries from the slow query log, not every column.',
        ),
      ]),
      sec('repository', t('الـ Repository Pattern', 'The repository pattern'), [
        p(
          "الـ repository بيعزل الـ SQL عن الـ business logic: الـ service بيقول `$posts->latestByUser(42)` من غير ما يعرف فيه MySQL ولا PDO. ده بيخلي الـ SQL في مكان واحد، والـ tests تستخدم in-memory implementation.",
          'A repository isolates SQL from business logic: a service calls `$posts->latestByUser(42)` without knowing about MySQL or PDO. SQL lives in one place and tests can use an in-memory implementation.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          final class Post
          {
              public function __construct(
                  public readonly int $id,
                  public readonly int $userId,
                  public readonly string $title,
                  public readonly DateTimeImmutable $createdAt,
              ) {}
          }

          interface PostRepository
          {
              public function find(int $id): ?Post;
              /** @return list<Post> */
              public function latestByUser(int $userId, int $limit = 10): array;
              public function save(Post $post): Post;
          }

          final class PdoPostRepository implements PostRepository
          {
              public function __construct(private PDO $pdo) {}

              public function find(int $id): ?Post
              {
                  $stmt = $this->pdo->prepare('SELECT id, user_id, title, created_at FROM posts WHERE id = ?');
                  $stmt->execute([$id]);
                  $row = $stmt->fetch();
                  return $row ? $this->hydrate($row) : null;
              }

              public function latestByUser(int $userId, int $limit = 10): array
              {
                  $stmt = $this->pdo->prepare('SELECT id, user_id, title, created_at FROM posts
                                               WHERE user_id = :u ORDER BY created_at DESC LIMIT :l');
                  $stmt->bindValue('u', $userId, PDO::PARAM_INT);
                  $stmt->bindValue('l', $limit, PDO::PARAM_INT);
                  $stmt->execute();
                  return array_map($this->hydrate(...), $stmt->fetchAll());
              }

              public function save(Post $post): Post
              {
                  $this->pdo->prepare('INSERT INTO posts (user_id, title, created_at) VALUES (?, ?, ?)')
                      ->execute([$post->userId, $post->title, $post->createdAt->format('Y-m-d H:i:s')]);
                  return new Post((int) $this->pdo->lastInsertId(), $post->userId, $post->title, $post->createdAt);
              }

              private function hydrate(array $r): Post
              {
                  return new Post((int) $r['id'], (int) $r['user_id'], $r['title'], new DateTimeImmutable($r['created_at']));
              }
          }
        `, {
          notes: [
            [4, 'الـ domain object immutable ومالوش علاقة بالـ DB.', 'An immutable domain object unaware of the database.'],
            [14, 'الـ interface بلغة الـ business — مفيش SQL.', 'The interface speaks business language — no SQL.'],
            [42, 'الـ `$this->hydrate(...)` ده first-class callable (PHP 8.1+).', '`$this->hydrate(...)` is a first-class callable (PHP 8.1+).'],
            [52, 'الـ mapping من row لـ object في مكان واحد.', 'Row-to-object mapping lives in one place.'],
          ],
        }),
        mistake(
          "repository بـ methods generic زي `findBy(array $criteria)` بترجع arrays — ده مجرد wrapper على SQL ومش بيضيف معنى. اكتب methods بأسماء الـ use cases.",
          'A repository with generic `findBy(array $criteria)` methods returning arrays is just an SQL wrapper that adds no meaning. Name methods after use cases.',
        ),
        best(
          "الـ repository بيرجع domain objects أو DTOs، والـ transactions بيتحكم فيها الـ service (اللي عارف حدود الـ use case)، مش كل repository لوحده.",
          'Repositories return domain objects or DTOs, and the service (which knows the use-case boundary) controls transactions — not each repository.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('صفحة بتعرض 50 order وكل واحد بيعمل query للـ customer. ده كام query وإيه اسم المشكلة؟', 'A page lists 50 orders and each runs a query for its customer. How many queries, and what is the problem called?'),
        options: [t('50 — full scan', '50 — full scan'), t('51 — N+1', '51 — N+1'), t('2 — eager loading', '2 — eager loading')],
        answer: 1,
        explanation: t('query للـ list + 50 query = N+1.', 'One list query plus 50 = N+1.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `OFFSET 500000` بطيء؟', 'Why is `OFFSET 500000` slow?'),
        options: [t('الـ DB لازم تقرا وترمي 500k صف', 'The DB must read and discard 500k rows'), t('الـ LIMIT مش بيشتغل مع OFFSET', 'LIMIT does not work with OFFSET'), t('مش بيستخدم prepared statements', 'It is not prepared')],
        answer: 0,
        explanation: t('keyset pagination بيبدأ من الـ cursor مباشرة.', 'Keyset pagination starts directly at the cursor.'),
        difficulty: 'intermediate',
      },
      {
        q: t('index على `(user_id, created_at)`. أنهي query مش هتستفيد منه كويس؟', 'An index on `(user_id, created_at)`. Which query benefits least?'),
        options: ['`WHERE user_id = 5`', '`WHERE user_id = 5 ORDER BY created_at`', '`WHERE created_at > \'2026-01-01\'`'],
        answer: 2,
        explanation: t('الـ leftmost prefix rule: الـ index بيبدأ بـ `user_id`.', 'Leftmost prefix rule: the index starts with `user_id`.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Repository للـ products مع cursor pagination', 'A products repository with cursor pagination'),
        difficulty: 'advanced',
        requirements: [
          t('interface `ProductRepository` بـ `paginate(?string $cursor, int $limit): array{items: list<Product>, next: ?string}`', 'A `ProductRepository` interface with `paginate(?string $cursor, int $limit): array{items: list<Product>, next: ?string}`'),
          t('الترتيب `created_at DESC, id DESC` والـ cursor = base64 لـ `created_at|id`', 'Order by `created_at DESC, id DESC`; the cursor is base64 of `created_at|id`'),
          t('implementation بـ PDO', 'A PDO implementation'),
        ],
        hints: [t('الشرط: `(created_at, id) < (?, ?)` — row comparison في MySQL.', 'Condition: `(created_at, id) < (?, ?)` — a MySQL row comparison.')],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

final class PdoProductRepository
{
    public function __construct(private PDO $pdo) {}

    public function paginate(?string $cursor, int $limit = 20): array
    {
        $where = '';
        $params = [];
        if ($cursor !== null) {
            [$createdAt, $id] = explode('|', base64_decode($cursor, true) ?: throw new InvalidArgumentException('Bad cursor'));
            $where = 'WHERE (created_at, id) < (?, ?)';
            $params = [$createdAt, (int) $id];
        }
        $stmt = $this->pdo->prepare("SELECT id, name, created_at FROM products {$where}
                                     ORDER BY created_at DESC, id DESC LIMIT " . ($limit + 1));
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        $next = null;
        if (count($rows) > $limit) {
            array_pop($rows);
            $last = end($rows);
            $next = base64_encode($last['created_at'] . '|' . $last['id']);
        }
        return ['items' => $rows, 'next' => $next];
    }
}`,
        },
        explanation: t('الـ `id` بيكسر التعادل لو فيه rows بنفس الـ `created_at`، والـ cursor opaque للـ client. الـ `$limit` int من الـ signature فآمن في الـ string.', 'The `id` breaks ties between rows with equal `created_at`, and the cursor is opaque to clients. `$limit` is an int from the signature, so concatenating it is safe.'),
      },
    ],
    interview: [
      {
        q: t('إمتى تستخدم JOIN وإمتى query تانية بـ `IN`؟', 'When do you use a JOIN versus a second `IN` query?'),
        a: t(
          "JOIN للـ to-one (belongs-to) لأنه مش بيكرر الصفوف. للـ to-many، الـ JOIN بيضاعف صفوف الـ parent (ومع LIMIT بيبوظ الـ pagination)، فالأحسن query تانية بـ `WHERE parent_id IN (...)` وتجميع في PHP — ده اللي Eloquent `with()` بيعمله.",
          'Use a JOIN for to-one (belongs-to) since rows are not duplicated. For to-many, a JOIN multiplies parent rows (and breaks LIMIT-based pagination), so a second `WHERE parent_id IN (...)` query grouped in PHP is better — exactly what Eloquent `with()` does.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('query بقت بطيئة في production. خطواتك إيه؟', 'A query became slow in production. What are your steps?'),
        a: t(
          "ألاقيها من الـ slow query log أو APM، أشغل `EXPLAIN` (أو `EXPLAIN ANALYZE`) وأدور على `ALL` و filesort و rows كتير، أشيك على functions حوالين الـ columns في الـ WHERE، أضيف أو أعدل composite index بالترتيب الصح، أقلل الـ columns، وأقيس تاني. لو الداتا بتكبر، أفكر في pagination بـ keyset أو caching.",
          'Find it via the slow query log or APM, run `EXPLAIN` (or `EXPLAIN ANALYZE`) looking for `ALL`, filesort and large row estimates, check for functions wrapping columns in WHERE, add or adjust a correctly ordered composite index, select fewer columns, then measure again. For growing data consider keyset pagination or caching.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['php-pdo', 'php-rest-api', 'db-design', 'sql', 'laravel'],
    realWorld: [
      t('الـ feeds والـ timelines (فيسبوك، تويتر) بتستخدم cursor pagination.', 'Feeds and timelines (Facebook, X) use cursor pagination.'),
      t('Eloquent `with()` و `cursorPaginate()` هما نفس الأفكار دي جاهزة.', 'Eloquent `with()` and `cursorPaginate()` are these same ideas, ready-made.'),
    ],
  },
];

export default lessons;
