import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const project = t('مشروع عملي', 'Practical Project');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-rest-api
  {
    id: 'php-rest-api',
    title: t('بناء REST API بـ PHP خام + MySQL', 'Building a REST API with Core PHP and MySQL'),
    summary: t(
      'مشروع كامل من غير framework: front controller، router بسيط، JSON responses، validation، error handling مركزي، repository بـ PDO، pagination، وauth بـ bearer token — عشان تفهم إيه اللي Laravel بيعمله تحت الغطا.',
      'A complete project without a framework: front controller, a small router, JSON responses, validation, centralized error handling, a PDO repository, pagination and bearer-token auth — so you understand what Laravel does under the hood.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: project,
    prerequisites: ['php-database-patterns', 'php-security-auth', 'php-composer-psr'],
    objectives: [
      t('تبني front controller و router بيدعم route params', 'Build a front controller and a router with route params'),
      t('ترجع JSON بـ status codes صح وerror format موحد', 'Return JSON with correct status codes and a uniform error format'),
      t('تفصل الكود لـ controller / service / repository', 'Separate code into controller / service / repository'),
      t('تحمي الـ endpoints بـ bearer token', 'Protect endpoints with a bearer token'),
    ],
    sections: [
      sec('design', t('التصميم والـ endpoints', 'Design and endpoints'), [
        p(
          "هنبني API لإدارة tasks. الهدف مش إننا نستغنى عن Laravel، الهدف إنك تشوف كل قطعة بعينك: لما تستخدم `Route::get` و FormRequest و API Resource بعد كده، هتبقى عارف بيعملوا إيه بالظبط.",
          'We will build a task-management API. The goal is not to replace Laravel but to see every piece with your own eyes: when you later use `Route::get`, FormRequests and API Resources, you will know exactly what they do.',
        ),
        table(
          [t('Method', 'Method'), 'Path', t('الوظيفة', 'Action'), t('Status', 'Status')],
          ['GET', '`/api/tasks?page=1&status=open`', t('list + filter + pagination', 'List + filter + pagination'), '200'],
          ['GET', '`/api/tasks/{id}`', t('task واحدة', 'One task'), '200 / 404'],
          ['POST', '`/api/tasks`', t('إنشاء', 'Create'), '201 / 422'],
          ['PATCH', '`/api/tasks/{id}`', t('تعديل جزئي', 'Partial update'), '200 / 404 / 422'],
          ['DELETE', '`/api/tasks/{id}`', t('حذف', 'Delete'), '204 / 404'],
        ),
        code('text', `
          tasks-api/
          ├── composer.json          # "App\\\\": "src/"
          ├── .env
          ├── public/
          │   └── index.php          # front controller (only public file)
          └── src/
              ├── Http/
              │   ├── Router.php
              │   ├── Request.php
              │   ├── JsonResponse.php
              │   └── HttpException.php
              ├── Tasks/
              │   ├── TaskController.php
              │   ├── TaskService.php
              │   ├── TaskRepository.php
              │   └── TaskStatus.php  # enum
              └── Auth/
                  └── TokenGuard.php
        `),
        diagram(`
          flowchart LR
            R["HTTP request"] --> I["public/index.php"]
            I --> A["TokenGuard"]
            A --> RT["Router match"]
            RT --> C["TaskController"]
            C --> S["TaskService - validation + rules"]
            S --> RP["TaskRepository - PDO"]
            RP --> DB[("MySQL")]
            C --> J["JsonResponse"]
            I -. catches .-> E["Error handler -> JSON error"]
        `, t('نفس الطبقات اللي هتلاقيها في أي framework.', 'The same layers you will find in any framework.')),
      ]),
      sec('http-layer', t('طبقة الـ HTTP: Request و Response و Router', 'The HTTP layer: Request, Response and Router'), [
        code('php', `
          <?php
          declare(strict_types=1);

          namespace App\\Http;

          final class HttpException extends \\RuntimeException
          {
              public function __construct(public readonly int $status, string $message, public readonly array $errors = [])
              {
                  parent::__construct($message);
              }
          }

          final class Request
          {
              public function __construct(
                  public readonly string $method,
                  public readonly string $path,
                  public readonly array $query,
                  public readonly array $body,
                  public readonly array $headers,
                  public array $params = [],
              ) {}

              public static function fromGlobals(): self
              {
                  $raw = file_get_contents('php://input') ?: '';
                  $body = [];
                  if ($raw !== '') {
                      try {
                          $body = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
                      } catch (\\JsonException) {
                          throw new HttpException(400, 'Malformed JSON body');
                      }
                  }
                  return new self(
                      $_SERVER['REQUEST_METHOD'],
                      rtrim(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/') ?: '/',
                      $_GET,
                      is_array($body) ? $body : [],
                      array_change_key_case(getallheaders(), CASE_LOWER),
                  );
              }

              public function bearerToken(): ?string
              {
                  $h = $this->headers['authorization'] ?? '';
                  return str_starts_with($h, 'Bearer ') ? substr($h, 7) : null;
              }
          }

          final class JsonResponse
          {
              public function __construct(public readonly mixed $data, public readonly int $status = 200) {}

              public function send(): void
              {
                  http_response_code($this->status);
                  header('Content-Type: application/json; charset=utf-8');
                  if ($this->status !== 204) {
                      echo json_encode($this->data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
                  }
              }
          }

          final class Router
          {
              private array $routes = [];

              public function add(string $method, string $pattern, callable $handler): void
              {
                  $regex = '#^' . preg_replace('#\\{(\\w+)\\}#', '(?P<$1>[^/]+)', $pattern) . '$#';
                  $this->routes[] = [$method, $regex, $handler];
              }

              public function dispatch(Request $request): JsonResponse
              {
                  $allowed = [];
                  foreach ($this->routes as [$method, $regex, $handler]) {
                      if (!preg_match($regex, $request->path, $m)) {
                          continue;
                      }
                      if ($method !== $request->method) {
                          $allowed[] = $method;
                          continue;
                      }
                      $request->params = array_filter($m, 'is_string', ARRAY_FILTER_USE_KEY);
                      return $handler($request);
                  }
                  if ($allowed) {
                      header('Allow: ' . implode(', ', $allowed));
                      throw new HttpException(405, 'Method not allowed');
                  }
                  throw new HttpException(404, 'Route not found');
              }
          }
        `, {
          notes: [
            [6, 'exception بتحمل الـ status — الـ error handler يحولها لـ JSON.', 'An exception that carries a status — the error handler turns it into JSON.'],
            [30, 'JSON مكسور = 400 مش 500.', 'Malformed JSON is a 400, not a 500.'],
            [37, 'بنشيل الـ query string والـ slash الأخير.', 'Strip the query string and trailing slash.'],
            [61, 'الـ 204 No Content مالوش body.', '204 No Content has no body.'],
            [73, 'الـ `/api/tasks/{id}` بيتحول لـ `#^/api/tasks/(?P<id>[^/]+)$#` — named groups.', '`/api/tasks/{id}` → `#^/api/tasks/(?P<id>[^/]+)$#` — named groups.'],
            [89, 'نحتفظ بالـ named params بس.', 'Keep only the named captures.'],
            [92, 'الـ path موجود بـ method تاني = 405 مع `Allow` header، مش 404.', 'Path exists with another method = 405 with an `Allow` header, not 404.'],
          ],
        }),
      ]),
      sec('domain', t('الـ Repository والـ Service', 'Repository and service'), [
        code('php', `
          <?php
          declare(strict_types=1);

          namespace App\\Tasks;

          use App\\Http\\HttpException;
          use PDO;

          enum TaskStatus: string
          {
              case Open = 'open';
              case Done = 'done';
          }

          final class TaskRepository
          {
              public function __construct(private PDO $pdo) {}

              public function paginate(int $userId, ?TaskStatus $status, int $page, int $perPage): array
              {
                  $where = 'WHERE user_id = :uid' . ($status ? ' AND status = :status' : '');
                  $params = ['uid' => $userId] + ($status ? ['status' => $status->value] : []);

                  $count = $this->pdo->prepare("SELECT COUNT(*) FROM tasks {$where}");
                  $count->execute($params);
                  $total = (int) $count->fetchColumn();

                  $stmt = $this->pdo->prepare("SELECT id, title, status, due_date, created_at FROM tasks {$where}
                                               ORDER BY id DESC LIMIT :limit OFFSET :offset");
                  foreach ($params as $k => $v) {
                      $stmt->bindValue($k, $v);
                  }
                  $stmt->bindValue('limit', $perPage, PDO::PARAM_INT);
                  $stmt->bindValue('offset', ($page - 1) * $perPage, PDO::PARAM_INT);
                  $stmt->execute();

                  return [$stmt->fetchAll(), $total];
              }

              public function find(int $userId, int $id): ?array
              {
                  $stmt = $this->pdo->prepare('SELECT id, title, status, due_date, created_at FROM tasks WHERE id = ? AND user_id = ?');
                  $stmt->execute([$id, $userId]);
                  return $stmt->fetch() ?: null;
              }

              public function insert(int $userId, array $data): int
              {
                  $this->pdo->prepare('INSERT INTO tasks (user_id, title, status, due_date) VALUES (?, ?, ?, ?)')
                      ->execute([$userId, $data['title'], $data['status'], $data['due_date']]);
                  return (int) $this->pdo->lastInsertId();
              }

              public function update(int $userId, int $id, array $data): void
              {
                  $allowed = ['title', 'status', 'due_date'];
                  $set = implode(', ', array_map(fn ($c) => "{$c} = :{$c}", array_intersect(array_keys($data), $allowed)));
                  $stmt = $this->pdo->prepare("UPDATE tasks SET {$set} WHERE id = :id AND user_id = :uid");
                  $stmt->execute(array_intersect_key($data, array_flip($allowed)) + ['id' => $id, 'uid' => $userId]);
              }

              public function delete(int $userId, int $id): bool
              {
                  $stmt = $this->pdo->prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?');
                  $stmt->execute([$id, $userId]);
                  return $stmt->rowCount() === 1;
              }
          }

          final class TaskService
          {
              public function __construct(private TaskRepository $tasks) {}

              public function validate(array $in, bool $partial = false): array
              {
                  $errors = [];
                  $out = [];

                  if (!$partial || array_key_exists('title', $in)) {
                      $title = trim((string) ($in['title'] ?? ''));
                      if ($title === '' || mb_strlen($title) > 200) {
                          $errors['title'][] = 'Title is required and must be at most 200 characters.';
                      }
                      $out['title'] = $title;
                  }
                  if (!$partial || array_key_exists('status', $in)) {
                      $status = TaskStatus::tryFrom((string) ($in['status'] ?? 'open'));
                      if ($status === null) { $errors['status'][] = 'Status must be open or done.'; }
                      $out['status'] = $status?->value;
                  }
                  if (array_key_exists('due_date', $in) || !$partial) {
                      $due = $in['due_date'] ?? null;
                      if ($due !== null && \\DateTimeImmutable::createFromFormat('!Y-m-d', (string) $due) === false) {
                          $errors['due_date'][] = 'Due date must be YYYY-MM-DD.';
                      }
                      $out['due_date'] = $due;
                  }

                  if ($errors) {
                      throw new HttpException(422, 'The given data was invalid.', $errors);
                  }
                  return $out;
              }

              public function create(int $userId, array $input): array
              {
                  $id = $this->tasks->insert($userId, $this->validate($input));
                  return $this->tasks->find($userId, $id);
              }

              public function update(int $userId, int $id, array $input): array
              {
                  $this->tasks->find($userId, $id) ?? throw new HttpException(404, 'Task not found');
                  $data = $this->validate($input, partial: true);
                  if ($data) {
                      $this->tasks->update($userId, $id, $data);
                  }
                  return $this->tasks->find($userId, $id);
              }
          }
        `, {
          notes: [
            [21, 'الـ WHERE دايما فيه `user_id` — اليوزر يشوف tasks بتاعته بس (منع IDOR).', 'WHERE always includes `user_id` — users only see their own tasks (prevents IDOR).'],
            [43, '`AND user_id = ?` في الـ find كمان: task يوزر تاني = 404 مش 403، عشان مانكشفش إنها موجودة.', '`AND user_id = ?` in find too: another user\'s task is 404, not 403, to avoid revealing it exists.'],
            [57, 'أسماء الـ columns من whitelist؛ القيم placeholders.', 'Column names come from a whitelist; values are placeholders.'],
            [84, 'الـ partial validation للـ PATCH: بنتحقق بس من الـ fields اللي اتبعتت.', 'Partial validation for PATCH: only validate fields that were sent.'],
            [106, '422 مع errors لكل field — نفس format الـ Laravel validation.', '422 with per-field errors — the same format as Laravel validation.'],
          ],
        }),
      ]),
      sec('wiring', t('الـ Controller والـ Front controller', 'Controller and front controller'), [
        code('php', `
          <?php
          // public/index.php
          declare(strict_types=1);

          use App\\Http\\{HttpException, JsonResponse, Request, Router};
          use App\\Tasks\\{TaskRepository, TaskService, TaskStatus};

          require __DIR__ . '/../vendor/autoload.php';
          Dotenv\\Dotenv::createImmutable(dirname(__DIR__))->safeLoad();

          set_exception_handler(function (Throwable $e): void {
              if ($e instanceof HttpException) {
                  $body = ['message' => $e->getMessage()] + ($e->errors ? ['errors' => $e->errors] : []);
                  (new JsonResponse($body, $e->status))->send();
                  return;
              }
              error_log((string) $e);
              (new JsonResponse(['message' => 'Server error'], 500))->send();
          });

          $pdo = new PDO($_ENV['DB_DSN'], $_ENV['DB_USER'], $_ENV['DB_PASS'] ?? '', [
              PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
              PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
              PDO::ATTR_EMULATE_PREPARES => false,
          ]);
          $repo = new TaskRepository($pdo);
          $service = new TaskService($repo);
          $request = Request::fromGlobals();

          // auth: personal access tokens stored as sha256 hashes
          $token = $request->bearerToken() ?? throw new HttpException(401, 'Unauthenticated');
          $stmt = $pdo->prepare('SELECT user_id FROM api_tokens WHERE token_hash = ? AND (expires_at IS NULL OR expires_at > NOW())');
          $stmt->execute([hash('sha256', $token)]);
          $userId = (int) ($stmt->fetchColumn() ?: throw new HttpException(401, 'Unauthenticated'));

          $router = new Router();

          $router->add('GET', '/api/tasks', function (Request $r) use ($repo, $userId) {
              $page = max(1, (int) ($r->query['page'] ?? 1));
              $perPage = min(50, max(1, (int) ($r->query['per_page'] ?? 15)));
              $status = TaskStatus::tryFrom((string) ($r->query['status'] ?? ''));
              [$rows, $total] = $repo->paginate($userId, $status, $page, $perPage);
              return new JsonResponse([
                  'data' => $rows,
                  'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'last_page' => (int) ceil($total / $perPage)],
              ]);
          });

          $router->add('GET', '/api/tasks/{id}', fn (Request $r) => new JsonResponse([
              'data' => $repo->find($userId, (int) $r->params['id']) ?? throw new HttpException(404, 'Task not found'),
          ]));

          $router->add('POST', '/api/tasks', fn (Request $r) => new JsonResponse(['data' => $service->create($userId, $r->body)], 201));

          $router->add('PATCH', '/api/tasks/{id}', fn (Request $r) => new JsonResponse([
              'data' => $service->update($userId, (int) $r->params['id'], $r->body),
          ]));

          $router->add('DELETE', '/api/tasks/{id}', function (Request $r) use ($repo, $userId) {
              $repo->delete($userId, (int) $r->params['id']) ?: throw new HttpException(404, 'Task not found');
              return new JsonResponse(null, 204);
          });

          $router->dispatch($request)->send();
        `, {
          notes: [
            [11, 'error handler مركزي: كل exception تتحول لـ JSON، والـ 500 مايكشفش تفاصيل.', 'Centralized error handler: every exception becomes JSON and 500s reveal no details.'],
            [17, 'الـ stack trace الحقيقي يروح للـ log بس.', 'The real stack trace goes only to the log.'],
            [31, 'الـ token متخزن كـ hash — لو الـ DB اتسربت الـ tokens مش قابلة للاستخدام. ده نفس تصميم Sanctum.', 'Tokens are stored hashed — a DB leak does not expose usable tokens. This mirrors Sanctum\'s design.'],
            [40, 'حد أقصى 50 للـ `per_page`.', 'Cap `per_page` at 50.'],
            [55, '201 Created للإنشاء.', '201 Created for creation.'],
          ],
        }),
        code('http', `
          POST /api/tasks HTTP/1.1
          Authorization: Bearer 7f3c9a...
          Content-Type: application/json

          {"title": "", "status": "later"}

          HTTP/1.1 422 Unprocessable Content
          Content-Type: application/json; charset=utf-8

          {"message":"The given data was invalid.","errors":{"title":["Title is required and must be at most 200 characters."],"status":["Status must be open or done."]}}
        `),
        code('bash', `
          curl -s -H "Authorization: Bearer $TOKEN" "http://localhost:8000/api/tasks?status=open&page=1" | jq
          php -S localhost:8000 -t public   # built-in dev server (never in production)
        `, {
          output: `
            {
              "data": [{ "id": 12, "title": "Write tests", "status": "open", "due_date": "2026-12-05", "created_at": "2026-11-30 09:12:00" }],
              "meta": { "page": 1, "per_page": 15, "total": 1, "last_page": 1 }
            }
          `,
        }),
      ]),
      sec('review', t('مراجعة: إيه اللي ناقص عشان يبقى production-ready؟', 'Review: what is missing for production?'), [
        ul(
          ['CORS headers لو الـ frontend على دومين تاني، وrate limiting على الـ endpoints.', 'CORS headers if the frontend is on another origin, and rate limiting per endpoint.'],
          ['DI container بدل الـ wiring اليدوي، و middleware pipeline (auth، logging، CORS).', 'A DI container instead of manual wiring, and a middleware pipeline (auth, logging, CORS).'],
          ['Tests: unit للـ service و integration للـ endpoints على DB حقيقية.', 'Tests: unit tests for the service and integration tests for endpoints against a real DB.'],
          ['API documentation (OpenAPI) و versioning (`/api/v1`).', 'API documentation (OpenAPI) and versioning (`/api/v1`).'],
          ['Response mapping (resource layer) بدل ما ترجع الـ DB rows زي ما هي.', 'A response mapping (resource) layer instead of returning raw DB rows.'],
        ),
        table(
          [t('اللي عملناه بإيدنا', 'What we built by hand'), t('المقابل في Laravel', 'Laravel equivalent')],
          ['`Router`', '`Route::apiResource()`'],
          ['`TaskService::validate`', 'FormRequest / `$request->validate()`'],
          ['`HttpException` + handler', '`abort(404)` + `bootstrap/app.php` exceptions'],
          [t('`api_tokens` بـ sha256', '`api_tokens` with sha256'), 'Sanctum personal access tokens'],
          ['`paginate()` + meta', '`->paginate()` + API Resources'],
          ['`user_id` في كل query', 'Policies / scoped queries'],
        ),
        mistake(
          "إنك ترجع 200 مع `{\"success\": false}` للأخطاء. استخدم الـ status codes: الـ clients والـ proxies والـ monitoring بيعتمدوا عليها.",
          'Returning 200 with `{"success": false}` for errors. Use status codes: clients, proxies and monitoring rely on them.',
        ),
        warn(
          "IDOR (Insecure Direct Object Reference) من أشهر ثغرات الـ APIs: `/api/tasks/15` بيرجع task يوزر تاني لأن الـ query مافيهاش `user_id`. دايما scope الـ queries باليوزر الحالي.",
          'IDOR (Insecure Direct Object Reference) is among the most common API flaws: `/api/tasks/15` returns another user\'s task because the query lacks `user_id`. Always scope queries to the current user.',
        ),
        best(
          "error format واحد للـ API كله (`message` + `errors` اختياري)، وبعدين الـ frontend يكتب handler واحد.",
          'One error format across the API (`message` plus optional `errors`), so the frontend writes a single handler.',
        ),
        tip(
          "دلوقتي إنت جاهز للـ [[laravel|Laravel module]]: كل حاجة هناك هتبقى \"آه، ده الـ router بتاعي بس أحسن\".",
          'You are now ready for the [[laravel|Laravel module]]: everything there will feel like "oh, that is my router, only better".',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`DELETE /api/tasks/9` نجح. الـ status المناسب؟', '`DELETE /api/tasks/9` succeeded. The appropriate status?'),
        options: ['200 with body', '204 No Content', '201 Created', '202 Accepted'],
        answer: 1,
        explanation: t('204 للنجاح من غير body. (200 مع body مقبول برضه لو بترجع حاجة.)', '204 is success without a body (200 with a body is fine if you return something).'),
        difficulty: 'beginner',
      },
      {
        q: t('`POST /api/tasks/5` والـ route موجود بـ GET و PATCH بس. الرد؟', '`POST /api/tasks/5` but the route only has GET and PATCH. Response?'),
        options: ['404', t('405 مع `Allow: GET, PATCH`', '405 with `Allow: GET, PATCH`'), '400'],
        answer: 1,
        explanation: t('الـ resource موجود بس الـ method مش مسموح.', 'The resource exists but the method is not allowed.'),
        difficulty: 'intermediate',
      },
      {
        q: t('يوزر A طلب task بتاعة يوزر B. أحسن رد؟', 'User A requests user B\'s task. Best response?'),
        options: ['200', t('404 (مانكشفش وجودها)', '404 (do not reveal it exists)'), '500'],
        answer: 1,
        explanation: t('403 مقبول كمان، بس 404 بيمنع enumeration. الأهم إن الداتا ماترجعش.', '403 is also acceptable, but 404 prevents enumeration. The key point is not returning the data.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('أضف sorting آمن', 'Add safe sorting'),
        difficulty: 'intermediate',
        requirements: [
          t('`?sort=-created_at` أو `?sort=title` (الـ `-` = DESC)', '`?sort=-created_at` or `?sort=title` (`-` means DESC)'),
          t('الـ columns المسموحة: `title`, `created_at`, `due_date` بس', 'Allowed columns: only `title`, `created_at`, `due_date`'),
          t('قيمة غلط = 422', 'An invalid value returns 422'),
        ],
        solution: {
          lang: 'php',
          code: `<?php
function parseSort(?string $sort): string
{
    $allowed = ['title', 'created_at', 'due_date'];
    if ($sort === null || $sort === '') {
        return 'id DESC';
    }
    $dir = str_starts_with($sort, '-') ? 'DESC' : 'ASC';
    $col = ltrim($sort, '-');
    if (!in_array($col, $allowed, true)) {
        throw new App\\Http\\HttpException(422, 'Invalid sort', ['sort' => ['Allowed: ' . implode(', ', $allowed)]]);
    }
    return "{$col} {$dir}, id DESC";
}

// in TaskRepository::paginate(): "... ORDER BY " . parseSort($sortParam) . " LIMIT :limit OFFSET :offset"`,
        },
        explanation: t('الـ column من whitelist والـ direction من قيمتين ثابتين، فمفيش input بيدخل الـ SQL مباشرة. الـ `id` كـ tiebreaker بيخلي الترتيب ثابت.', 'The column comes from a whitelist and the direction from two constants, so no raw input reaches SQL. `id` as a tiebreaker keeps ordering stable.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفايدة من front controller؟', 'What is the benefit of a front controller?'),
        a: t(
          "entry point واحد (`public/index.php`) لكل الـ requests: الـ bootstrap والـ autoload والـ error handling والـ auth بيتعملوا في مكان واحد، والـ routing بيبقى في الكود مش في ملفات على الـ disk، وباقي الكود بره الـ document root.",
          'A single entry point (`public/index.php`) for all requests: bootstrap, autoloading, error handling and auth happen in one place, routing lives in code rather than files on disk, and the rest of the code stays outside the document root.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليه نخزن الـ API tokens كـ hash؟', 'Why store API tokens hashed?'),
        a: t(
          "الـ token زي الباسورد: لو الـ DB اتسربت (backup، SQL injection)، الـ attacker ياخد hashes مش tokens صالحة. ولأن الـ token عشوائي بـ entropy عالية، sha256 كفاية (مش محتاج bcrypt البطيء) والـ lookup بيبقى بـ index مباشر.",
          'A token is like a password: if the DB leaks (backup, SQL injection) the attacker gets hashes, not usable tokens. Because the token is random with high entropy, sha256 suffices (no slow bcrypt needed) and lookup stays a direct indexed match.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['php-database-patterns', 'php-security-auth', 'php-files-json-http', 'php-oop-dependency-injection', 'laravel', 'api-design'],
    realWorld: [
      t('microservices صغيرة وwebhook receivers أحيانا بتتكتب بـ PHP خام أو Slim عشان الخفة.', 'Small microservices and webhook receivers are sometimes written in plain PHP or Slim for lightness.'),
      t('فهم الطبقات دي بيخليك تعمل debug لأي framework أسرع.', 'Understanding these layers makes you faster at debugging any framework.'),
    ],
  },
];

export default lessons;
