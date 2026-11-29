import { t, p, h, code, diagram, table, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ───────────────────────────── Utility types ─────────────────────────────
  {
    id: 'typescript-utility-types',
    title: t('الـ Utility Types المدمجة', 'Built-in Utility Types'),
    summary: t(
      'الـ utility types اللي بتستخدمها كل يوم: Partial و Required و Readonly و Pick و Omit و Record و Exclude و Extract و NonNullable و ReturnType و Parameters و Awaited — وإمتى تستخدم كل واحدة.',
      'The utility types you use daily: Partial, Required, Readonly, Pick, Omit, Record, Exclude, Extract, NonNullable, ReturnType, Parameters and Awaited — and when to reach for each.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['typescript-type-operators'],
    objectives: [
      t('تحوّل object types بـ Partial و Required و Readonly و Pick و Omit و Record', 'Transform object types with Partial, Required, Readonly, Pick, Omit and Record'),
      t('تفلتر unions بـ Exclude و Extract و NonNullable', 'Filter unions with Exclude, Extract and NonNullable'),
      t('تستخرج types من functions بـ ReturnType و Parameters و Awaited', 'Extract types from functions with ReturnType, Parameters and Awaited'),
      t('تبني DTOs حقيقية (create/update) من model واحد', 'Build real DTOs (create/update) from a single model'),
    ],
    sections: [
      sec('why', t('ليه Utility Types؟', 'Why utility types?'), [
        p(
          "بص، في أي app حقيقي عندك `User` model، وبعدين محتاج: نسخة للـ create من غير `id`، نسخة للـ update كل حاجة فيها optional، نسخة للعرض من غير `passwordHash`. لو كتبتهم بإيدك هيبقوا 4 interfaces وهيختلفوا عن بعض مع الوقت. الـ utility types بتشتقهم من **مصدر واحد**، فلو ضفت field للـ User كل حاجة بتتحدّث.",
          "In any real app you have a `User` model and then need: a create version without `id`, an update version where everything is optional, a display version without `passwordHash`. Hand-written, that is four interfaces drifting apart. Utility types derive them from **one source**, so adding a field to User updates everything.",
        ),
        code('typescript', `
          interface User {
            id: string;
            email: string;
            name: string;
            passwordHash: string;
            role: 'admin' | 'customer';
            createdAt: Date;
          }

          type CreateUserDto = Omit<User, 'id' | 'createdAt' | 'passwordHash'> & { password: string };
          type UpdateUserDto = Partial<Omit<User, 'id' | 'createdAt'>>;
          type PublicUser    = Pick<User, 'id' | 'name' | 'role'>;
          type FrozenUser    = Readonly<User>;
        `, {
          notes: [
            [10, '`Omit` بيشيل keys، والـ `&` بيضيف `password` الخام اللي جاي من الـ form.', '`Omit` removes keys and `&` adds the raw `password` from the form.'],
            [11, 'التركيب: الأول شيل اللي مينفعش يتعدل، وبعدين خلّي الباقي optional.', 'Composition: first remove non-editable fields, then make the rest optional.'],
            [12, '`Pick` عكس `Omit`: بيختار keys محددة.', '`Pick` is the opposite of `Omit`: it selects specific keys.'],
          ],
        }),
        diagram(`
          flowchart TD
            U["User"] --> C["CreateUserDto = Omit + password"]
            U --> UP["UpdateUserDto = Partial of Omit"]
            U --> P["PublicUser = Pick"]
            U --> R["Readonly User"]
        `, t('كل الـ DTOs متشتقة من model واحد.', 'All DTOs derived from one model.')),
      ]),
      sec('object-utilities', t('Utilities للـ objects', 'Object utilities'), [
        table(
          [t('الـ Utility', 'Utility'), t('بيعمل إيه', 'What it does'), t('استخدام شائع', 'Common use')],
          ['`Partial<T>`', t('كل الـ properties optional', 'All properties optional'), t('PATCH bodies، form state', 'PATCH bodies, form state')],
          ['`Required<T>`', t('كل الـ properties required', 'All properties required'), t('config بعد ما تحط الـ defaults', 'Config after defaults are applied')],
          ['`Readonly<T>`', t('كل الـ properties readonly (سطحي)', 'All properties readonly (shallow)'), t('state و props', 'State and props')],
          ['`Pick<T, K>`', t('بياخد keys معينة', 'Keeps selected keys'), t('view models', 'View models')],
          ['`Omit<T, K>`', t('بيشيل keys معينة', 'Removes selected keys'), t('DTOs من غير id', 'DTOs without id')],
          ['`Record<K, V>`', t('object الـ keys بتاعه K والقيم V', 'Object with keys K and values V'), t('lookup maps', 'Lookup maps')],
        ),
        code('typescript', `
          interface Options { baseUrl: string; timeout?: number; retries?: number }

          const defaults: Required<Omit<Options, 'baseUrl'>> = { timeout: 5000, retries: 2 };

          function createClient(opts: Options): Required<Options> {
            return { ...defaults, ...opts } as Required<Options>;
          }

          type Status = 'pending' | 'paid' | 'shipped';
          const statusLabel: Record<Status, string> = {
            pending: 'Waiting for payment',
            paid: 'Paid',
            shipped: 'On the way',
          };
        `, {
          notes: [
            [3, 'الـ defaults لازم تغطي كل الـ optional fields — `Required` بيضمن ده.', 'Defaults must cover every optional field — `Required` guarantees it.'],
            [10, '`Record<Status, string>` بيجبرك تكتب label لكل status. لو ضفت status جديد ونسيته = error.', '`Record<Status, string>` forces a label for each status; add a status and forget it = error.'],
          ],
        }),
        warn(
          "`Readonly<T>` سطحي: `Readonly<{ tags: string[] }>` بيمنع `obj.tags = []` بس مش بيمنع `obj.tags.push('x')`. للـ deep immutability محتاج `ReadonlyArray` أو type مخصص (شوف [[typescript-mapped-conditional]]).",
          "`Readonly<T>` is shallow: `Readonly<{ tags: string[] }>` prevents `obj.tags = []` but not `obj.tags.push('x')`. Deep immutability needs `ReadonlyArray` or a custom type (see [[typescript-mapped-conditional]]).",
        ),
        mistake(
          "`Omit` مش بيعمل check إن الـ key موجود: `Omit<User, 'emial'>` بيعدي عادي وبيرجّع User كامل. لو عايز strict، اعمل `type StrictOmit<T, K extends keyof T> = Omit<T, K>`.",
          "`Omit` does not check that the key exists: `Omit<User, 'emial'>` silently returns the full User. For strictness define `type StrictOmit<T, K extends keyof T> = Omit<T, K>`.",
        ),
      ]),
      sec('union-utilities', t('Utilities للـ unions', 'Union utilities'), [
        code('typescript', `
          type Event = 'click' | 'scroll' | 'keydown' | 'keyup';

          type KeyEvent    = Extract<Event, \`key\${string}\`>;   // 'keydown' | 'keyup'
          type NonKeyEvent = Exclude<Event, KeyEvent>;          // 'click' | 'scroll'

          type MaybeUser = User | null | undefined;
          type DefinitelyUser = NonNullable<MaybeUser>;          // User

          type Action =
            | { type: 'add'; item: string }
            | { type: 'remove'; id: number }
            | { type: 'clear' };
          type RemoveAction = Extract<Action, { type: 'remove' }>;
        `, {
          notes: [
            [3, '`Extract` بيسيب الأعضاء اللي assignable للـ type التاني — هنا template literal type.', '`Extract` keeps members assignable to the second type — here a template literal type.'],
            [4, '`Exclude` بيشيلهم.', '`Exclude` removes them.'],
            [13, 'مفيد جداً تجيب action واحد من union الـ actions في reducer.', 'Great for pulling one action out of a reducer\'s action union.'],
          ],
        }),
        info(
          "`Exclude` و `Extract` بيشتغلوا على الـ **unions** (بيفلتروا أعضاء). `Omit` و `Pick` بيشتغلوا على الـ **object properties**. الخلط بينهم غلطة مشهورة.",
          "`Exclude` and `Extract` operate on **unions** (filtering members). `Omit` and `Pick` operate on **object properties**. Mixing them up is a classic mistake.",
        ),
      ]),
      sec('function-utilities', t('Utilities للـ functions والـ Promises', 'Function and Promise utilities'), [
        code('typescript', `
          async function fetchOrders(userId: string, opts: { page: number; status?: string }) {
            return [{ id: 'o1', total: 250 }];
          }

          type FetchArgs   = Parameters<typeof fetchOrders>;            // [string, { page: number; status?: string }]
          type FetchOpts   = Parameters<typeof fetchOrders>[1];
          type FetchResult = ReturnType<typeof fetchOrders>;            // Promise<{ id: string; total: number }[]>
          type Orders      = Awaited<ReturnType<typeof fetchOrders>>;   // { id: string; total: number }[]

          class ApiClient { constructor(public baseUrl: string, public token?: string) {} }
          type ClientArgs = ConstructorParameters<typeof ApiClient>;   // [string, string?]
          type Client     = InstanceType<typeof ApiClient>;
        `, {
          notes: [
            [6, 'تقدر تعمل indexed access على الـ tuple عشان تجيب parameter واحد.', 'Index into the tuple to get a single parameter.'],
            [8, '`Awaited` بيفك الـ Promise (حتى لو nested).', '`Awaited` unwraps the Promise (even nested ones).'],
          ],
        }),
        p(
          "ده مفيد جداً لما تستخدم مكتبة مابتصدّرش الـ types بتاعتها: بدل ما تخمّن، `Parameters<typeof libFn>[0]` بتجيبلك الـ options type بالظبط.",
          "This is invaluable when a library does not export its types: instead of guessing, `Parameters<typeof libFn>[0]` gives you the exact options type.",
        ),
        table(
          ['Utility', t('النتيجة', 'Result')],
          ['`Parameters<F>`', t('tuple الـ parameters', 'Tuple of parameters')],
          ['`ReturnType<F>`', t('الـ return type', 'Return type')],
          ['`Awaited<T>`', t('القيمة جوه الـ Promise', 'Value inside the Promise')],
          ['`ConstructorParameters<C>`', t('tuple الـ constructor args', 'Constructor argument tuple')],
          ['`InstanceType<C>`', t('type الـ instance', 'Instance type')],
          ['`NoInfer<T>` (5.4+)', t('بيمنع الـ inference من الموقع ده', 'Blocks inference from that position')],
        ),
        version(
          "TypeScript 5.4 ضاف `NoInfer<T>`: `function pick<T extends string>(opts: T[], def: NoInfer<T>)` بيخلي الـ T يتستنتج من `opts` بس، فـ `pick(['a','b'], 'c')` تبقى error.",
          "TypeScript 5.4 added `NoInfer<T>`: `function pick<T extends string>(opts: T[], def: NoInfer<T>)` infers T only from `opts`, so `pick(['a','b'], 'c')` errors.",
        ),
        best(
          "ابدأ دايماً من model واحد (أو من types متولدة من الـ backend schema) واشتق الباقي. لو لقيت نفسك بتكتب نفس الـ fields في أكتر من interface، فكّر في utility type.",
          "Always start from one model (or types generated from the backend schema) and derive the rest. If you are retyping the same fields in multiple interfaces, reach for a utility type.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الفرق بين `Omit` و `Exclude`؟', 'What is the difference between `Omit` and `Exclude`?'),
        options: [
          t('مفيش فرق', 'None'),
          t('`Omit` بيشيل properties من object و `Exclude` بيشيل أعضاء من union', '`Omit` removes object properties; `Exclude` removes union members'),
          t('`Exclude` للـ objects و `Omit` للـ unions', '`Exclude` is for objects and `Omit` for unions'),
        ],
        answer: 1,
        explanation: t('واحد على مستوى الـ keys والتاني على مستوى أعضاء الـ union.', 'One works on keys, the other on union members.'),
        difficulty: 'beginner',
      },
      {
        q: t('إزاي تجيب نوع البيانات اللي بترجعها async function `load`؟', 'How do you get the resolved data type of an async function `load`?'),
        options: [t('`ReturnType<load>`', '`ReturnType<load>`'), t('`Awaited<ReturnType<typeof load>>`', '`Awaited<ReturnType<typeof load>>`'), t('`Promise<typeof load>`', '`Promise<typeof load>`')],
        answer: 1,
        explanation: t('`ReturnType` بيرجّع Promise، و `Awaited` بيفكه.', '`ReturnType` yields a Promise and `Awaited` unwraps it.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`Readonly<{ tags: string[] }>` — أنهي سطر بيعدي؟', '`Readonly<{ tags: string[] }>` — which line compiles?'),
        options: [t('`o.tags = []`', '`o.tags = []`'), t("`o.tags.push('x')`", "`o.tags.push('x')`"), t('ولا واحد', 'Neither')],
        answer: 1,
        explanation: t('الـ Readonly سطحي، الـ array نفسه لسه mutable.', 'Readonly is shallow; the array itself is still mutable.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('DTOs لـ Product API', 'DTOs for a Product API'),
        difficulty: 'intermediate',
        requirements: [
          t('`Product` فيه id و name و price و stock و createdAt', '`Product` has id, name, price, stock and createdAt'),
          t('`CreateProduct` من غير id و createdAt', '`CreateProduct` without id and createdAt'),
          t('`UpdateProduct` = id required والباقي optional', '`UpdateProduct` = id required, everything else optional'),
          t('`StockMap` = Record من الـ id للـ stock', '`StockMap` = a Record from id to stock'),
        ],
        solution: {
          lang: 'typescript',
          code: `interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  createdAt: Date;
}

type CreateProduct = Omit<Product, 'id' | 'createdAt'>;
type UpdateProduct = Pick<Product, 'id'> & Partial<Omit<Product, 'id' | 'createdAt'>>;
type StockMap = Record<Product['id'], Product['stock']>;

const patch: UpdateProduct = { id: 'p1', price: 99 }; // OK
// const bad: UpdateProduct = { price: 99 };           // Error: id missing`,
        },
        explanation: t('التركيب بـ `&` بين Pick و Partial هو الـ pattern المعتاد للـ PATCH.', 'Combining Pick and Partial with `&` is the standard PATCH pattern.'),
      },
    ],
    interview: [
      {
        q: t('اكتب `Partial` بنفسك.', 'Implement `Partial` yourself.'),
        a: t(
          "`type MyPartial<T> = { [K in keyof T]?: T[K] }` — mapped type بيلف على كل key ويضيف `?`. ونفس الفكرة `Readonly` بـ `readonly` و `Required` بـ `-?`.",
          "`type MyPartial<T> = { [K in keyof T]?: T[K] }` — a mapped type iterating every key and adding `?`. Likewise `Readonly` uses `readonly` and `Required` uses `-?`.",
        ),
        level: 'mid',
        kind: 'coding',
        followUps: [t('إزاي تعمل DeepPartial؟', 'How would you write DeepPartial?')],
      },
      {
        q: t('مكتبة مش بتصدّر type الـ options بتاعتها. تعمل إيه؟', 'A library does not export its options type. What do you do?'),
        a: t(
          "`type Opts = Parameters<typeof libFn>[0]` — بتستخرجه من الـ function signature. ولو return type: `Awaited<ReturnType<typeof libFn>>`.",
          "`type Opts = Parameters<typeof libFn>[0]` — extract it from the function signature. For the return: `Awaited<ReturnType<typeof libFn>>`.",
        ),
        level: 'junior',
        kind: 'scenario',
      },
    ],
    related: ['typescript-mapped-conditional', 'typescript-type-operators', 'typescript-interfaces', 'api-design'],
    realWorld: [
      t('Form libraries: الـ initial values `Partial<FormValues>`.', 'Form libraries: initial values typed as `Partial<FormValues>`.'),
      t('NestJS و Angular DTOs: `PartialType(CreateDto)` نفس فكرة `Partial`.', 'NestJS and Angular DTOs: `PartialType(CreateDto)` mirrors `Partial`.'),
      t('`Record<Locale, Messages>` في الـ i18n و `Record<Status, Color>` في الـ badges.', '`Record<Locale, Messages>` for i18n and `Record<Status, Color>` for badges.'),
    ],
  },

  // ─────────────────────── Mapped & conditional types ───────────────────────
  {
    id: 'typescript-mapped-conditional',
    title: t('الـ Mapped Types والـ Conditional Types و infer', 'Mapped Types, Conditional Types and infer'),
    summary: t(
      'البرمجة على مستوى الـ types: mapped types مع الـ modifiers والـ key remapping، الـ conditional types والـ distributive behavior، `infer`، والـ template literal types — بأمثلة عملية.',
      'Programming at the type level: mapped types with modifiers and key remapping, conditional types and distribution, `infer`, and template literal types — with practical examples.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    prerequisites: ['typescript-utility-types', 'typescript-generics'],
    objectives: [
      t('تكتب mapped types وتستخدم `readonly` و `?` و `-?` و `as`', 'Write mapped types using `readonly`, `?`, `-?` and `as`'),
      t('تفهم الـ conditional types والـ distribution على الـ unions', 'Understand conditional types and distribution over unions'),
      t('تستخدم `infer` عشان تستخرج types من جوه types تانية', 'Use `infer` to extract types from inside other types'),
      t('تبني template literal types لـ event names و routes', 'Build template literal types for event names and routes'),
    ],
    sections: [
      sec('mapped', t('الـ Mapped types', 'Mapped types'), [
        p(
          "الـ mapped type هو `for` loop على الـ keys: `{ [K in keyof T]: ... }`. كل الـ utility types زي `Partial` و `Readonly` مكتوبة بالطريقة دي. تقدر تضيف modifiers (`readonly`, `?`) أو تشيلها بـ `-`.",
          "A mapped type is a `for` loop over keys: `{ [K in keyof T]: ... }`. Utilities like `Partial` and `Readonly` are written this way. You can add modifiers (`readonly`, `?`) or remove them with `-`.",
        ),
        code('typescript', `
          type MyReadonly<T> = { readonly [K in keyof T]: T[K] };
          type Mutable<T>    = { -readonly [K in keyof T]: T[K] };
          type MyRequired<T> = { [K in keyof T]-?: T[K] };

          type Flags<T> = { [K in keyof T]: boolean };

          interface Settings { darkMode: string; language: string }
          type SettingsDirty = Flags<Settings>;   // { darkMode: boolean; language: boolean }
        `, {
          notes: [
            [2, '`-readonly` بيشيل الـ readonly modifier.', '`-readonly` removes the readonly modifier.'],
            [3, '`-?` بيشيل الـ optional — ده بالظبط تعريف `Required`.', '`-?` removes optionality — exactly how `Required` is defined.'],
            [8, 'مفيد في الـ forms: تعرف أنهي field اتعدّل.', 'Handy in forms: track which field was edited.'],
          ],
        }),
        h('Key remapping بـ as', 'Key remapping with as'),
        code('typescript', `
          type Getters<T> = {
            [K in keyof T as \`get\${Capitalize<string & K>}\`]: () => T[K];
          };

          interface Person { name: string; age: number }
          type PersonGetters = Getters<Person>;
          // { getName: () => string; getAge: () => number }

          type OnlyStrings<T> = { [K in keyof T as T[K] extends string ? K : never]: T[K] };
          type S = OnlyStrings<{ id: number; title: string; slug: string }>; // { title: string; slug: string }
        `, {
          notes: [
            [2, '`as` بيغيّر اسم الـ key. الـ `string & K` عشان `Capitalize` محتاج string (الـ keys ممكن تبقى symbol).', '`as` renames the key. `string & K` is needed because `Capitalize` requires a string (keys may be symbols).'],
            [9, 'لو رجعت `never` في الـ `as` الـ key بيتشال — طريقة لفلترة properties حسب الـ type بتاعها.', 'Returning `never` in `as` drops the key — a way to filter properties by value type.'],
          ],
        }),
        version('Key remapping بـ `as` متاح من TypeScript 4.1.', 'Key remapping with `as` is available since TypeScript 4.1.'),
      ]),
      sec('conditional', t('الـ Conditional types', 'Conditional types'), [
        p(
          "الـ conditional type شكله زي الـ ternary: `T extends U ? X : Y`. معناه \"لو T assignable لـ U يبقى X غير كده Y\". ولما T يبقى **naked type parameter** والـ input union، الـ condition بيتطبق على كل عضو لوحده — ده اسمه **distributive conditional type**.",
          "A conditional type looks like a ternary: `T extends U ? X : Y` — \"if T is assignable to U then X, else Y\". When T is a **naked type parameter** and the input is a union, the condition applies to each member separately — a **distributive conditional type**.",
        ),
        code('typescript', `
          type IsString<T> = T extends string ? 'yes' : 'no';
          type A = IsString<'hi'>;            // 'yes'
          type B = IsString<string | number>; // 'yes' | 'no'   (distributed)

          type MyExclude<T, U> = T extends U ? never : T;
          type C = MyExclude<'a' | 'b' | 'c', 'a'>;   // 'b' | 'c'

          type ToArray<T> = T extends any ? T[] : never;
          type D = ToArray<string | number>;           // string[] | number[]

          type ToArrayNonDist<T> = [T] extends [any] ? T[] : never;
          type E = ToArrayNonDist<string | number>;    // (string | number)[]
        `, {
          notes: [
            [3, 'الـ union اتقسم: `IsString<string> | IsString<number>`.', 'The union is split: `IsString<string> | IsString<number>`.'],
            [5, 'ده بالظبط تعريف `Exclude` المدمج — الـ `never` بيختفي من الـ union.', 'This is exactly the built-in `Exclude` — `never` vanishes from a union.'],
            [11, 'لف الـ T في tuple `[T]` بيوقف الـ distribution.', 'Wrapping T in a tuple `[T]` turns distribution off.'],
          ],
        }),
        diagram(`
          flowchart LR
            U["IsString of string | number"] --> S1["IsString of string ⇒ 'yes'"]
            U --> S2["IsString of number ⇒ 'no'"]
            S1 --> R["'yes' | 'no'"]
            S2 --> R
        `, t('الـ distribution: الـ condition بيتطبق على كل عضو والنتائج بتتجمع في union.', 'Distribution: the condition is applied per member and results are unioned.')),
      ]),
      sec('infer', t('الـ infer', 'infer'), [
        p(
          "`infer` بيتكتب جوه الـ `extends` بتاع conditional type عشان **تمسك** جزء من الـ type وتديله اسم. ده اللي بيخلي `ReturnType` و `Awaited` و `Parameters` ممكنين.",
          "`infer` appears inside a conditional type's `extends` clause to **capture** part of a type and name it. It is what makes `ReturnType`, `Awaited` and `Parameters` possible.",
        ),
        code('typescript', `
          type MyReturnType<F> = F extends (...args: any[]) => infer R ? R : never;
          type ElementOf<T>    = T extends readonly (infer E)[] ? E : never;
          type Unwrap<T>       = T extends Promise<infer V> ? Unwrap<V> : T;

          type R1 = MyReturnType<() => Date>;          // Date
          type R2 = ElementOf<string[]>;               // string
          type R3 = Unwrap<Promise<Promise<number>>>;  // number

          type RouteParams<S extends string> =
            S extends \`\${string}:\${infer Param}/\${infer Rest}\`
              ? Param | RouteParams<Rest>
              : S extends \`\${string}:\${infer Param}\` ? Param : never;

          type P = RouteParams<'/shops/:shopId/orders/:orderId'>;  // 'shopId' | 'orderId'
        `, {
          notes: [
            [1, '`infer R` بيمسك الـ return type من شكل الـ function.', '`infer R` captures the return type from the function shape.'],
            [3, 'recursive conditional type — بيفك Promises متداخلة.', 'A recursive conditional type that unwraps nested Promises.'],
            [9, 'template literal + infer = parser للـ route params وقت الـ compile. نفس الفكرة اللي React Router و Hono بيستخدموها.', 'Template literal + infer = a compile-time route-param parser — the same idea React Router and Hono use.'],
          ],
        }),
      ]),
      sec('template-literal', t('الـ Template literal types', 'Template literal types'), [
        code('typescript', `
          type Size = 'sm' | 'md' | 'lg';
          type Color = 'primary' | 'danger';
          type ButtonClass = \`btn-\${Color}-\${Size}\`;   // 6 combinations

          type CssVar = \`--\${string}\`;
          const v: CssVar = '--brand-500';                  // OK
          // const bad: CssVar = 'brand';                   // Error

          type EventName<T extends string> = \`on\${Capitalize<T>}\`;
          type Handlers = { [E in 'click' | 'hover' as EventName<E>]: () => void };
          // { onClick: () => void; onHover: () => void }
        `, {
          notes: [
            [3, 'الـ union بيتضرب في بعض: 2 × 3 = 6 literals.', 'Unions multiply: 2 × 3 = 6 literals.'],
            [9, 'intrinsic string types: `Uppercase` و `Lowercase` و `Capitalize` و `Uncapitalize`.', 'Intrinsic string types: `Uppercase`, `Lowercase`, `Capitalize`, `Uncapitalize`.'],
          ],
        }),
        h('DeepReadonly — كل حاجة مع بعض', 'DeepReadonly — everything together'),
        code('typescript', `
          type DeepReadonly<T> =
            T extends (...args: any[]) => any ? T :
            T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } :
            T;

          type State = DeepReadonly<{ user: { name: string; tags: string[] } }>;
          declare const s: State;
          // s.user.name = 'x';      // Error
          // s.user.tags.push('x');  // Error: push does not exist on readonly string[]
        `, {
          notes: [[2, 'الـ functions بنسيبها زي ما هي عشان مانكسرش الـ call signature.', 'Functions are left untouched so their call signatures survive.']],
        }),
        warn(
          "الـ type-level programming قوي بس ممكن يبطّأ الـ editor ويطلع errors مش مفهومة. الـ recursion ليه حد (حوالي 1000 level للـ tail-recursive conditional types). استخدمه في الـ library code والـ shared types، مش في كل component.",
          "Type-level programming is powerful but can slow the editor and produce cryptic errors. Recursion has limits (about 1000 levels for tail-recursive conditional types). Use it in library code and shared types, not in every component.",
        ),
        best(
          "قبل ما تكتب type معقد، دوّر في الـ built-ins وفي مكتبات زي `type-fest`. ولما تكتب واحد، اكتب له type tests بسيطة (`const _check: Expect<Equal<A, B>> = true`) عشان تعرف لو اتكسر.",
          "Before writing a complex type, check the built-ins and libraries like `type-fest`. When you do write one, add simple type tests (`const _check: Expect<Equal<A, B>> = true`) so you notice when it breaks.",
        ),
        mistake(
          "نسيان إن الـ conditional types بتتوزّع: `type NotNull<T> = T extends null ? never : T` شغال صح، بس `type IsNever<T> = T extends never ? true : false` بيرجّع `never` لـ `IsNever<never>` (union فاضي). الحل `[T] extends [never]`.",
          "Forgetting distribution: `type NotNull<T> = T extends null ? never : T` works, but `type IsNever<T> = T extends never ? true : false` returns `never` for `IsNever<never>` (an empty union). The fix is `[T] extends [never]`.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`type X<T> = T extends string ? 1 : 2; X<string | boolean>` = ؟', '`type X<T> = T extends string ? 1 : 2; X<string | boolean>` = ?'),
        options: [t('`1`', '`1`'), t('`2`', '`2`'), t('`1 | 2`', '`1 | 2`')],
        answer: 2,
        explanation: t('بيتوزّع على الـ union: `X<string> | X<boolean>`.', 'Distributive: `X<string> | X<boolean>`.'),
        difficulty: 'advanced',
      },
      {
        q: t('إيه اللي `-?` بيعمله في mapped type؟', 'What does `-?` do in a mapped type?'),
        options: [t('بيضيف optional', 'Adds optional'), t('بيشيل optional', 'Removes optional'), t('بيشيل الـ key', 'Removes the key')],
        answer: 1,
        explanation: t('ده تعريف `Required`.', 'That is how `Required` is defined.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي تفلتر key من mapped type؟', 'How do you drop a key in a mapped type?'),
        options: [t('ترجّع `undefined` كـ value', 'Return `undefined` as the value'), t('ترجّع `never` في الـ `as` clause', 'Return `never` in the `as` clause'), t('تستخدم `delete`', 'Use `delete`')],
        answer: 1,
        explanation: t('الـ key اللي بيتحول لـ `never` بيتشال.', 'Keys remapped to `never` are removed.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('`PromiseValues<T>`', '`PromiseValues<T>`'),
        difficulty: 'advanced',
        requirements: [
          t('خد object كل قيمه Promises وارجع object بنفس الـ keys والقيم مفكوكة', 'Take an object whose values are Promises and return the same keys with unwrapped values'),
          t('اكتب `allObject(obj)` تشتغل زي `Promise.all` بس على object', 'Write `allObject(obj)` that works like `Promise.all` for objects'),
        ],
        hints: [t('mapped type + `Awaited<T[K]>`.', 'Mapped type + `Awaited<T[K]>`.')],
        solution: {
          lang: 'typescript',
          code: `type PromiseValues<T> = { [K in keyof T]: Awaited<T[K]> };

async function allObject<T extends Record<string, unknown>>(obj: T): Promise<PromiseValues<T>> {
  const entries = await Promise.all(
    Object.entries(obj).map(async ([k, v]) => [k, await v] as const),
  );
  return Object.fromEntries(entries) as PromiseValues<T>;
}

const { user, orders } = await allObject({
  user: Promise.resolve({ name: 'Mona' }),
  orders: Promise.resolve([1, 2, 3]),
});
// user: { name: string }, orders: number[]`,
        },
        explanation: t('الـ mapped type بيحافظ على الـ keys، و `Awaited` بيفك كل Promise. الـ cast في الآخر ضروري لأن `Object.fromEntries` بيرجّع type عام.', 'The mapped type keeps the keys and `Awaited` unwraps each Promise. The final cast is needed because `Object.fromEntries` returns a loose type.'),
      },
    ],
    interview: [
      {
        q: t('اشرح `infer` بمثال.', 'Explain `infer` with an example.'),
        a: t(
          "`infer` بيعلن type variable جوه الـ `extends` في conditional type عشان تمسك جزء من الـ type. مثال `type ElementOf<T> = T extends (infer E)[] ? E : never` — لو T array، E بيبقى type العنصر.",
          "`infer` declares a type variable inside a conditional type's `extends` clause to capture part of a type. Example: `type ElementOf<T> = T extends (infer E)[] ? E : never` — if T is an array, E becomes its element type.",
        ),
        level: 'advanced',
        kind: 'concept',
        followUps: [t('اكتب `Parameters` بنفسك.', 'Implement `Parameters` yourself.')],
      },
      {
        q: t('إيه هو الـ distributive conditional type وإزاي توقفه؟', 'What is a distributive conditional type and how do you prevent it?'),
        a: t(
          "لما الـ checked type يبقى naked type parameter والـ input union، الـ condition بيتطبق على كل عضو والنتيجة union. بتوقفه بلف الطرفين في tuple: `[T] extends [U]`.",
          "When the checked type is a naked type parameter and the input is a union, the condition is applied per member and the results are unioned. Prevent it by wrapping both sides in tuples: `[T] extends [U]`.",
        ),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['typescript-utility-types', 'typescript-type-operators', 'typescript-generics'],
    realWorld: [
      t('Typed routers (React Router و TanStack Router) بيستخرجوا الـ params من الـ path string.', 'Typed routers (React Router, TanStack Router) extract params from the path string.'),
      t('ORMs زي Prisma و Drizzle بيبنوا الـ result types من الـ select object.', 'ORMs like Prisma and Drizzle build result types from the select object.'),
      t('Design systems: template literal types زي `btn-${Variant}` عشان الـ class names تبقى typed.', 'Design systems: template literal types such as `btn-${Variant}` for typed class names.'),
    ],
  },
];

export default lessons;
