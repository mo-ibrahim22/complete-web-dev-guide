import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ DTOs والـ Validation', 'DTOs & Validation');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────── 1
  {
    id: 'nestjs-dtos-validationpipe',
    title: t('الـ DTOs والـ ValidationPipe: class-validator و class-transformer', 'DTOs and the ValidationPipe: class-validator and class-transformer'),
    summary: t(
      'يعني إيه DTO، وفرقه عن الـ Entity والـ Interface، وإزاي الـ `ValidationPipe` بيحول الـ JSON لـ class instance ويعمله validate قبل ما يوصل للـ controller، مع `whitelist` و `forbidNonWhitelisted` و `transform`.',
      'What a DTO is, how it differs from an Entity and an Interface, and how the `ValidationPipe` turns JSON into a class instance and validates it before it reaches the controller, with `whitelist`, `forbidNonWhitelisted`, and `transform`.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    group: G,
    prerequisites: ['nestjs-controllers-routing'],
    objectives: [
      t('تعرف الـ DTO وتفرقه عن الـ Entity والـ Interface', 'Define a DTO and distinguish it from an Entity and an Interface'),
      t('تفهم إزاي الـ ValidationPipe بيستخدم class-transformer و class-validator من جوه', 'Understand how the ValidationPipe uses class-transformer and class-validator internally'),
      t('تستخدم أهم الـ built-in validators صح', 'Use the most important built-in validators correctly'),
      t('تفعّل global validation بالإعدادات الآمنة للـ production', 'Enable global validation with production-safe options'),
    ],
    sections: [
      sec('what', t('يعني إيه DTO؟', 'What is a DTO?'), [
        p(
          'الـ **DTO (Data Transfer Object)** هو شكل الداتا اللي بتعدي حدود الـ API — يعني العقد (contract) بينك وبين الـ client. لما حد يبعت `POST /users`، الـ DTO بيقول بالظبط: الـ fields المسموحة إيه، كل واحد نوعه إيه، وإيه القواعد اللي لازم يحققها. بص عليه كإنه فورم البنك: الموظف مش هيقبل الورقة لو خانة الرقم القومي فاضية أو فيها حروف.',
          'A **DTO (Data Transfer Object)** is the shape of data that crosses the API boundary — the contract between you and the client. When someone sends `POST /users`, the DTO states exactly which fields are allowed, the type of each one, and the rules each must satisfy. Think of it as a bank form: the clerk rejects it if the national-ID box is empty or contains letters.',
        ),
        p(
          'في Nest الـ DTO لازم يبقى **class** مش `interface`. السبب: الـ interfaces بتختفي بعد الـ compile لـ JavaScript، فمفيش حاجة في الـ runtime يقدر الـ `ValidationPipe` يقرا منها القواعد. الـ class بيفضل موجود، والـ decorators بتاعة `class-validator` بتسجل الـ metadata عليه.',
          'In Nest a DTO must be a **class**, not an `interface`. Interfaces vanish when TypeScript compiles to JavaScript, so nothing would exist at runtime for the `ValidationPipe` to read rules from. A class survives compilation, and the `class-validator` decorators register metadata on it.',
        ),
        code('typescript', `
          // src/users/dto/create-user.dto.ts
          import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsInt, Min, Max } from 'class-validator';

          export class CreateUserDto {
            @IsEmail()
            email: string;

            @IsString()
            @MinLength(8)
            @MaxLength(72)
            password: string;

            @IsString()
            @MinLength(2)
            name: string;

            @IsOptional()
            @IsInt()
            @Min(13)
            @Max(120)
            age?: number;
          }
        `, {
          notes: [
            [5, 'كل decorator بيسجل قاعدة في الـ metadata storage بتاع class-validator على الـ property دي.', 'Each decorator registers a rule in class-validator\'s metadata storage for this property.'],
            [10, 'الـ 72 مش رقم عشوائي: bcrypt بيتجاهل أي bytes بعد 72.', '72 is not arbitrary: bcrypt ignores bytes beyond 72.'],
            [17, '`@IsOptional()` معناها: لو القيمة `undefined` أو `null` اتجاهل باقي القواعد.', '`@IsOptional()` means: if the value is `undefined` or `null`, skip the remaining rules.'],
          ],
        }),
        table(
          ['', 'DTO', 'Entity', 'Interface'],
          [t('بيمثل إيه', 'Represents'), t('شكل الـ input/output بتاع الـ API', 'API input/output shape'), t('صف في الداتابيز (table/document)', 'A database row (table/document)'), t('type بس للـ compiler', 'A compile-time type only')],
          [t('موجود في الـ runtime؟', 'Exists at runtime?'), t('أيوه (class)', 'Yes (class)'), t('أيوه (class)', 'Yes (class)'), t('لأ', 'No')],
          [t('بيتعمله validate؟', 'Validated?'), t('أيوه بالـ decorators', 'Yes, via decorators'), t('constraints في الداتابيز', 'Database constraints'), t('لأ', 'No')],
          [t('فيه fields حساسة؟', 'Has sensitive fields?'), t('لأ — بتختار اللي يدخل', 'No — you pick what enters'), t('أيوه (passwordHash، deletedAt…)', 'Yes (passwordHash, deletedAt…)'), t('حسب الاستخدام', 'Depends')],
          [t('مثال', 'Example'), 'CreateUserDto', 'User (@Entity)', 'JwtPayload'],
        ),
        mistake(
          'إنك تستقبل الـ Entity نفسه في الـ `@Body()`: `create(@Body() user: User)`. كده الـ client يقدر يبعت `role: "admin"` أو `isVerified: true` ويتحفظوا في الداتابيز (mass assignment). الـ DTO موجود عشان يقفل الباب ده.',
          'Accepting the Entity itself as `@Body()`: `create(@Body() user: User)`. The client can then send `role: "admin"` or `isVerified: true` and have them persisted (mass assignment). The DTO exists precisely to close that door.',
        ),
      ]),
      sec('internals', t('الـ ValidationPipe بيشتغل إزاي من جوه', 'How the ValidationPipe works internally'), [
        p(
          'الـ `ValidationPipe` هو pipe عادي بيتنادى على كل argument في الـ handler. بيعمل 4 خطوات: (1) يشوف الـ metatype — الـ class اللي إنت كاتبه كـ type للـ parameter (بيقراه من `design:paramtypes` اللي TypeScript بيطلعه بسبب `emitDecoratorMetadata`). (2) لو الـ type primitive زي `String` أو `Object` بيعدّيه من غير validation. (3) بيستخدم `plainToInstance()` من class-transformer عشان يحول الـ plain JSON لـ instance من الـ DTO. (4) بينادي `validate()` من class-validator؛ لو فيه errors بيرمي `BadRequestException` بـ messages.',
          'The `ValidationPipe` is an ordinary pipe invoked for every handler argument. It does four steps: (1) reads the metatype — the class you wrote as the parameter type (from `design:paramtypes`, emitted by TypeScript because of `emitDecoratorMetadata`). (2) If the type is a primitive such as `String` or `Object`, it passes the value through unvalidated. (3) It calls class-transformer\'s `plainToInstance()` to turn plain JSON into a DTO instance. (4) It calls class-validator\'s `validate()`; on errors it throws a `BadRequestException` with messages.',
        ),
        diagram(t(`
          flowchart LR
            A["JSON body"] --> B["ValidationPipe.transform"]
            B --> C{"الـ metatype primitive؟"}
            C -- "أيوه" --> H["عدّي القيمة زي ما هي"]
            C -- "لأ" --> D["plainToInstance: JSON إلى CreateUserDto"]
            D --> E["validate: قراءة قواعد الـ decorators"]
            E --> F{"فيه errors؟"}
            F -- "أيوه" --> G["BadRequestException 400"]
            F -- "لأ" --> I["الـ handler بياخد الـ instance"]
        `, `
          flowchart LR
            A["JSON body"] --> B["ValidationPipe.transform"]
            B --> C{"Primitive metatype?"}
            C -- "yes" --> H["Pass value through"]
            C -- "no" --> D["plainToInstance: JSON to CreateUserDto"]
            D --> E["validate: read decorator rules"]
            E --> F{"Errors?"}
            F -- "yes" --> G["BadRequestException 400"]
            F -- "no" --> I["Handler receives instance"]
        `)),
        code('bash', `
          npm i class-validator class-transformer
        `),
        code('typescript', `
          @Controller('users')
          export class UsersController {
            constructor(private readonly users: UsersService) {}

            @Post()
            create(@Body(new ValidationPipe()) dto: CreateUserDto) {
              return this.users.create(dto);
            }
          }
        `, {
          output: `
            POST /users  {"email":"nope","password":"123"}
            → 400
            {
              "message": [
                "email must be an email",
                "password must be longer than or equal to 8 characters",
                "name must be longer than or equal to 2 characters",
                "name must be a string"
              ],
              "error": "Bad Request",
              "statusCode": 400
            }
          `,
        }),
        info(
          'الـ `validate()` بيرجع **كل** الأخطاء مرة واحدة (مش أول واحد بس) عشان الـ frontend يقدر يعلم على كل الـ fields الغلط مرة واحدة. لو عايز توقف عند أول error لكل property استخدم `stopAtFirstError: true`.',
          '`validate()` returns **all** errors at once (not just the first) so the frontend can highlight every invalid field. To stop at the first error per property, use `stopAtFirstError: true`.',
        ),
      ]),
      sec('global', t('الـ Global validation والإعدادات المهمة', 'Global validation and the key options'), [
        p(
          'في أي مشروع حقيقي إنت عايز الـ validation على كل الـ endpoints، فبتسجله global. أحسن طريقة هي عن طريق الـ `APP_PIPE` token في الـ `AppModule` عشان يبقى جوه الـ DI container (ويشتغل في الـ e2e tests). `app.useGlobalPipes()` في `main.ts` شغال برضه بس بره الـ DI.',
          'In any real project you want validation on every endpoint, so you register it globally. The best way is the `APP_PIPE` token in `AppModule`, so it lives inside the DI container (and is applied in e2e tests). `app.useGlobalPipes()` in `main.ts` also works, but outside DI.',
        ),
        code('typescript', `
          // src/app.module.ts
          import { Module, ValidationPipe } from '@nestjs/common';
          import { APP_PIPE } from '@nestjs/core';

          @Module({
            providers: [
              {
                provide: APP_PIPE,
                useValue: new ValidationPipe({
                  whitelist: true,
                  forbidNonWhitelisted: true,
                  transform: true,
                  transformOptions: { enableImplicitConversion: false },
                  validationError: { target: false, value: false },
                }),
              },
            ],
          })
          export class AppModule {}
        `, {
          notes: [
            [10, 'بيشيل أي property مالهاش ولا decorator في الـ DTO.', 'Strips any property that has no decorator in the DTO.'],
            [11, 'بدل ما يشيلها بصمت، يرجع 400 ويقول `property role should not exist`.', 'Instead of silently stripping, returns 400 with `property role should not exist`.'],
            [12, 'الـ handler بياخد instance حقيقي من الـ DTO، والـ `@Param`/`@Query` المكتوبة `number` بتتحول.', 'The handler receives a real DTO instance, and `@Param`/`@Query` typed as `number` get converted.'],
            [14, 'ما ترجعش الـ object الأصلي أو القيمة في الـ error — ممكن يكون فيها password.', 'Do not echo the target object or value in errors — it may contain a password.'],
          ],
        }),
        table(
          [t('الخيار', 'Option'), t('بيعمل إيه', 'What it does'), t('التوصية', 'Recommendation')],
          ['whitelist', t('بيشيل الـ properties اللي مش في الـ DTO', 'Strips properties not declared in the DTO'), t('دايمًا `true`', 'Always `true`')],
          ['forbidNonWhitelisted', t('بيرجع 400 بدل ما يشيل', 'Returns 400 instead of stripping'), t('`true` للـ APIs الداخلية/الصارمة', '`true` for strict/internal APIs')],
          ['transform', t('بيرجع instance ويحول الـ primitives حسب الـ type', 'Returns an instance and converts primitives by type'), t('`true` غالبًا', 'Usually `true`')],
          ['enableImplicitConversion', t('بيحول بناءً على الـ TS type من غير `@Type`', 'Converts based on the TS type without `@Type`'), t('بحذر: `"false"` بتبقى `true`', 'Careful: `"false"` becomes `true`')],
          ['skipMissingProperties', t('بيتجاهل الـ properties الناقصة', 'Skips missing properties'), t('استخدم `PartialType` بدلها', 'Prefer `PartialType` instead')],
          ['errorHttpStatusCode', t('يغير الـ 400', 'Changes the 400'), t('422 لو الـ API convention بتاعتك كده', '422 if your API convention requires it')],
          ['exceptionFactory', t('يبني الـ error response بنفسك', 'Builds the error response yourself'), t('لتوحيد شكل الأخطاء', 'To unify error shape')],
        ),
        warn(
          '`enableImplicitConversion` بيستخدم `Boolean("false")` اللي بترجع `true`. لو عندك query زي `?active=false` استخدم `@Transform(({ value }) => value === \'true\')` بدل ما تعتمد على الـ implicit conversion.',
          '`enableImplicitConversion` uses `Boolean("false")`, which is `true`. For queries like `?active=false`, use `@Transform(({ value }) => value === \'true\')` instead of relying on implicit conversion.',
        ),
      ]),
      sec('validators', t('أهم الـ built-in validators', 'The most important built-in validators'), [
        p(
          'class-validator فيه أكتر من 100 decorator. دول اللي هتستخدمهم 90% من الوقت. لاحظ إن كل decorator بياخد `ValidationOptions` في الآخر زي `{ message, each, groups }`.',
          'class-validator ships 100+ decorators. These are the ones you will use 90% of the time. Every decorator accepts `ValidationOptions` last, such as `{ message, each, groups }`.',
        ),
        table(
          [t('الفئة', 'Category'), 'Decorators'],
          [t('وجود', 'Presence'), '@IsDefined, @IsOptional, @IsNotEmpty, @IsEmpty, @ValidateIf'],
          [t('أنواع', 'Types'), '@IsString, @IsInt, @IsNumber, @IsBoolean, @IsDate, @IsArray, @IsObject, @IsEnum'],
          [t('أرقام', 'Numbers'), '@Min, @Max, @IsPositive, @IsNegative, @IsDivisibleBy'],
          [t('نصوص', 'Strings'), '@Length, @MinLength, @MaxLength, @Matches, @IsEmail, @IsUrl, @IsUUID, @IsPhoneNumber, @IsStrongPassword, @IsISO8601'],
          [t('مصفوفات', 'Arrays'), '@ArrayMinSize, @ArrayMaxSize, @ArrayUnique, @ArrayNotEmpty'],
          [t('متداخل', 'Nested'), '@ValidateNested + @Type (class-transformer)'],
        ),
        code('typescript', `
          export enum OrderStatus { Pending = 'pending', Paid = 'paid', Shipped = 'shipped' }

          export class CreateProductDto {
            @IsString()
            @IsNotEmpty()
            @MaxLength(120)
            title: string;

            @IsNumber({ maxDecimalPlaces: 2 })
            @IsPositive()
            price: number;

            @IsEnum(OrderStatus, { message: 'status must be one of: pending, paid, shipped' })
            status: OrderStatus;

            @IsArray()
            @ArrayMaxSize(10)
            @IsString({ each: true })
            tags: string[];

            @Matches(/^[A-Z]{3}-\\d{4}$/, { message: 'sku must look like ABC-1234' })
            sku: string;

            @IsUrl({ protocols: ['https'], require_protocol: true })
            @IsOptional()
            imageUrl?: string;
          }
        `, {
          notes: [
            [10, '`maxDecimalPlaces` بيمنع `19.999` — مهم للفلوس.', '`maxDecimalPlaces` rejects `19.999` — important for money.'],
            [20, '`each: true` بيطبق الـ validator على كل عنصر في الـ array.', '`each: true` applies the validator to every array element.'],
            [22, 'الـ backslash متضاعف هنا عشان إحنا جوه template literal.', 'The backslash is doubled here only because we are inside a template literal.'],
          ],
        }),
        tip(
          'ترتيب الـ decorators مش بيفرق في التنفيذ (كلهم بيتنفذوا)، لكن خلي `@IsOptional()` في الأول أو الآخر بشكل ثابت في الـ codebase عشان القراءة.',
          'Decorator order does not affect execution (all run), but keep `@IsOptional()` consistently first or last across the codebase for readability.',
        ),
      ]),
      sec('transform', t('class-transformer و الـ transform: true', 'class-transformer and transform: true'), [
        p(
          'من غير `transform: true` الـ handler بياخد الـ plain object الأصلي (حتى لو الـ type مكتوب `CreateUserDto`)، يعني `dto instanceof CreateUserDto` بـ `false` والـ methods اللي في الـ class مش موجودة. مع `transform: true` بتاخد instance حقيقي، والـ params بتتحول: `@Param(\'id\') id: number` بيوصل رقم.',
          'Without `transform: true` the handler receives the original plain object (even though the type says `CreateUserDto`), so `dto instanceof CreateUserDto` is `false` and class methods are missing. With `transform: true` you get a real instance, and params are converted: `@Param(\'id\') id: number` arrives as a number.',
        ),
        code('typescript', `
          import { Transform, Type } from 'class-transformer';

          export class ListUsersQuery {
            @Type(() => Number)
            @IsInt()
            @Min(1)
            page: number = 1;

            @Type(() => Number)
            @IsInt()
            @Min(1)
            @Max(100)
            limit: number = 20;

            @IsOptional()
            @Transform(({ value }) => String(value).trim().toLowerCase())
            @IsEmail()
            email?: string;

            @IsOptional()
            @Transform(({ value }) => value === 'true' || value === true)
            @IsBoolean()
            active?: boolean;
          }

          @Get()
          list(@Query() query: ListUsersQuery) {
            return this.users.list(query); // query.page is a number, defaults applied
          }
        `, {
          notes: [
            [4, '`@Type` بيقول لـ class-transformer يحول الـ string لـ Number قبل الـ validation.', '`@Type` tells class-transformer to convert the string to Number before validation.'],
            [7, 'الـ default value بيشتغل لأن `plainToInstance` بيعمل `new ListUsersQuery()` الأول.', 'The default works because `plainToInstance` calls `new ListUsersQuery()` first.'],
            [16, '`@Transform` بيتنفذ قبل الـ validators — تقدر تعمل normalize (trim/lowercase).', '`@Transform` runs before validators — use it to normalize (trim/lowercase).'],
          ],
          output: `
            GET /users?page=2&active=false
            → query = ListUsersQuery { page: 2, limit: 20, active: false }
          `,
        }),
        best(
          'استخدم `transform: true` global، وحط `@Type(() => Number)` صريح على أي رقم جاي من query/params بدل الـ implicit conversion. كده كل conversion واضح وقت المراجعة.',
          'Use `transform: true` globally, and put explicit `@Type(() => Number)` on any number coming from query/params rather than implicit conversion. Every conversion is then visible in code review.',
        ),
      ]),
      sec('errors', t('شكل الأخطاء وتوحيده', 'Error shape and unifying it'), [
        p(
          'الـ default بيرجع array من strings. الـ frontends غالبًا محتاجة تعرف الـ field نفسه عشان تعلم عليه. الـ `exceptionFactory` بيديك الـ `ValidationError[]` الخام (فيها `property` و `constraints` و `children`) تبني منها الشكل اللي يناسبك.',
          'The default returns an array of strings. Frontends usually need the field name to highlight it. `exceptionFactory` hands you the raw `ValidationError[]` (with `property`, `constraints`, and `children`) to build whatever shape suits you.',
        ),
        code('typescript', `
          import { BadRequestException, ValidationError, ValidationPipe } from '@nestjs/common';

          function flatten(errors: ValidationError[], parent = ''): Record<string, string[]> {
            return errors.reduce((acc, err) => {
              const path = parent ? parent + '.' + err.property : err.property;
              if (err.constraints) acc[path] = Object.values(err.constraints);
              if (err.children?.length) Object.assign(acc, flatten(err.children, path));
              return acc;
            }, {} as Record<string, string[]>);
          }

          export const validationPipe = new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
            exceptionFactory: (errors) =>
              new BadRequestException({ code: 'VALIDATION_FAILED', fields: flatten(errors) }),
          });
        `, {
          output: `
            {
              "code": "VALIDATION_FAILED",
              "fields": {
                "email": ["email must be an email"],
                "address.city": ["city should not be empty"]
              }
            }
          `,
        }),
        mistake(
          'إنك تعمل validation يدوي جوه الـ service بـ `if (!dto.email.includes(\'@\'))`. كده الـ validation متفرقة، مش موحدة الشكل، ومش بتظهر في Swagger. خلي الـ DTO مسؤول عن الـ shape، والـ service مسؤول عن الـ business rules (زي "الإيميل ده مسجل قبل كده").',
          'Hand-validating inside the service with `if (!dto.email.includes(\'@\'))`. Validation becomes scattered, inconsistently shaped, and invisible to Swagger. Let the DTO own the shape and the service own business rules (such as "this email is already registered").',
        ),
        ul(
          ['**Shape validation** (نوع، طول، format) → الـ DTO.', '**Shape validation** (type, length, format) → the DTO.'],
          ['**Business validation** (الرصيد كفاية؟ الإيميل متكرر؟) → الـ service، وترمي `ConflictException` أو `UnprocessableEntityException`.', '**Business validation** (enough balance? duplicate email?) → the service, throwing `ConflictException` or `UnprocessableEntityException`.'],
          ['**Integrity** (unique، foreign key) → الداتابيز كخط دفاع أخير.', '**Integrity** (unique, foreign key) → the database as the last line of defense.'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه الـ DTO في Nest لازم يبقى class مش interface؟', 'Why must a Nest DTO be a class rather than an interface?'),
        options: [t('الـ classes أسرع', 'Classes are faster'), t('الـ interfaces بتختفي في الـ runtime فمفيش metadata يتقري', 'Interfaces disappear at runtime, so there is no metadata to read'), t('Nest مش بيدعم interfaces', 'Nest does not support interfaces'), t('عشان Swagger بس', 'Only for Swagger')],
        answer: 1,
        explanation: t('الـ ValidationPipe بيحتاج الـ metatype والـ decorators في الـ runtime.', 'The ValidationPipe needs the metatype and decorators at runtime.'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ client بعت `{ "email": "a@b.com", "role": "admin" }` والـ DTO مافيهوش `role`، مع `whitelist: true` بس. إيه اللي يحصل؟', 'A client sends `{ "email": "a@b.com", "role": "admin" }`, the DTO has no `role`, and only `whitelist: true` is set. What happens?'),
        options: [t('400', '400'), t('`role` بيتشال بصمت', '`role` is silently stripped'), t('`role` بيوصل للـ service', '`role` reaches the service'), t('500', '500')],
        answer: 1,
        explanation: t('`whitelist` بيشيل؛ `forbidNonWhitelisted` هو اللي بيرجع 400.', '`whitelist` strips; `forbidNonWhitelisted` is what returns 400.'),
        difficulty: 'beginner',
      },
      {
        q: t('مع `transform: false`، `dto instanceof CreateUserDto` بترجع إيه؟', 'With `transform: false`, what does `dto instanceof CreateUserDto` return?'),
        options: ['true', 'false', 'undefined', t('error', 'An error')],
        answer: 1,
        explanation: t('الـ pipe بيعمل validate على instance مؤقت بس بيرجع الـ plain object الأصلي.', 'The pipe validates a temporary instance but returns the original plain object.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`?active=false` مع `enableImplicitConversion` و `active: boolean` بيبقى إيه؟', 'What does `?active=false` become with `enableImplicitConversion` and `active: boolean`?'),
        options: ['false', 'true', '"false"', 'undefined'],
        answer: 1,
        explanation: t('`Boolean("false") === true` — لازم `@Transform` صريح.', '`Boolean("false") === true` — use an explicit `@Transform`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('DTO لتسجيل مستخدم', 'A sign-up DTO'),
        difficulty: 'beginner',
        requirements: [
          t('email صالح ويتعمله trim و lowercase', 'Valid email, trimmed and lowercased'),
          t('password من 8 لـ 72 حرف فيه حرف كبير ورقم', 'Password of 8–72 chars containing an uppercase letter and a digit'),
          t('`acceptTerms` لازم تبقى `true` بالظبط', '`acceptTerms` must be exactly `true`'),
          t('أي field زيادة يرجع 400', 'Any extra field returns 400'),
        ],
        hints: [t('بص على `@Equals(true)` و `@Matches`.', 'Look at `@Equals(true)` and `@Matches`.')],
        solution: {
          lang: 'typescript',
          code: `export class SignUpDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail()
  email: string;

  @IsString()
  @Length(8, 72)
  @Matches(/(?=.*[A-Z])(?=.*\\d)/, { message: 'password needs an uppercase letter and a digit' })
  password: string;

  @Equals(true, { message: 'you must accept the terms' })
  acceptTerms: boolean;
}

// app.module.ts
{ provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }) }`,
        },
        explanation: t('الـ `@Transform` بيعمل normalize قبل `@IsEmail`، و `forbidNonWhitelisted` بيرفض أي field مش متعرف.', '`@Transform` normalizes before `@IsEmail`, and `forbidNonWhitelisted` rejects undeclared fields.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين DTO و Entity، وليه ما نستخدمش الـ Entity كـ body؟', 'Explain DTO vs Entity, and why not use the Entity as the request body?'),
        a: t('الـ DTO هو عقد الـ API (اللي الـ client مسموح يبعته/يشوفه)، والـ Entity هو شكل التخزين. لو استقبلت الـ Entity مباشرة بتفتح mass assignment (`role`، `balance`)، وبتربط الـ API بالـ schema فأي تغيير في الداتابيز يكسر الـ clients. الـ DTO بيفصل الاتنين ويحدد القواعد.', 'The DTO is the API contract (what clients may send/see); the Entity is the storage shape. Accepting the Entity directly opens mass assignment (`role`, `balance`) and couples the API to the schema, so any DB change breaks clients. The DTO decouples them and carries the rules.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إيه اللي بيحصل بالظبط جوه `ValidationPipe.transform()`؟', 'What exactly happens inside `ValidationPipe.transform()`?'),
        a: t('بيقرا الـ metatype من الـ `ArgumentMetadata`، لو primitive بيرجع القيمة. غير كده `plainToInstance(metatype, value)`، بعدين `validate(instance, options)`. لو فيه errors بينادي `exceptionFactory` (default `BadRequestException`). لو `transform: true` بيرجع الـ instance، غير كده الـ value الأصلي.', 'It reads the metatype from `ArgumentMetadata`; if primitive it returns the value. Otherwise `plainToInstance(metatype, value)`, then `validate(instance, options)`. On errors it calls `exceptionFactory` (default `BadRequestException`). If `transform: true` it returns the instance, otherwise the original value.'),
        level: 'mid',
        kind: 'concept',
        followUps: [t('ليه `@Body() body: any` مش بيتعمله validate؟', 'Why is `@Body() body: any` not validated?')],
      },
      {
        q: t('فين تحط validation زي "الإيميل مش مسجل قبل كده"؟', 'Where do you put a rule like "this email is not already registered"?'),
        a: t('ده business rule محتاج داتابيز، فمكانه الـ service (ويرمي `ConflictException`)، مع unique index في الداتابيز عشان الـ race conditions. ممكن تعمله custom async validator، بس خلي بالك إنه مش بيحميك من الـ race.', 'It is a business rule that needs the database, so it belongs in the service (throwing `ConflictException`), backed by a unique index for race conditions. A custom async validator is possible, but it does not protect against races.'),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-validation-advanced', 'nestjs-pipes-exception-filters', 'nestjs-controllers-routing', 'api-design'],
    realWorld: [
      t('أي signup/checkout form: الـ DTO بيمنع إن حد يبعت `price: 0` أو `role: admin` مع الطلب.', 'Any signup/checkout form: the DTO prevents someone from sending `price: 0` or `role: admin` with the request.'),
      t('`@nestjs/swagger` بيقرا نفس الـ DTOs ويطلع الـ OpenAPI schema، فالـ docs والـ validation دايمًا متطابقين.', '`@nestjs/swagger` reads the same DTOs to produce the OpenAPI schema, so docs and validation always match.'),
    ],
  },
];

export default lessons;
