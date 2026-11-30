import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'api-design-validation-errors',
  title: t('الـ Validation والأخطاء بـ RFC 9457 Problem Details', 'Validation and Errors with RFC 9457 Problem Details'),
  summary: t(
    'إزاي تعمل validation على حدود الـ API، وترجع كل الأخطاء بشكل موحد بـ `application/problem+json` في Express و NestJS و Laravel، وإزاي الـ frontend يحول الأخطاء دي لرسائل تحت الحقول.',
    'How to validate at the API boundary, return every error in a uniform `application/problem+json` shape in Express, NestJS and Laravel, and how the frontend maps those errors to field messages.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('تصميم الـ API', 'API Design'),
  prerequisites: ['api-design-rest-fundamentals'],
  objectives: [
    t('تفرق بين syntactic validation و business validation ومكان كل واحدة', 'Distinguish syntactic from business validation and where each belongs'),
    t('تفهم حقول RFC 9457: type, title, status, detail, instance والـ extensions', 'Understand the RFC 9457 fields: type, title, status, detail, instance and extensions'),
    t('تطبق error handler موحد في Express (Zod) و NestJS (exception filter) و Laravel', 'Implement a uniform error handler in Express (Zod), NestJS (exception filter) and Laravel'),
    t('تعرض أخطاء الـ validation تحت الحقول الصح في الـ frontend', 'Show validation errors under the right fields in the frontend'),
  ],
  sections: [
    sec('validation', t('الـ Validation: فين وإزاي', 'Validation: where and how'), [
      p(
        "القاعدة: **متثقش في أي input جاي من بره**. الـ validation في الـ frontend عشان تجربة المستخدم (feedback سريع)، لكن الـ validation في الـ backend هو اللي بيحمي الداتا — أي حد يقدر يبعت request بـ curl ويتخطى الـ UI خالص.",
        "The rule: **never trust input from outside**. Frontend validation is for user experience (fast feedback), but backend validation is what protects your data — anyone can send a request with curl and bypass the UI entirely.",
      ),
      table(
        [t('النوع', 'Kind'), t('أمثلة', 'Examples'), t('مكانه', 'Where'), t('الـ status', 'Status')],
        [t('Syntactic / شكل', 'Syntactic / shape'), t('JSON مكسور، نوع غلط، حقل ناقص، email بصيغة غلط', 'Broken JSON, wrong type, missing field, malformed email'), t('على حدود الـ API (DTO/schema)', 'At the API boundary (DTO/schema)'), '400 / 422'],
        [t('Business / قواعد', 'Business rules'), t('الرصيد مش كفاية، الكوبون منتهي، الـ slot محجوز', 'Insufficient balance, expired coupon, slot taken'), t('جوه الـ service/domain', 'Inside the service/domain'), '409 / 422'],
        [t('Authorization', 'Authorization'), t('مش صاحب الطلب', 'Not the order owner'), t('Guard / Policy', 'Guard / Policy'), '403 / 404'],
      ),
      ul(
        ["اعمل validation **و** normalization مع بعض: trim للنصوص، lowercase للـ emails، تحويل `\"5\"` لـ `5` في الـ query params.", "Validate **and** normalise together: trim strings, lowercase emails, coerce `\"5\"` to `5` in query params."],
        ["ارفض الحقول الزيادة (whitelist) عشان تمنع **mass assignment** — حد يبعت `\"role\": \"admin\"` في body التسجيل.", "Reject unknown fields (whitelist) to prevent **mass assignment** — someone sending `\"role\": \"admin\"` in a sign-up body."],
        ["رجّع **كل** أخطاء الـ validation مرة واحدة، مش أول واحد بس، عشان المستخدم يصلح الفورم في محاولة واحدة.", "Return **all** validation errors at once, not just the first, so users fix the form in one attempt."],
      ),
    ]),
    sec('rfc9457', t('RFC 9457 Problem Details', 'RFC 9457 Problem Details'), [
      p(
        "قبل الـ standard كل API كان بيخترع شكل أخطاء خاص بيه: `{ error }`، `{ message }`، `{ errors: [] }`... والـ frontend لازم يكتب كود مختلف لكل API. **RFC 9457** (اللي حل محل RFC 7807 سنة 2023) بيعرف شكل JSON موحد بـ media type `application/problem+json`.",
        "Before the standard, every API invented its own error shape: `{ error }`, `{ message }`, `{ errors: [] }`... and the frontend had to write different code for each. **RFC 9457** (which obsoleted RFC 7807 in 2023) defines a uniform JSON shape with the media type `application/problem+json`.",
      ),
      table(
        [t('الحقل', 'Field'), t('معناه', 'Meaning'), t('مثال', 'Example')],
        ['`type`', t('URI بيعرف نوع المشكلة (ثابت، ممكن يبقى صفحة docs). الـ default `about:blank`', 'URI identifying the problem type (stable, may be a docs page). Default `about:blank`'), '`https://api.example.com/problems/insufficient-funds`'],
        ['`title`', t('ملخص قصير ثابت لنوع المشكلة — مايتغيرش من حالة للتانية', 'Short, stable summary of the type — does not change per occurrence'), '`Insufficient funds`'],
        ['`status`', t('نفس الـ HTTP status (للراحة)', 'Same as the HTTP status (for convenience)'), '`409`'],
        ['`detail`', t('شرح للحالة دي بالذات، للبني آدم', 'Human-readable explanation of this occurrence'), '`Balance is 30.00 EGP, order needs 45.00 EGP`'],
        ['`instance`', t('URI للحالة دي (مثلاً الـ request أو الـ resource)', 'URI for this occurrence (e.g. the request or resource)'), '`/orders/ord_7781`'],
        [t('extensions', 'Extensions'), t('أي حقول إضافية خاصة بالنوع', 'Any extra, type-specific members'), '`errors`, `traceId`, `balanceCents`'],
      ),
      code('http', `
        HTTP/1.1 422 Unprocessable Content
        Content-Type: application/problem+json

        {
          "type": "https://api.example.com/problems/validation",
          "title": "Your request is not valid.",
          "status": 422,
          "detail": "2 fields failed validation.",
          "instance": "/api/v1/users",
          "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
          "errors": [
            { "pointer": "#/email", "detail": "must be a valid email address" },
            { "pointer": "#/password", "detail": "must be at least 12 characters" }
          ]
        }
      `, {
        notes: [
          ['2', 'الـ media type المخصوص بيخلي العميل يعرف إن الـ body ده problem من غير ما يخمن.', 'The dedicated media type tells the client the body is a problem without guessing.'],
          ['5', 'الـ `type` هو اللي الكود بتاع العميل يعمل عليه `switch`، مش الـ `title` ولا الـ `detail`.', 'Client code switches on `type`, never on `title` or `detail`.'],
          ['10', 'extension: الـ trace id بيربط الخطأ باللوجز — المستخدم يبعته للـ support.', 'Extension: the trace id links the error to logs — users can send it to support.'],
          ['11-14', 'extension: الـ `errors` array بـ JSON Pointer لكل حقل (RFC 9457 نفسه بيستخدم المثال ده).', 'Extension: an `errors` array with a JSON Pointer per field (RFC 9457 itself uses this example).'],
        ],
      }),
      warn(
        "متحطش stack traces أو رسائل SQL في الـ `detail` في الـ production. ده تسريب معلومات (OWASP). لوج التفاصيل على السيرفر ورجّع `traceId` بس.",
        "Never put stack traces or SQL messages in `detail` in production. That is information disclosure (OWASP). Log details server-side and return only a `traceId`.",
      ),
    ]),
    sec('express', t('التطبيق في Express مع Zod', 'Implementation in Express with Zod'), [
      code('typescript', `
        import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
        import { z, ZodError, type ZodSchema } from 'zod';
        import { randomUUID } from 'node:crypto';

        export class ProblemError extends Error {
          constructor(public status: number, public type: string, public title: string, public detail?: string, public ext: Record<string, unknown> = {}) {
            super(title);
          }
        }

        const validateBody = (schema: ZodSchema): RequestHandler => (req, _res, next) => {
          req.body = schema.parse(req.body);   // throws ZodError, replaces body with parsed + stripped data
          next();
        };

        const CreateUser = z.object({
          email: z.string().trim().toLowerCase().email(),
          password: z.string().min(12),
          name: z.string().trim().min(1).max(80),
        }).strict();

        const app = express();
        app.use(express.json());

        app.post('/api/v1/users', validateBody(CreateUser), async (req, res) => {
          if (await emailTaken(req.body.email)) {
            throw new ProblemError(409, '/problems/email-taken', 'Email already registered');
          }
          res.status(201).json(await createUser(req.body));
        });

        const problemHandler: ErrorRequestHandler = (err, req, res, _next) => {
          const traceId = (req.headers['x-request-id'] as string) ?? randomUUID();
          let body: Record<string, unknown>;
          if (err instanceof ZodError) {
            body = { type: '/problems/validation', title: 'Your request is not valid.', status: 422,
              errors: err.issues.map((i) => ({ pointer: '#/' + i.path.join('/'), detail: i.message })) };
          } else if (err instanceof ProblemError) {
            body = { type: err.type, title: err.title, status: err.status, detail: err.detail, ...err.ext };
          } else if (err?.type === 'entity.parse.failed') {
            body = { type: '/problems/malformed-json', title: 'Malformed JSON body', status: 400 };
          } else {
            console.error({ traceId, err });
            body = { type: 'about:blank', title: 'Internal Server Error', status: 500 };
          }
          res.status(body.status as number).type('application/problem+json')
            .json({ ...body, instance: req.originalUrl, traceId });
        };
        app.use(problemHandler);
      `, {
        notes: [
          ['12', 'بنستبدل الـ body بالنسخة المتعملها parse: متنضفة ومن غير حقول زيادة.', 'We replace the body with the parsed version: normalised and without extra fields.'],
          ['17-21', '`.strict()` بيرفض أي حقل مش معروف (حماية من mass assignment). ممكن تستخدم الـ default (strip) لو عايز تتجاهلها بس.', '`.strict()` rejects unknown keys (mass-assignment protection). The default (strip) silently drops them instead.'],
          ['27', 'قاعدة business → 409 مع type خاص بيها.', 'A business rule → 409 with its own type.'],
          ['26-30', 'في Express 5 الـ async handlers اللي بترمي errors بتوصل للـ error middleware تلقائياً.', 'In Express 5, errors thrown from async handlers reach the error middleware automatically.'],
          ['42', '`entity.parse.failed` هو الـ error اللي `express.json()` بيرميه للـ JSON المكسور.', '`entity.parse.failed` is what `express.json()` throws for broken JSON.'],
          ['45', 'الـ 500 مابيكشفش أي تفاصيل؛ التفاصيل في اللوج مع نفس الـ traceId.', 'The 500 reveals nothing; details go to the log with the same traceId.'],
        ],
        output: `
          $ curl -s -X POST localhost:3000/api/v1/users -H 'Content-Type: application/json' -d '{"email":"x","password":"123","name":"Ali","role":"admin"}'
          {"type":"/problems/validation","title":"Your request is not valid.","status":422,
           "errors":[{"pointer":"#/email","detail":"Invalid email"},{"pointer":"#/password","detail":"String must contain at least 12 character(s)"},{"pointer":"#/","detail":"Unrecognized key(s) in object: 'role'"}],
           "instance":"/api/v1/users","traceId":"..."}
        `,
      }),
      version(
        "Express 5: الـ rejected promises من الـ async handlers بتتبعت لـ `next(err)` تلقائياً. في Express 4 كنت محتاج `express-async-errors` أو try/catch في كل handler.",
        "Express 5: rejected promises from async handlers are forwarded to `next(err)` automatically. In Express 4 you needed `express-async-errors` or try/catch in every handler.",
      ),
    ]),
    sec('nestjs', t('التطبيق في NestJS', 'Implementation in NestJS'), [
      p(
        "في NestJS الـ `ValidationPipe` مع `class-validator` بيعمل الـ validation، والـ **exception filter** العام بيحول أي exception لـ Problem Details. تفاصيل الـ pipes والـ filters في [[nestjs]].",
        "In NestJS, `ValidationPipe` with `class-validator` performs validation, and a global **exception filter** turns any exception into Problem Details. Pipes and filters are covered in depth in [[nestjs]].",
      ),
      code('typescript', `
        // main.ts
        app.useGlobalPipes(new ValidationPipe({
          whitelist: true,
          forbidNonWhitelisted: true,
          transform: true,
          exceptionFactory: (errors) => new UnprocessableEntityException({
            errors: errors.flatMap((e) => Object.values(e.constraints ?? {}).map((detail) => ({ pointer: '#/' + e.property, detail }))),
          }),
        }));
        app.useGlobalFilters(new ProblemDetailsFilter());

        // problem-details.filter.ts
        @Catch()
        export class ProblemDetailsFilter implements ExceptionFilter {
          private readonly logger = new Logger(ProblemDetailsFilter.name);

          catch(exception: unknown, host: ArgumentsHost) {
            const ctx = host.switchToHttp();
            const req = ctx.getRequest<Request>();
            const res = ctx.getResponse<Response>();
            const status = exception instanceof HttpException ? exception.getStatus() : 500;
            const payload = exception instanceof HttpException ? exception.getResponse() : {};
            const extra = typeof payload === 'object' ? (payload as Record<string, unknown>) : {};

            if (status >= 500) this.logger.error(exception);

            res.status(status).type('application/problem+json').json({
              type: (extra.type as string) ?? 'about:blank',
              title: status >= 500 ? 'Internal Server Error' : (exception as HttpException).message,
              status,
              ...(status < 500 && extra.errors ? { errors: extra.errors } : {}),
              ...(status < 500 && extra.detail ? { detail: extra.detail } : {}),
              instance: req.url,
            });
          }
        }

        // usage in a service
        throw new ConflictException({ type: '/problems/email-taken', detail: 'This email is already registered' });
      `, {
        notes: [
          ['3-5', '`whitelist` بيشيل الحقول الزيادة، و `forbidNonWhitelisted` بيرفضها، و `transform` بيحول للـ DTO class والأنواع.', '`whitelist` strips extras, `forbidNonWhitelisted` rejects them, `transform` converts to the DTO class and types.'],
          ['6-8', 'بنغير شكل خطأ الـ validation الافتراضي لـ errors array بـ pointers و 422.', 'We replace the default validation error shape with a pointer-based errors array and 422.'],
          ['13', '`@Catch()` من غير arguments بيمسك كل الـ exceptions، حتى اللي مش HttpException.', '`@Catch()` with no arguments catches everything, including non-HttpException errors.'],
          ['29', 'للـ 5xx بنخبي رسالة الـ exception الحقيقية.', 'For 5xx we hide the real exception message.'],
        ],
      }),
    ]),
    sec('laravel', t('التطبيق في Laravel', 'Implementation in Laravel'), [
      p(
        "Laravel بيرجع 422 للـ validation تلقائياً بالشكل `{ message, errors: { field: [..] } }`. نقدر نحوله لـ Problem Details مركزياً في `bootstrap/app.php`.",
        "Laravel returns 422 for validation automatically, shaped as `{ message, errors: { field: [..] } }`. We can convert it to Problem Details centrally in `bootstrap/app.php`.",
      ),
      code('php', `
        // app/Http/Requests/StoreUserRequest.php
        class StoreUserRequest extends FormRequest
        {
            public function rules(): array
            {
                return [
                    'email' => ['required', 'email:rfc', 'max:255', Rule::unique('users')],
                    'password' => ['required', Password::min(12)->mixedCase()->numbers()],
                    'name' => ['required', 'string', 'max:80'],
                ];
            }
        }

        // bootstrap/app.php
        ->withExceptions(function (Exceptions $exceptions) {
            $exceptions->render(function (ValidationException $e, Request $request) {
                if (! $request->is('api/*')) return null;
                return response()->json([
                    'type' => '/problems/validation',
                    'title' => 'Your request is not valid.',
                    'status' => 422,
                    'errors' => collect($e->errors())->flatMap(fn ($msgs, $field) =>
                        collect($msgs)->map(fn ($m) => ['pointer' => '#/' . str_replace('.', '/', $field), 'detail' => $m])
                    )->values(),
                    'instance' => $request->getRequestUri(),
                ], 422, ['Content-Type' => 'application/problem+json']);
            });

            $exceptions->render(function (HttpExceptionInterface $e, Request $request) {
                if (! $request->is('api/*')) return null;
                $status = $e->getStatusCode();
                return response()->json([
                    'type' => 'about:blank',
                    'title' => Response::$statusTexts[$status] ?? 'Error',
                    'status' => $status,
                    'instance' => $request->getRequestUri(),
                ], $status, ['Content-Type' => 'application/problem+json']);
            });
        })
      `, {
        notes: [
          ['7', '`Rule::unique` بيخلي الـ email المكرر يبقى خطأ validation (422) — ده اختيار؛ ممكن تخليه 409 في الـ service.', '`Rule::unique` makes a duplicate email a validation error (422) — a choice; you could raise 409 from the service instead.'],
          ['15', 'في Laravel 11+ الـ exception handling بقى في `bootstrap/app.php` بدل `app/Exceptions/Handler.php`.', 'In Laravel 11+, exception handling lives in `bootstrap/app.php` instead of `app/Exceptions/Handler.php`.'],
          ['17', 'رجوع `null` معناه \"استخدم الـ rendering الافتراضي\" — صفحات الـ web مش بتتأثر.', 'Returning `null` means \"use default rendering\" — web pages are unaffected.'],
          ['22-24', 'بنحول `items.0.qty` لـ JSON Pointer `#/items/0/qty`.', 'We convert `items.0.qty` to the JSON Pointer `#/items/0/qty`.'],
        ],
      }),
      version("Laravel 11+: تسجيل الـ exception renderers في `bootstrap/app.php` عن طريق `withExceptions`.", "Laravel 11+: exception renderers are registered in `bootstrap/app.php` via `withExceptions`."),
    ]),
    sec('frontend', t('الـ Frontend: من Problem لرسالة تحت الحقل', 'Frontend: from a problem to a field message'), [
      p(
        "لأن الشكل موحد، الـ frontend يكتب function واحدة تحول أي error لحاجة الـ UI يفهمها. الحقول اللي ليها pointer بتروح تحت الـ input، والباقي يبقى toast أو banner.",
        "Because the shape is uniform, the frontend writes one function that turns any error into something the UI understands. Errors with a pointer go under the input; the rest become a toast or banner.",
      ),
      code('typescript', `
        export interface Problem {
          type: string; title: string; status: number; detail?: string; instance?: string; traceId?: string;
          errors?: { pointer: string; detail: string }[];
        }

        export async function toProblem(res: Response): Promise<Problem> {
          const ct = res.headers.get('content-type') ?? '';
          if (ct.includes('application/problem+json') || ct.includes('application/json')) {
            const body = await res.json().catch(() => ({}));
            if (body && typeof body.type === 'string') return body as Problem;
          }
          return { type: 'about:blank', title: res.statusText || 'Request failed', status: res.status };
        }

        export function fieldErrors(p: Problem): Record<string, string> {
          const out: Record<string, string> = {};
          for (const e of p.errors ?? []) {
            const field = e.pointer.replace(/^#\\//, '').replaceAll('/', '.');
            out[field] ??= e.detail;
          }
          return out;
        }
      `, {
        notes: [
          ['9-11', 'لو السيرفر أو الـ proxy رجّع HTML (مثلاً 502 من Nginx)، منفشلش؛ بنعمل problem عام.', 'If the server or a proxy returned HTML (e.g. a 502 from Nginx), we do not crash; we build a generic problem.'],
          ['16-20', 'الـ pointer `#/items/0/qty` بيبقى `items.0.qty` — نفس الـ path اللي form libraries زي React Hook Form و Angular Forms بتفهمه.', 'Pointer `#/items/0/qty` becomes `items.0.qty` — the path form libraries such as React Hook Form and Angular Forms understand.'],
        ],
      }),
      diagram(`
        flowchart TD
          R["HTTP error response"] --> C{"status"}
          C -->|"422 + errors[]"| F["Set field errors on the form"]
          C -->|"401"| A["Refresh token or redirect to login"]
          C -->|"403"| P["Show 'no permission' state"]
          C -->|"404"| N["Show not-found state"]
          C -->|"409"| K["Show conflict message, offer reload"]
          C -->|"429 / 503"| W["Wait Retry-After, then retry"]
          C -->|"5xx / network"| E["Generic error + traceId + retry button"]
      `, t('خريطة الأخطاء اللي الـ frontend بيعتمد عليها في كل دروس الـ integration الجاية.', 'The error map the frontend relies on in all upcoming integration lessons.')),
      tip(
        "اعرض الـ `traceId` في رسالة الخطأ العامة (\"كود المشكلة: 4bf9...\"). ده بيوفر ساعات على فريق الـ support.",
        "Show the `traceId` in the generic error message (\"Error code: 4bf9...\"). It saves the support team hours.",
      ),
    ]),
    sec('practices', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
      mistake(
        "إن الـ frontend يعمل `if (error.message === 'Email already registered')`. أول ما حد يغير الرسالة أو يترجمها الكود يقع. اعتمد على `type`.",
        "Frontend code doing `if (error.message === 'Email already registered')`. The moment someone rewords or translates the message, it breaks. Rely on `type`.",
      ),
      mistake(
        "رسالة login بتقول \"الإيميل مش موجود\" مرة و \"الباسورد غلط\" مرة. ده بيسمح بـ user enumeration. رجّع رسالة واحدة: \"بيانات الدخول غير صحيحة\".",
        "A login error saying \"email not found\" in one case and \"wrong password\" in another. That enables user enumeration. Return one message: \"Invalid credentials\".",
      ),
      best(
        "وثق كل `type` في صفحة docs (الـ URI نفسه ممكن يفتح الصفحة دي) وحطه في OpenAPI كـ response schema مشترك.",
        "Document every `type` on a docs page (the URI itself can open that page) and add it to OpenAPI as a shared response schema.",
      ),
      info(
        "Spring Boot 3 و ASP.NET Core بيدعموا Problem Details built-in، وفيه packages جاهزة لـ Laravel و Express. يعني لو عندك backends بلغات مختلفة، الـ frontend يتعامل معاهم بنفس الكود.",
        "Spring Boot 3 and ASP.NET Core support Problem Details out of the box, and ready-made packages exist for Laravel and Express. With polyglot backends, the frontend handles them all with the same code.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الكود بتاع العميل المفروض يعمل `switch` على أنهي حقل في Problem Details؟', 'Which Problem Details field should client code switch on?'),
      options: ['`title`', '`detail`', '`type`', '`instance`'],
      answer: 2,
      explanation: t('الـ `type` هو المعرف الثابت؛ `title` و `detail` للبشر وممكن يتغيروا أو يتترجموا.', '`type` is the stable identifier; `title` and `detail` are for humans and may change or be translated.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه الـ Content-Type الصح لرد Problem Details؟', 'What is the correct Content-Type for a Problem Details response?'),
      options: ['application/json', 'application/problem+json', 'application/error+json', 'text/problem'],
      answer: 1,
      explanation: t('RFC 9457 بيعرف `application/problem+json` (و `application/problem+xml`).', 'RFC 9457 defines `application/problem+json` (and `application/problem+xml`).'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه بنعمل whitelist للحقول في الـ DTO؟', 'Why do we whitelist fields in a DTO?'),
      options: [
        t('عشان الأداء', 'For performance'),
        t('عشان نمنع mass assignment زي إن حد يبعت `role: admin`', 'To prevent mass assignment such as someone sending `role: admin`'),
        t('عشان الـ JSON يبقى أصغر', 'To make JSON smaller'),
        t('عشان OpenAPI بيطلب كده', 'Because OpenAPI requires it'),
      ],
      answer: 1,
      explanation: t('الحقول اللي مش متوقعة ممكن توصل للـ ORM وتغير أعمدة حساسة.', 'Unexpected fields can reach the ORM and overwrite sensitive columns.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Error handler موحد لـ Express', 'A uniform Express error handler'),
      difficulty: 'intermediate',
      requirements: [
        t('اعمل `ProblemError` class و `NotFound` و `Conflict` helpers', 'Create a `ProblemError` class with `NotFound` and `Conflict` helpers'),
        t('أي route مش موجود يرجع 404 problem', 'Any unknown route returns a 404 problem'),
        t('الـ 500 ميكشفش رسالة الـ error ويرجع `traceId`', '500s never leak the error message and return a `traceId`'),
      ],
      hints: [t('الـ 404 العام middleware بيتحط بعد كل الـ routes وقبل الـ error handler.', 'The catch-all 404 middleware goes after all routes and before the error handler.')],
      solution: {
        lang: 'typescript',
        code: `export const NotFound = (what: string) => new ProblemError(404, '/problems/not-found', what + ' not found');
export const Conflict = (type: string, title: string, detail?: string) => new ProblemError(409, type, title, detail);

app.get('/api/v1/orders/:id', async (req, res) => {
  const order = await repo.find(req.params.id);
  if (!order) throw NotFound('Order');
  res.json(order);
});

// after all routes
app.use((req, _res, next) => next(new ProblemError(404, 'about:blank', 'Not Found', 'No route for ' + req.method + ' ' + req.path)));
app.use(problemHandler); // from the lesson: maps ProblemError, ZodError, parse errors, and hides 500 details`,
      },
      explanation: t(
        "الـ helpers بتخلي الـ controllers نضيفة وكل الأخطاء بتعدي على مكان واحد بيضمن الشكل والـ Content-Type والـ traceId.",
        "Helpers keep controllers clean, and every error passes through one place that guarantees the shape, Content-Type and traceId.",
      ),
    },
  ],
  interview: [
    {
      q: t('إيه هو RFC 9457 وليه تستخدمه؟', 'What is RFC 9457 and why use it?'),
      a: t(
        "هو standard لشكل أخطاء الـ HTTP APIs (`application/problem+json`) بحقول `type`, `title`, `status`, `detail`, `instance` وأي extensions. بيوحد الأخطاء بين الـ services واللغات، فالـ frontend والـ gateways والـ monitoring يتعاملوا مع شكل واحد، والـ `type` URI بيدي معرف ثابت ممكن يتوثق.",
        "It standardises the error shape for HTTP APIs (`application/problem+json`) with `type`, `title`, `status`, `detail`, `instance` and arbitrary extensions. It unifies errors across services and languages so frontends, gateways and monitoring deal with one shape, and the `type` URI provides a stable, documentable identifier.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إيه اللي اتغير عن RFC 7807؟', 'What changed from RFC 7807?')],
      mistakes: [t('وضع stack traces في `detail`.', 'Putting stack traces in `detail`.')],
    },
    {
      q: t('Validation في الـ frontend كفاية؟', 'Is frontend validation enough?'),
      a: t(
        "لأ. الـ frontend validation لتجربة المستخدم بس. أي حد يقدر يبعت request مباشرة. الـ backend لازم يعمل validation كامل، والمفضل الاتنين يشتركوا في نفس الـ schema (مثلاً Zod مشترك في monorepo أو generated من OpenAPI) عشان القواعد متختلفش.",
        "No. Frontend validation is only for UX. Anyone can call the API directly. The backend must validate fully, ideally sharing the same schema with the frontend (e.g. a shared Zod schema in a monorepo or one generated from OpenAPI) so rules do not drift.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('الـ 422 ولا 409 لإيميل مستخدم قبل كده؟', '422 or 409 for an email that is already taken?'),
      a: t(
        "الاتنين بيتستخدموا. 409 أدق لأن الـ input سليم بس بيتعارض مع حالة السيرفر؛ 422 عملي لأنه بيخلي الخطأ يظهر تحت حقل الإيميل مع باقي أخطاء الفورم (Laravel `unique` بيعمل كده). المهم توثق الاختيار وتلتزم بيه، ولو 409 ضيف pointer برضه عشان الـ UI.",
        "Both are used. 409 is more precise because the input is valid but conflicts with server state; 422 is pragmatic because the error appears under the email field with the other form errors (Laravel's `unique` does this). Document the choice and be consistent; with 409, still include a pointer for the UI.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['api-design-rest-fundamentals', 'api-design-versioning-contracts', 'api-design-angular-express-nestjs', 'nestjs', 'laravel', 'security'],
  realWorld: [
    t('Stripe بيرجع `type` و `code` و `param` في كل خطأ — نفس الفكرة قبل الـ standard.', 'Stripe returns `type`, `code` and `param` on every error — the same idea before the standard.'),
    t('فورم تسجيل في أي SaaS: الـ 422 بيتحول لرسائل تحت الحقول، والـ 409 لـ \"عندك حساب؟ سجل دخول\".', 'Any SaaS sign-up form: 422 becomes field messages, 409 becomes \"Already have an account? Log in\".'),
  ],
};

export default lesson;
