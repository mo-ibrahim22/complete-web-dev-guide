import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Routing والتعامل مع الـ Requests', 'Routing & Request Handling');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────── 1
  {
    id: 'nestjs-controllers-routing',
    title: t('الـ Controllers والـ Routes: Params و Query و Body و Headers و Status Codes', 'Controllers and Routes: Params, Query, Body, Headers, Status Codes'),
    summary: t(
      'كل حاجة محتاجها عشان تستقبل request وترجع response صح: route decorators، الـ params والـ query والـ body، الـ headers، الـ status codes، الـ wildcards بتاعة Express 5، والـ async handlers.',
      'Everything needed to receive a request and return a correct response: route decorators, params/query/body, headers, status codes, Express 5 wildcards, and async handlers.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    group: G,
    prerequisites: ['nestjs-modules-controllers-providers'],
    objectives: [
      t('تستخدم كل route decorators و parameter decorators', 'Use every route and parameter decorator'),
      t('تتحكم في الـ status code والـ headers والـ redirects', 'Control status codes, headers, and redirects'),
      t('تفهم الفرق بين الـ standard mode و `@Res()` (library-specific mode)', 'Understand the standard mode vs `@Res()` (library-specific mode)'),
      t('تكتب routes بصيغة Express 5 الجديدة', 'Write routes with the new Express 5 syntax'),
    ],
    sections: [
      sec('routes', t('الـ route decorators والـ HTTP methods', 'Route decorators and HTTP methods'), [
        p(
          'الـ path النهائي = global prefix + `@Controller` path + method path. يعني `app.setGlobalPrefix(\'api\')` + `@Controller(\'products\')` + `@Get(\':id\')` = `GET /api/products/:id`. الـ `RouterExplorer` بيجمعهم وقت الـ bootstrap ويسجلهم على الـ Express router.',
          'The final path = global prefix + `@Controller` path + method path. So `app.setGlobalPrefix(\'api\')` + `@Controller(\'products\')` + `@Get(\':id\')` = `GET /api/products/:id`. The `RouterExplorer` assembles them at bootstrap and registers them on the Express router.',
        ),
        code('typescript', `
          @Controller('products')
          export class ProductsController {
            constructor(private readonly products: ProductsService) {}

            @Get()
            findAll(@Query() query: ListProductsQuery) {
              return this.products.findAll(query);
            }

            @Get(':id')
            findOne(@Param('id', ParseIntPipe) id: number) {
              return this.products.findOne(id);
            }

            @Post()
            create(@Body() dto: CreateProductDto) {
              return this.products.create(dto);
            }

            @Patch(':id')
            update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProductDto) {
              return this.products.update(id, dto);
            }

            @Delete(':id')
            @HttpCode(HttpStatus.NO_CONTENT)
            async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
              await this.products.remove(id);
            }
          }
        `, {
          notes: [
            [6, '`@Query()` من غير اسم بيرجع الـ query object كله — حطه في DTO عشان يتعمله validate.', '`@Query()` without a name returns the whole query object — bind it to a DTO for validation.'],
            [11, '`ParseIntPipe` بيحول `"42"` لـ `42` أو يرجع 400 لو مش رقم.', '`ParseIntPipe` converts `"42"` to `42` or returns 400 if it is not numeric.'],
            [26, 'الـ default للـ POST هو 201 ولباقي الـ methods 200؛ `@HttpCode` بيغيره.', 'The default is 201 for POST and 200 otherwise; `@HttpCode` changes it.'],
          ],
          output: `
            GET    /products?page=2      → 200 [...]
            GET    /products/abc         → 400 {"message":"Validation failed (numeric string is expected)"}
            POST   /products             → 201 {...}
            DELETE /products/7           → 204 (no body)
          `,
        }),
        table(
          ['Decorator', t('بيرجع', 'Returns'), t('مثال', 'Example')],
          ['@Param(name?)', t('route params', 'Route params'), "@Param('id') id: string"],
          ['@Query(name?)', t('query string', 'Query string'), "@Query('page') page: string"],
          ['@Body(name?)', t('الـ parsed body', 'Parsed body'), '@Body() dto: CreateDto'],
          ['@Headers(name?)', t('الـ request headers', 'Request headers'), "@Headers('x-request-id') rid"],
          ['@Ip()', t('IP العميل', 'Client IP'), '@Ip() ip: string'],
          ['@HostParam()', t('params من الـ host', 'Params from the host'), "@Controller({ host: ':tenant.shop.io' })"],
          ['@Req() / @Res()', t('الـ Express objects الأصلية', 'Raw Express objects'), '@Req() req: Request'],
        ),
        warn(
          'كل حاجة من `@Param` و `@Query` بتوصل **string** في الأصل. لو كتبت `@Query(\'page\') page: number` من غير pipe أو `transform: true`، الـ type بيكدب عليك وهتلاقي `"2" + 1 = "21"`.',
          'Everything from `@Param` and `@Query` arrives as a **string**. Writing `@Query(\'page\') page: number` without a pipe or `transform: true` lies about the type — you will get `"2" + 1 = "21"`.',
        ),
      ]),
      sec('response', t('الـ Response: status و headers و redirect', 'The response: status, headers, redirect'), [
        p(
          'في الـ **standard mode** إنت بترجع قيمة: object/array بيتحول JSON، و primitive بيتبعت زي ما هو، و Promise أو Observable بيتعمله await. ده الأسلوب المفضل لأن الـ interceptors والـ filters يقدروا يشتغلوا على الـ response.',
          'In **standard mode** you return a value: objects/arrays become JSON, primitives are sent as-is, and Promises or Observables are awaited. This is the preferred style because interceptors and filters can operate on the response.',
        ),
        code('typescript', `
          @Controller('links')
          export class LinksController {
            @Post()
            @HttpCode(201)
            @Header('Cache-Control', 'no-store')
            create(@Body() dto: CreateLinkDto) {
              return this.links.create(dto);
            }

            @Get(':code')
            @Redirect('https://example.com', 302)
            async follow(@Param('code') code: string) {
              const link = await this.links.resolve(code);
              return { url: link.target, statusCode: 301 };
            }

            @Get(':code/stats')
            async stats(@Param('code') code: string, @Res({ passthrough: true }) res: Response) {
              res.setHeader('X-Link-Code', code);
              res.cookie('last_viewed', code, { httpOnly: true, sameSite: 'lax' });
              return this.links.stats(code);
            }
          }
        `, {
          notes: [
            [5, 'header ثابت. لو قيمته dynamic استخدم `passthrough`.', 'A static header. For dynamic values use `passthrough`.'],
            [11, 'الـ default redirect؛ لو رجعت `{ url, statusCode }` بيعمل override.', 'Default redirect; returning `{ url, statusCode }` overrides it.'],
            [18, '`passthrough: true`: بتلمس الـ response (headers، cookies) بس لسه بترجع data و Nest بيكمل يتعامل معاها.', '`passthrough: true`: you touch the response (headers, cookies) yet still return data, and Nest keeps handling it.'],
          ],
        }),
        mistake(
          '`@Res() res` من غير `passthrough` يعني إنت مسؤول عن الـ response بالكامل: لو نسيت `res.json()` الـ request هيفضل معلق، والـ interceptors اللي بتعدل الـ response مش هتشتغل.',
          '`@Res() res` without `passthrough` makes you fully responsible for the response: forget `res.json()` and the request hangs, and response-transforming interceptors stop working.',
        ),
        table(
          [t('الكود', 'Status'), t('امتى', 'When'), t('في Nest', 'In Nest')],
          ['200', t('GET/PATCH ناجح', 'Successful GET/PATCH'), 'default'],
          ['201', t('إنشاء', 'Created'), t('default للـ POST', 'Default for POST')],
          ['204', t('نجح ومفيش body', 'Success without body'), '@HttpCode(204)'],
          ['400', t('input غلط', 'Bad input'), 'BadRequestException / ValidationPipe'],
          ['401 / 403', t('مش authenticated / مش مسموح', 'Unauthenticated / forbidden'), 'UnauthorizedException / ForbiddenException'],
          ['404 / 409', t('مش موجود / تعارض', 'Not found / conflict'), 'NotFoundException / ConflictException'],
        ),
      ]),
      sec('express5', t('الـ wildcards والـ optional params في Express 5', 'Wildcards and optional params in Express 5'), [
        version(
          'Nest 11 بيستخدم Express 5 اللي بيعتمد على path-to-regexp v8. الصيغة القديمة `*` و `:id?` و regex جوه الـ path مش مدعومة.',
          'Nest 11 uses Express 5, which relies on path-to-regexp v8. The old `*`, `:id?`, and inline-regex path syntax is no longer supported.',
        ),
        code('typescript', `
          @Controller('files')
          export class FilesController {
            // Nest 10 / Express 4:  @Get('*')
            @Get('*path')
            download(@Param('path') path: string[]) {
              return { segments: path };
            }

            // Optional segment — Express 4: @Get('archive/:year?')
            @Get('archive{/:year}')
            archive(@Param('year') year?: string) {
              return { year: year ?? 'all' };
            }
          }

          // Middleware for everything: forRoutes('{*splat}') instead of forRoutes('*')
        `, {
          notes: [
            [4, 'الـ wildcard لازم يبقى ليه اسم، والقيمة بتيجي array من الـ segments.', 'Wildcards must be named, and the value arrives as an array of segments.'],
            [10, 'الأقواس `{}` بتعلّم الجزء optional.', 'Braces `{}` mark a segment optional.'],
          ],
          output: `
            GET /files/docs/2026/report.pdf → {"segments":["docs","2026","report.pdf"]}
            GET /files/archive               → {"year":"all"}
            GET /files/archive/2025          → {"year":"2025"}
          `,
        }),
        info(
          'ترتيب الـ routes مهم: `@Get(\':id\')` لو اتعرف قبل `@Get(\'search\')` في نفس الـ controller، `/products/search` هيروح للـ `:id`. حط الـ static routes الأول.',
          'Route order matters: if `@Get(\':id\')` is declared before `@Get(\'search\')` in the same controller, `/products/search` hits `:id`. Declare static routes first.',
        ),
      ]),
      sec('async', t('Async controllers و Observables', 'Async controllers and Observables'), [
        p(
          'الـ handler ممكن يرجع `Promise` (الأشهر) أو RxJS `Observable` — Nest بيعمل subscribe وياخد آخر قيمة. الأخطاء اللي بتترمي جوه async handler بتتمسك تلقائيًا وتروح للـ exception filters — مش محتاج `try/catch` ولا `next(err)` زي Express 4.',
          'A handler can return a `Promise` (most common) or an RxJS `Observable` — Nest subscribes and takes the last value. Errors thrown inside an async handler are caught automatically and routed to exception filters — no `try/catch` or `next(err)` like Express 4.',
        ),
        code('typescript', `
          @Get(':id/summary')
          async summary(@Param('id', ParseUUIDPipe) id: string) {
            const [order, items, shipment] = await Promise.all([
              this.orders.findOne(id),
              this.orders.items(id),
              this.shipping.track(id),
            ]);
            return { ...order, items, shipment };
          }

          @Get('rates')
          rates(): Observable<Rate[]> {
            return this.http.get<Rate[]>('https://rates.example.com').pipe(map((r) => r.data));
          }
        `, {
          notes: [
            [3, 'الـ calls المستقلة بالتوازي — بدل 3 round-trips متتالية.', 'Independent calls run in parallel — instead of three sequential round-trips.'],
            [13, '`HttpService` من `@nestjs/axios` بيرجع Observable، و Nest بيتعامل معاه مباشرة.', '`HttpService` from `@nestjs/axios` returns an Observable that Nest handles directly.'],
          ],
        }),
        best(
          'الـ controller method المثالي 1–5 سطور: يستقبل بـ decorators، يمرر لـ service، يرجع. أي `if` فيه business rule مكانه الـ service.',
          'An ideal controller method is 1–5 lines: receive via decorators, delegate to a service, return. Any `if` encoding a business rule belongs in the service.',
        ),
        tip(
          'للـ nested query (`?filter[status]=paid`) في Express 5 لازم `app.set(\'query parser\', \'extended\')` في `main.ts`، وإلا هتوصلك key اسمها حرفيًا `filter[status]`.',
          'For nested query strings (`?filter[status]=paid`) under Express 5 you need `app.set(\'query parser\', \'extended\')` in `main.ts`; otherwise you receive a literal key named `filter[status]`.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`@Post()` من غير `@HttpCode` بيرجع status إيه؟', 'What status does `@Post()` return without `@HttpCode`?'),
        options: ['200', '201', '204', '202'],
        answer: 1,
        explanation: t('Nest بيستخدم 201 للـ POST افتراضيًا.', 'Nest defaults to 201 for POST.'),
        difficulty: 'beginner',
      },
      {
        q: t('في Nest 11، إزاي تكتب catch-all route؟', 'In Nest 11, how do you write a catch-all route?'),
        options: ["@Get('*')", "@Get('*path')", "@Get('(.*)')", "@Get(':path*')"],
        answer: 1,
        explanation: t('Express 5 بيطلب wildcard ليه اسم.', 'Express 5 requires a named wildcard.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه عيب `@Res()` من غير `passthrough`؟', 'What is the downside of `@Res()` without `passthrough`?'),
        options: [t('أبطأ', 'Slower'), t('بتفقد الـ interceptors اللي بتعدل الـ response وبتتربط بـ Express', 'You lose response-transforming interceptors and couple to Express'), t('مش بيشتغل مع async', 'It breaks async'), t('مفيش', 'None')],
        answer: 1,
        explanation: t('إنت بقيت مسؤول عن إرسال الـ response بنفسك.', 'You become responsible for sending the response yourself.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Products controller كامل', 'A complete products controller'),
        difficulty: 'beginner',
        requirements: [
          t('`GET /products?category=x` و `GET /products/:id` (رقم) و `POST` و `DELETE` بـ 204', '`GET /products?category=x`, `GET /products/:id` (numeric), `POST`, and `DELETE` with 204'),
          t('`GET /products/featured` لازم مايتلخبطش مع `:id`', '`GET /products/featured` must not collide with `:id`'),
          t('ضيف header `X-Total-Count` في الـ list', 'Add an `X-Total-Count` header on the list'),
        ],
        solution: {
          lang: 'typescript',
          code: `@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get('featured')
  featured() { return this.products.featured(); }

  @Get()
  async list(@Query('category') category: string | undefined, @Res({ passthrough: true }) res: Response) {
    const { items, total } = await this.products.list(category);
    res.setHeader('X-Total-Count', String(total));
    return items;
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) { return this.products.findOne(id); }

  @Post()
  create(@Body() dto: CreateProductDto) { return this.products.create(dto); }

  @Delete(':id') @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number) { await this.products.remove(id); }
}`,
        },
        explanation: t('`featured` اتعرف قبل `:id`، و `passthrough` سمح بالـ header مع الاحتفاظ بالـ standard mode.', '`featured` is declared before `:id`, and `passthrough` allows the header while keeping standard mode.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين الـ standard response mode و الـ library-specific mode؟', 'What is the difference between standard and library-specific response modes?'),
        a: t('Standard: بترجع قيمة و Nest بيعمل serialize ويختار الـ status — بيشتغل مع interceptors وبيبقى platform-agnostic. Library-specific: بتحقن `@Res()` وبتستخدم Express API مباشرة — بتتحكم أكتر (streams، custom headers) بس بتفقد الـ interceptors وبتتربط بالـ platform. `passthrough: true` حل وسط.', 'Standard: you return a value and Nest serializes it and picks the status — works with interceptors and stays platform-agnostic. Library-specific: you inject `@Res()` and use the Express API directly — more control (streams, custom headers) but you lose interceptors and tie yourself to the platform. `passthrough: true` is the middle ground.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إيه اللي اتغير في الـ routing لما Nest 11 نقل لـ Express 5؟', 'What changed in routing when Nest 11 moved to Express 5?'),
        a: t('الـ wildcards لازم تبقى named (`*path`)، الـ optional params بالأقواس (`{/:id}`)، الـ regex characters جوه الـ path اتشالت، الـ query parser الافتراضي بقى simple، و Express 5 بيمسك الـ rejected promises لوحده.', 'Wildcards must be named (`*path`), optional params use braces (`{/:id}`), inline regex characters were removed, the default query parser became simple, and Express 5 handles rejected promises natively.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-versioning-uploads-streaming', 'nestjs-dtos-validationpipe', 'nestjs-pipes-exception-filters', 'http', 'api-design'],
    realWorld: [
      t('REST APIs لـ mobile apps: status codes صح بتخلي الـ client يتعامل مع الأخطاء من غير ما يقرا الـ message.', 'REST APIs for mobile apps: correct status codes let clients handle errors without parsing messages.'),
      t('`X-Total-Count` header شائع في الـ admin dashboards (React-Admin) عشان الـ pagination.', 'The `X-Total-Count` header is common in admin dashboards (React-Admin) for pagination.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────── 2
  {
    id: 'nestjs-versioning-uploads-streaming',
    title: t('الـ Versioning ورفع الملفات والـ Streaming', 'Versioning, File Uploads, and Streaming Responses'),
    summary: t(
      'إزاي تعمل API versioning (URI/header/media type)، ترفع ملفات بـ `FileInterceptor` وتعملها validate بـ `ParseFilePipe`، وترجع ملفات كبيرة بـ `StreamableFile` من غير ما تملى الـ memory.',
      'How to version an API (URI/header/media type), upload files with `FileInterceptor` and validate them with `ParseFilePipe`, and return large files with `StreamableFile` without filling memory.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: G,
    prerequisites: ['nestjs-controllers-routing'],
    objectives: [
      t('تفعّل versioning وتخلي v1 و v2 يعيشوا مع بعض', 'Enable versioning and let v1 and v2 coexist'),
      t('ترفع ملف أو أكتر وتعملهم validate (حجم ونوع)', 'Upload one or more files and validate size and type'),
      t('ترجع ملف أو CSV كبير كـ stream', 'Return a file or large CSV as a stream'),
    ],
    sections: [
      sec('versioning', t('الـ API versioning', 'API versioning'), [
        p(
          'لما تغير شكل response بطريقة تكسر الـ clients القديمة (breaking change)، مش بتكسرهم — بتعمل version جديدة. Nest بيدعم 4 أنواع: URI (`/v1/users`)، Header (`X-API-Version: 1`)، Media type (`Accept: application/json;v=1`)، و Custom.',
          'When you change a response in a way that breaks old clients (a breaking change), you do not break them — you add a new version. Nest supports four types: URI (`/v1/users`), header (`X-API-Version: 1`), media type (`Accept: application/json;v=1`), and custom.',
        ),
        code('typescript', `
          // main.ts
          app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

          @Controller({ path: 'users', version: '1' })
          export class UsersV1Controller {
            @Get(':id')
            findOne(@Param('id') id: string) {
              return { id, name: 'Sara Ali' };
            }
          }

          @Controller('users')
          export class UsersV2Controller {
            @Version('2')
            @Get(':id')
            findOne(@Param('id') id: string) {
              return { id, firstName: 'Sara', lastName: 'Ali' };
            }

            @Version(['1', '2'])
            @Get(':id/avatar')
            avatar(@Param('id') id: string) {
              return { url: '/avatars/' + id + '.png' };
            }

            @Version(VERSION_NEUTRAL)
            @Get('health')
            health() { return { ok: true }; }
          }
        `, {
          notes: [
            [2, '`defaultVersion` بيتطبق على أي controller أو route مالوش version.', '`defaultVersion` applies to any controller or route without one.'],
            [15, 'version على مستوى الـ route بيغلب الـ controller.', 'Route-level version overrides the controller level.'],
            [21, 'نفس الـ handler يخدم الاتنين.', 'The same handler serves both versions.'],
            [27, '`VERSION_NEUTRAL` يرد على أي version أو من غير version.', '`VERSION_NEUTRAL` responds regardless of version.'],
          ],
          output: `
            GET /v1/users/5 → {"id":"5","name":"Sara Ali"}
            GET /v2/users/5 → {"id":"5","firstName":"Sara","lastName":"Ali"}
          `,
        }),
        table(
          [t('النوع', 'Type'), t('مميزات', 'Pros'), t('عيوب', 'Cons')],
          ['URI', t('واضح، سهل في الـ caching والـ logs', 'Explicit, cache- and log-friendly'), t('الـ URL بيتغير', 'URL changes')],
          ['Header', t('URLs ثابتة', 'Stable URLs'), t('صعب تجربه من المتصفح', 'Hard to try from a browser')],
          ['Media type', t('REST "صح" أكاديميًا', 'Academically "correct" REST'), t('معقد للـ clients', 'Complex for clients')],
        ),
        best('URI versioning هو الأبسط والأشهر للـ public APIs. اعمل version جديدة للـ breaking changes بس — إضافة field مش breaking.', 'URI versioning is the simplest and most common for public APIs. Version only for breaking changes — adding a field is not breaking.'),
      ]),
      sec('uploads', t('رفع الملفات', 'File uploads'), [
        p(
          'Nest بيستخدم multer تحت الغطا (مع Express adapter). الـ `FileInterceptor` بيعمل parse للـ `multipart/form-data`، و `@UploadedFile()` بيجيبلك الملف. الـ validation بتعملها بـ `ParseFilePipe`.',
          'Nest uses multer under the hood (with the Express adapter). `FileInterceptor` parses `multipart/form-data`, and `@UploadedFile()` gives you the file. Validation is done with `ParseFilePipe`.',
        ),
        code('typescript', `
          @Controller('avatars')
          export class AvatarsController {
            constructor(private readonly storage: StorageService) {}

            @Post()
            @UseInterceptors(FileInterceptor('avatar', { limits: { fileSize: 2 * 1024 * 1024 } }))
            async upload(
              @UploadedFile(
                new ParseFilePipe({
                  validators: [
                    new MaxFileSizeValidator({ maxSize: 2 * 1024 * 1024 }),
                    new FileTypeValidator({ fileType: /^image\\/(png|jpeg|webp)$/ }),
                  ],
                  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
                }),
              )
              file: Express.Multer.File,
              @CurrentUser('sub') userId: number,
            ) {
              const key = 'avatars/' + userId + '/' + randomUUID();
              await this.storage.upload(key, file.buffer, file.mimetype);
              return { key, size: file.size };
            }

            @Post('gallery')
            @UseInterceptors(FilesInterceptor('photos', 5))
            gallery(@UploadedFiles() photos: Express.Multer.File[]) {
              return photos.map((p) => ({ name: p.originalname, size: p.size }));
            }
          }
        `, {
          notes: [
            [6, '`limits.fileSize` في multer بيوقف الرفع بدري — حماية من DoS قبل ما الملف يتحمل كله.', 'multer\'s `limits.fileSize` aborts early — DoS protection before the whole file is buffered.'],
            [12, '`FileTypeValidator` في Nest 11 بيفحص الـ magic bytes بتاعة الملف، مش بس الـ mimetype اللي العميل بعته.', 'In Nest 11 `FileTypeValidator` checks the file\'s magic bytes, not just the client-sent mimetype.'],
            [20, 'متستخدمش `originalname` كـ key — اسم من العميل ممكن يبقى `../../etc/passwd`.', 'Never use `originalname` as the key — a client-provided name could be `../../etc/passwd`.'],
            [26, '`FilesInterceptor(field, maxCount)` لأكتر من ملف؛ `FileFieldsInterceptor` لأكتر من field.', '`FilesInterceptor(field, maxCount)` for multiple files; `FileFieldsInterceptor` for multiple fields.'],
          ],
          output: `
            curl -F "avatar=@me.png" -H "Authorization: Bearer ..." /avatars
            201 {"key":"avatars/7/2b1c...","size":48211}
            curl -F "avatar=@virus.exe" ...
            422 {"message":"Validation failed (current file type is application/x-msdownload, expected type is /^image\\/(png|jpeg|webp)$/)"}
          `,
        }),
        warn(
          'الـ default storage هو memory (`file.buffer`). لملفات كبيرة (فيديو) استخدم disk storage أو الأحسن: **presigned URL** — العميل يرفع على S3 مباشرة والسيرفر يدي بس الإذن.',
          'The default storage is memory (`file.buffer`). For large files (video), use disk storage or, better, a **presigned URL** — the client uploads straight to S3 and the server only grants permission.',
        ),
      ]),
      sec('streaming', t('الـ Streaming بـ StreamableFile', 'Streaming with StreamableFile'), [
        p(
          'لو هترجع ملف 500MB، `readFileSync` هيحمله كله في الـ memory. الـ `StreamableFile` بيلف أي `Readable` stream أو Buffer، و Nest بيعمله pipe للـ response — وبيفضل شغال مع الـ interceptors.',
          'Returning a 500 MB file with `readFileSync` loads it all into memory. `StreamableFile` wraps any `Readable` stream or Buffer, and Nest pipes it to the response — while still working with interceptors.',
        ),
        code('typescript', `
          import { createReadStream } from 'node:fs';
          import { Readable } from 'node:stream';

          @Controller('reports')
          export class ReportsController {
            @Get(':id/pdf')
            pdf(@Param('id') id: string): StreamableFile {
              const stream = createReadStream(join(REPORTS_DIR, basename(id) + '.pdf'));
              return new StreamableFile(stream, {
                type: 'application/pdf',
                disposition: 'attachment; filename="report-' + id + '.pdf"',
              });
            }

            @Get('orders.csv')
            ordersCsv(): StreamableFile {
              const rows = this.orders.streamAll(); // async generator from a DB cursor
              const csv = Readable.from((async function* () {
                yield 'id,total,status\\n';
                for await (const o of rows) yield o.id + ',' + o.total + ',' + o.status + '\\n';
              })());
              return new StreamableFile(csv, { type: 'text/csv' });
            }
          }
        `, {
          notes: [
            [8, '`basename` بيمنع path traversal.', '`basename` prevents path traversal.'],
            [10, '`type` و `disposition` بيتحطوا كـ headers تلقائيًا.', '`type` and `disposition` become headers automatically.'],
            [17, 'cursor من الـ DB + generator = memory ثابتة مهما كان عدد الـ rows.', 'A DB cursor plus a generator = constant memory regardless of row count.'],
          ],
          output: `
            GET /reports/orders.csv
            Content-Type: text/csv
            Transfer-Encoding: chunked

            id,total,status
            1,250,paid
            ...
          `,
        }),
        diagram(`
          sequenceDiagram
            participant C as Client
            participant N as Nest handler
            participant DB as Database cursor
            C->>N: GET /reports/orders.csv
            N-->>C: 200 headers, chunked
            loop each batch
              N->>DB: next rows
              DB-->>N: 1000 rows
              N-->>C: CSV chunk
            end
            N-->>C: end of stream
        `, t('الـ client بيبدأ يستقبل قبل ما الـ query تخلص، والـ memory ثابتة.', 'The client starts receiving before the query finishes, and memory stays flat.')),
        mistake(
          'إنك تعمل `findAll()` لمليون row وتحولهم CSV string وترجعه. ده بيوقع الـ process بـ out-of-memory في production.',
          'Calling `findAll()` for a million rows, building one CSV string, and returning it. That crashes the process with out-of-memory in production.',
        ),
        version('مع Fastify adapter، الـ `FileInterceptor` مش built-in — محتاج `@fastify/multipart`. `StreamableFile` شغال على الاتنين.', 'With the Fastify adapter, `FileInterceptor` is not built in — you need `@fastify/multipart`. `StreamableFile` works on both.'),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي `VERSION_NEUTRAL` بيعمله؟', 'What does `VERSION_NEUTRAL` do?'),
        options: [t('بيقفل الـ route', 'Disables the route'), t('الـ route يرد بغض النظر عن الـ version', 'The route responds regardless of version'), t('بيخليها v0', 'Makes it v0'), t('بيمسح الـ prefix', 'Removes the prefix')],
        answer: 1,
        explanation: t('مفيد لـ health checks وحاجات مش بتتغير بين الـ versions.', 'Useful for health checks and things that never change across versions.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه ماتستخدمش `file.originalname` كاسم الملف في الـ storage؟', 'Why not use `file.originalname` as the storage key?'),
        options: [t('عشان طويل', 'It is too long'), t('عشان جاي من العميل وممكن يكون فيه path traversal أو يتكرر', 'It is client-controlled — path traversal or collisions'), t('مش موجود', 'It does not exist'), t('عشان multer بيمسحه', 'multer deletes it')],
        answer: 1,
        explanation: t('أي input من العميل untrusted؛ ولّد key بنفسك.', 'Any client input is untrusted; generate your own key.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ميزة `StreamableFile` عن `@Res()` و `stream.pipe(res)`؟', 'Advantage of `StreamableFile` over `@Res()` with `stream.pipe(res)`?'),
        options: [t('أسرع', 'Faster'), t('بيفضل في الـ standard mode فالـ interceptors بتشتغل ومش مربوط بـ Express', 'Stays in standard mode so interceptors work and it is platform-agnostic'), t('بيضغط الملف', 'Compresses the file'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('Nest بيعمل الـ pipe بنفسه على أي adapter.', 'Nest performs the pipe itself on any adapter.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('رفع CV بـ PDF', 'Upload a PDF résumé'),
        difficulty: 'intermediate',
        requirements: [
          t('`POST /applications/:jobId/cv` يقبل field اسمه `cv`', '`POST /applications/:jobId/cv` accepts a field named `cv`'),
          t('PDF بس، أقصى حجم 5MB، يرجع 422 لو غلط', 'PDF only, max 5 MB, 422 on failure'),
          t('`GET /applications/:id/cv` يرجع الملف كـ stream', '`GET /applications/:id/cv` streams the file back'),
        ],
        solution: {
          lang: 'typescript',
          code: `@Controller('applications')
export class ApplicationsController {
  constructor(private readonly apps: ApplicationsService) {}

  @Post(':jobId/cv')
  @UseInterceptors(FileInterceptor('cv', { limits: { fileSize: 5 * 1024 * 1024 } }))
  upload(
    @Param('jobId', ParseIntPipe) jobId: number,
    @UploadedFile(new ParseFilePipe({
      validators: [new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }), new FileTypeValidator({ fileType: 'application/pdf' })],
      errorHttpStatusCode: 422,
    })) cv: Express.Multer.File,
  ) {
    return this.apps.saveCv(jobId, cv.buffer);
  }

  @Get(':id/cv')
  async download(@Param('id', ParseIntPipe) id: number) {
    const stream = await this.apps.cvStream(id);
    return new StreamableFile(stream, { type: 'application/pdf', disposition: 'inline' });
  }
}`,
        },
        explanation: t('الـ limits في multer بتحمي قبل الـ buffering، والـ ParseFilePipe بيدي رسالة validation واضحة، و StreamableFile بيرجع من غير ما يحمل الملف.', 'multer limits protect before buffering, ParseFilePipe gives a clear validation message, and StreamableFile returns without loading the file.'),
      },
    ],
    interview: [
      {
        q: t('هتعمل versioning لـ API عام إزاي؟', 'How would you version a public API?'),
        a: t('URI versioning (`/v1`) بـ `enableVersioning`، version جديدة للـ breaking changes بس، الـ handlers المشتركة بـ `@Version([\'1\',\'2\'])`، deprecation headers (`Sunset`) للـ version القديمة، و monitoring لاستخدامها قبل ما أشيلها.', 'URI versioning (`/v1`) via `enableVersioning`, new versions only for breaking changes, shared handlers via `@Version([\'1\',\'2\'])`, deprecation headers (`Sunset`) on old versions, and usage monitoring before removal.'),
        level: 'mid',
        kind: 'system-design',
      },
      {
        q: t('إزاي ترفع ملفات 2GB من غير ما السيرفر يقع؟', 'How do you handle 2 GB uploads without crashing the server?'),
        a: t('ماعديهاش على الـ Node process أصلًا: السيرفر يولّد presigned PUT URL (أو multipart upload) لـ S3، العميل يرفع مباشرة، و S3 event أو callback يبلغ الـ API. لو لازم تعدي، disk storage + streaming مع limits.', 'Do not route them through Node at all: the server issues a presigned PUT URL (or multipart upload) for S3, the client uploads directly, and an S3 event or callback notifies the API. If they must pass through, use disk storage plus streaming with limits.'),
        level: 'advanced',
        kind: 'system-design',
      },
    ],
    related: ['nestjs-controllers-routing', 'nestjs-pipes-exception-filters', 'nestjs-interceptors', 'api-design'],
    realWorld: [
      t('Stripe و GitHub بيستخدموا versioning بالـ header أو التاريخ؛ أغلب الـ startups بتستخدم `/v1`.', 'Stripe and GitHub version by header or date; most startups use `/v1`.'),
      t('تصدير التقارير (CSV/Excel) في الـ dashboards دايمًا بالـ streaming.', 'Report exports (CSV/Excel) in dashboards are always streamed.'),
    ],
  },
];

export default lessons;
