import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-typescript',
    title: t('أسئلة إنترفيو: TypeScript', 'Interview Questions: TypeScript'),
    summary: t(
      'الـ structural typing، `any` vs `unknown`، الـ narrowing، الـ generics، الـ utility types، والـ conditional/mapped types.',
      'Structural typing, `any` vs `unknown`, narrowing, generics, utility types, and conditional/mapped types.',
    ),
    difficulty: 'intermediate',
    minutes: 25,
    group: t('اللغات', 'Languages'),
    prerequisites: ['typescript'],
    objectives: [
      t('تشرح الـ type system بتاع TS وحدوده في الـ runtime', 'Explain the TS type system and its runtime limits'),
      t('تكتب generics و utility types بنفسك', 'Write generics and utility types yourself'),
      t('تصمم types آمنة لـ APIs و state حقيقية', 'Design safe types for real APIs and state'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'أسئلة TypeScript بتبدأ بـ "ليه TS؟" وبتوصل لـ "اكتبلي `DeepPartial`". الأهم إنك تفهم إن الـ types بتتمسح وقت الـ compile، فأي داتا جاية من برا لازم تتعملها validation في الـ runtime. راجع [[typescript]].',
          'TypeScript questions start with "why TS?" and end with "write `DeepPartial`". Most important: types are erased at compile time, so any external data needs runtime validation. Review [[typescript]].',
        ),
        table(
          [t('المستوى', 'Level'), t('المواضيع', 'Topics')],
          ['junior', '`interface` vs `type`, unions, `any` vs `unknown`, optional'],
          ['mid', 'narrowing, generics + constraints, utility types, discriminated unions'],
          ['advanced', 'conditional types, `infer`, mapped types, variance, declaration files'],
        ),
        tip(
          'لما تكتب type معقد في الإنترفيو، اكتب مثال استخدام الأول (`type R = MyType<...>` والنتيجة المتوقعة) وبعدين الـ implementation.',
          'When writing a complex type in an interview, write a usage example first (`type R = MyType<...>` and the expected result), then the implementation.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('`interface` مقابل `type`؟', '`interface` vs `type`?'),
        a: t('الاتنين بيوصفوا شكل object وتقريبًا قابلين للتبديل. `interface` بيدعم declaration merging (مفيد لتوسيع types مكتبة) و `extends` برسائل خطأ أوضح. `type` يقدر يعمل unions و tuples و mapped/conditional types و primitives aliases. قاعدة عملية: `interface` للـ object shapes العامة، `type` لأي حاجة تانية — والأهم الـ consistency في الفريق.', 'Both describe object shapes and are mostly interchangeable. `interface` supports declaration merging (useful for augmenting library types) and `extends` with clearer errors. `type` can express unions, tuples, mapped/conditional types and primitive aliases. Rule of thumb: `interface` for public object shapes, `type` for everything else — team consistency matters most.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('`any` مقابل `unknown` مقابل `never`؟', '`any` vs `unknown` vs `never`?'),
        a: t('`any` بيقفل الـ type checking — أي حاجة مسموحة وبيعدي لأي حاجة. `unknown` الـ top type الآمن: أي قيمة تتحط فيه بس مينفعش تستخدمه قبل narrowing. `never` الـ bottom type: مفيش قيمة؛ بيظهر في functions بترمي error دايمًا وفي exhaustiveness checks. استخدم `unknown` للـ JSON والـ `catch (e)`.', '`any` disables type checking — everything is allowed and it flows into anything. `unknown` is the safe top type: anything can be assigned to it, but it cannot be used before narrowing. `never` is the bottom type: no value; it appears in functions that always throw and in exhaustiveness checks. Use `unknown` for JSON and `catch (e)`.'),
        level: 'junior',
        kind: 'concept',
        mistakes: [t('`as any` عشان تسكت الـ compiler', '`as any` to silence the compiler')],
      },
      {
        q: t('يعني إيه structural typing؟', 'What does structural typing mean?'),
        a: t('TS بيقارن الأشكال مش الأسماء: أي object فيه الـ properties المطلوبة compatible، حتى لو اتعرف من type تاني. ده عكس Java/C# (nominal). الاستثناء: excess property check على الـ object literals بس. لو محتاج nominal (زي `UserId` و `OrderId` الاتنين string) استخدم branded types.', 'TS compares shapes, not names: any object with the required properties is compatible, even if declared from another type. This differs from Java/C# (nominal). Exception: excess property checks on object literals only. For nominal behavior (e.g. `UserId` vs `OrderId`, both strings) use branded types.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'typescript', code: `type UserId = string & { readonly __brand: 'UserId' };
type OrderId = string & { readonly __brand: 'OrderId' };
const asUserId = (s: string) => s as UserId;
function loadUser(id: UserId) {}
loadUser(asUserId('u1'));
// loadUser('o1' as OrderId); // error` },
      },
      {
        q: t('إزاي تعمل narrowing لـ union؟ وإيه هو الـ discriminated union؟', 'How do you narrow a union? What is a discriminated union?'),
        a: t('بالـ `typeof`، `instanceof`، `in`، equality، وـ user-defined type guards (`x is Foo`). الـ discriminated union: كل member فيه property literal مشترك (`status` أو `kind`)، فـ `switch` عليه بيعمل narrowing كامل. ضيف `default` بـ `never` عشان الـ compiler ينبهك لو حد ضاف حالة جديدة.', 'With `typeof`, `instanceof`, `in`, equality, and user-defined type guards (`x is Foo`). A discriminated union gives each member a shared literal property (`status` or `kind`), so a `switch` on it narrows fully. Add a `never` default so the compiler flags newly added cases.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `type State =
  | { status: 'loading' }
  | { status: 'success'; data: string[] }
  | { status: 'error'; error: Error };

function render(s: State): string {
  switch (s.status) {
    case 'loading': return 'Loading...';
    case 'success': return s.data.join(', ');
    case 'error': return s.error.message;
    default: { const _exhaustive: never = s; return _exhaustive; }
  }
}` },
      },
      {
        q: t('اكتب generic function `pluck` بترجع قيم key معين من array of objects.', 'Write a generic `pluck` that returns a given key\'s values from an array of objects.'),
        a: t('الـ `K extends keyof T` بيضمن إن الـ key موجود، و `T[K][]` (indexed access) بيرجع النوع الصح.', '`K extends keyof T` ensures the key exists, and `T[K][]` (indexed access) gives the right return type.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map((i) => i[key]);
}
const users = [{ id: 1, name: 'Ali' }, { id: 2, name: 'Sara' }];
const names = pluck(users, 'name'); // string[]
// pluck(users, 'email'); // error` },
      },
      {
        q: t('اشرح `Partial`، `Pick`، `Omit`، `Record`، و `ReturnType` — واكتب `Partial` بنفسك.', 'Explain `Partial`, `Pick`, `Omit`, `Record`, `ReturnType` — and implement `Partial`.'),
        a: t('`Partial<T>` كل الـ props optional (للـ PATCH DTOs). `Pick<T, K>` اختار props. `Omit<T, K>` شيل props (زي `password`). `Record<K, V>` object بـ keys معروفة. `ReturnType<F>` نوع الـ return. `Partial` عبارة عن mapped type.', '`Partial<T>` makes every prop optional (for PATCH DTOs). `Pick<T, K>` selects props. `Omit<T, K>` removes props (like `password`). `Record<K, V>` an object with known keys. `ReturnType<F>` the return type. `Partial` is a mapped type.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `type MyPartial<T> = { [K in keyof T]?: T[K] };
type DeepPartial<T> = T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;
type PublicUser = Omit<User, 'password'>;` },
        followUps: [t('اكتب `DeepReadonly`', 'Write `DeepReadonly`')],
      },
      {
        q: t('إيه هي الـ conditional types و `infer`؟', 'What are conditional types and `infer`?'),
        a: t('`T extends U ? X : Y` اختيار type حسب شرط. لما `T` يكون union، الشرط بيتوزع على كل member (distributive). `infer` بيستخرج type من جوا pattern: زي `ReturnType` أو `Awaited`.', '`T extends U ? X : Y` selects a type by condition. When `T` is a naked union the condition distributes over each member. `infer` extracts a type from inside a pattern, as in `ReturnType` or `Awaited`.'),
        level: 'advanced',
        kind: 'concept',
        code: { lang: 'typescript', code: `type UnwrapPromise<T> = T extends Promise<infer V> ? UnwrapPromise<V> : T;
type A = UnwrapPromise<Promise<Promise<number>>>; // number
type NonNull<T> = T extends null | undefined ? never : T;
type B = NonNull<string | null>; // string (distributive)` },
      },
      {
        q: t('الكود ده بيعدي الـ type check وبيضرب في الـ production. ليه؟', 'This code passes type checking but crashes in production. Why?'),
        a: t('الـ `as User` مجرد assertion — مابيعملش أي check في الـ runtime، والـ types بتتمسح بعد الـ compile. لو الـ API رجع `{ data: {...} }` أو حقل ناقص، الكود هيضرب. الحل: تعمل validation في الحدود (API responses، env vars، user input) بمكتبة زي Zod وتستنتج الـ type من الـ schema.', '`as User` is only an assertion — no runtime check happens and types are erased after compilation. If the API returns `{ data: {...} }` or a missing field, the code crashes. Fix: validate at boundaries (API responses, env vars, user input) with a library like Zod and infer the type from the schema.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'typescript', code: `// Bug
const user = (await res.json()) as User;
console.log(user.profile.avatar.toUpperCase());

// Fix
import { z } from 'zod';
const UserSchema = z.object({ id: z.number(), profile: z.object({ avatar: z.string() }) });
type User = z.infer<typeof UserSchema>;
const safeUser = UserSchema.parse(await res.json());` },
        mistakes: [t('الثقة في الـ types كأنها runtime guarantees', 'Treating types as runtime guarantees')],
      },
      {
        q: t('إيه أهم options في `tsconfig` لمشروع جديد؟', 'Which `tsconfig` options matter for a new project?'),
        a: t('`strict: true` (بيشغل `strictNullChecks` و `noImplicitAny` وغيرهم)، `noUncheckedIndexedAccess` (الـ `arr[i]` يبقى `T | undefined`)، `exactOptionalPropertyTypes`، `module`/`moduleResolution` المناسبين (`NodeNext` أو `Bundler`)، `target`، و `skipLibCheck` للسرعة. في مشروع قديم: فعّل strict تدريجيًا لكل folder.', '`strict: true` (enables `strictNullChecks`, `noImplicitAny`, etc.), `noUncheckedIndexedAccess` (`arr[i]` becomes `T | undefined`), `exactOptionalPropertyTypes`, suitable `module`/`moduleResolution` (`NodeNext` or `Bundler`), `target`, and `skipLibCheck` for speed. In legacy projects enable strict incrementally per folder.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('هتعمل migration لمشروع JS كبير (200k سطر) لـ TypeScript إزاي؟', 'How would you migrate a large JS codebase (200k lines) to TypeScript?'),
        a: t('تدريجي ومن غير ما توقف الـ features: 1) ضيف `tsconfig` بـ `allowJs` و `checkJs: false`. 2) غيّر الـ build عشان يقبل `.ts`. 3) ابدأ من الـ leaves (utils، API client، models) لأنها بتفيد الباقي. 4) types للـ API responses مع validation. 5) فعّل `strict` per-directory أو بـ `// @ts-check`. 6) CI يمنع زيادة الـ `any` (lint rule أو عداد). قيس التقدم بنسبة الملفات `.ts` وعدد الـ `any`.', 'Incrementally, without freezing features: 1) add `tsconfig` with `allowJs` and `checkJs: false`. 2) Update the build to accept `.ts`. 3) Start with leaves (utils, API client, models) since they benefit the rest. 4) Type API responses with validation. 5) Enable `strict` per directory or via `// @ts-check`. 6) CI prevents growth of `any` (lint rule or counter). Track progress by `.ts` file ratio and `any` count.'),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['typescript', 'interview-prep-javascript', 'interview-prep-angular', 'interview-prep-react'],
    realWorld: [
      t('Zod/Valibot + `z.infer` بقوا standard لربط الـ runtime validation بالـ types في الـ frontend والـ backend.', 'Zod/Valibot with `z.infer` have become a standard way to bind runtime validation and types on both frontend and backend.'),
    ],
  },
];
export default lessons;
