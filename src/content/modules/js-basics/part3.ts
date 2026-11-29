import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── modern syntax
  {
    id: 'js-basics-modern-syntax',
    title: t('الـ Syntax الحديث: Template Literals و ?. و ??', 'Modern Syntax: Template Literals, ?. and ??'),
    summary: t(
      'الـ template literals، الـ optional chaining، الـ nullish coalescing، والـ logical assignment: أدوات بتشيل كود كتير مكرر وبتمنع bugs معروفة.',
      'Template literals, optional chaining, nullish coalescing and logical assignment: tools that remove boilerplate and prevent well-known bugs.',
    ),
    difficulty: 'beginner',
    minutes: 16,
    prerequisites: ['js-basics-objects', 'js-basics-operators-conditionals'],
    objectives: [
      t('تكتب strings بالـ template literals: interpolation و multi-line', 'Write strings with template literals: interpolation and multi-line'),
      t('تفهم الـ tagged templates وفين بتتستخدم', 'Understand tagged templates and where they are used'),
      t('تستخدم `?.` عشان توصل لـ properties ممكن تكون مش موجودة من غير TypeError', 'Use `?.` to access possibly-missing properties without a TypeError'),
      t('تفرق بين `??` و `||` وتعرف إمتى كل واحد صح', 'Distinguish `??` from `||` and know when each is right'),
      t('تستخدم `??=` و `||=` و `&&=`', 'Use `??=`, `||=` and `&&=`'),
    ],
    sections: [
      sec('template-literals', t('الـ Template Literals', 'Template literals'), [
        p(
          "قبل ES2015 كنا بنبني الـ strings بالـ `+`: `'Hello ' + name + ', you have ' + count + ' orders'`. كود طويل وسهل تنسى فيه مسافة. الـ **template literal** بيتكتب بين backticks، وجواه تقدر تحط أي expression بـ `\${...}`، وتكتب على أكتر من سطر عادي.",
          "Before ES2015 we built strings with `+`: `'Hello ' + name + ', you have ' + count + ' orders'`. It is verbose and easy to miss a space. A **template literal** is written between backticks; inside it you can embed any expression with `\${...}` and span multiple lines naturally.",
        ),
        code('javascript', `
          const name = 'Mona';
          const items = [{ price: 40 }, { price: 25 }];

          const msg = \`Hello \${name}, you have \${items.length} items.
          Total: \${items.reduce((s, i) => s + i.price, 0)} EGP\`;

          console.log(msg);
          console.log(\`2 + 2 = \${2 + 2}, upper: \${name.toUpperCase()}\`);
        `, {
          notes: [
            [4, 'أي **expression** ينفع جوه `\${}`: متغير، حساب، نداء function، ternary.', 'Any **expression** works inside `\${}`: a variable, arithmetic, a call, a ternary.'],
            [5, 'السطر الجديد جوه الـ backticks بيبقى جزء من الـ string فعلًا.', 'A newline inside backticks really becomes part of the string.'],
          ],
          output: `
            Hello Mona, you have 2 items.
            Total: 65 EGP
            2 + 2 = 4, upper: MONA
          `,
        }),
        info(
          "الـ `\${}` بيقبل **expressions** بس، مش statements. يعني `\${if (x) ...}` مش هينفع، استخدم ternary: `\${x ? 'yes' : 'no'}`.",
          "`\${}` accepts **expressions** only, not statements. `\${if (x) ...}` is invalid; use a ternary: `\${x ? 'yes' : 'no'}`.",
        ),
        h('الـ Tagged templates', 'Tagged templates'),
        p(
          "لو حطيت اسم function قبل الـ backtick، الـ function دي بتتنادى بالأجزاء الثابتة في array، والقيم كـ arguments منفصلة. ده بيخليك تتحكم في إزاي الـ string بيتبني: escaping للـ HTML، بناء SQL آمن، أو CSS-in-JS زي `styled-components`.",
          "If you put a function name before the backtick, that function is called with the static parts as an array and the values as separate arguments. This lets you control how the string is built: HTML escaping, safe SQL building, or CSS-in-JS like `styled-components`.",
        ),
        code('javascript', `
          function safeHtml(strings, ...values) {
            const escape = (v) => String(v).replace(/</g, '&lt;').replace(/>/g, '&gt;');
            return strings.reduce((out, str, i) => out + str + (i < values.length ? escape(values[i]) : ''), '');
          }

          const comment = '<img src=x onerror=alert(1)>';
          console.log(safeHtml\`<p>\${comment}</p>\`);
        `, {
          notes: [
            [1, '`strings` = الأجزاء الثابتة `[\"<p>\", \"</p>\"]`، و `values` = القيم اللي جوه `\${}`.', '`strings` holds the static parts `[\"<p>\", \"</p>\"]`; `values` holds the interpolated values.'],
            [7, 'القيمة اللي جاية من المستخدم اتعملها escape، لكن الـ HTML الثابت بتاعنا لأ.', 'The user-supplied value is escaped, while our static HTML is not.'],
          ],
          output: '<p>&lt;img src=x onerror=alert(1)&gt;</p>',
        }),
        warn(
          "الـ template literals **مش** بتعمل escaping لوحدها. لو حطيت input من المستخدم في `innerHTML` بـ template literal عادي، ده XSS. شوف [[security]].",
          "Template literals do **not** escape anything by themselves. Putting user input into `innerHTML` via a plain template literal is XSS. See [[security]].",
        ),
      ]),

      sec('optional-chaining', t('الـ Optional Chaining `?.`', 'Optional chaining `?.`'), [
        p(
          "تخيل الـ API بيرجعلك `user`، وساعات `user.address` مش موجود. لو كتبت `user.address.city` والـ address `undefined`، البرنامج بيقع بـ `TypeError: Cannot read properties of undefined`. الحل القديم كان سلسلة `&&`. الـ `?.` بيقول: **لو اللي على الشمال `null` أو `undefined`، وقف ورجّع `undefined`** بدل ما ترمي error.",
          "Imagine the API returns a `user`, and sometimes `user.address` is missing. Writing `user.address.city` when address is `undefined` crashes with `TypeError: Cannot read properties of undefined`. The old fix was a chain of `&&`. `?.` says: **if the left side is `null` or `undefined`, stop and return `undefined`** instead of throwing.",
        ),
        code('javascript', `
          const user = { name: 'Ali', address: null, getOrders: undefined };

          console.log(user.address && user.address.city); // old way
          console.log(user.address?.city);                // property
          console.log(user.tags?.[0]);                    // bracket / index
          console.log(user.getOrders?.());                // method call
          console.log(user.address?.city.toUpperCase());  // short-circuits the whole chain
        `, {
          notes: [
            [3, 'الطريقة القديمة بترجع `null` (قيمة الـ address) مش `undefined`.', 'The old way returns `null` (the address value) rather than `undefined`.'],
            [5, 'مع الـ index أو الـ dynamic key بنكتب `?.[...]`.', 'For an index or dynamic key, write `?.[...]`.'],
            [6, '`?.()` بينادي الـ function لو موجودة بس.', '`?.()` calls the function only if it exists.'],
            [7, '**Short-circuit**: أول ما `?.` يلاقي nullish، باقي الـ chain كلها مش بتتنفذ، فمفيش error من `toUpperCase`.', '**Short-circuit**: once `?.` meets nullish, the rest of the chain is skipped, so `toUpperCase` never throws.'],
          ],
          output: `
            null
            undefined
            undefined
            undefined
            undefined
          `,
        }),
        diagram(t(`
          flowchart LR
            A["user.address?.city"] --> B{"user.address null أو undefined؟"}
            B -->|"أيوه"| C["رجّع undefined ووقف"]
            B -->|"لأ"| D["اقرا .city عادي"]
        `, `
          flowchart LR
            A["user.address?.city"] --> B{"is user.address null or undefined?"}
            B -->|"yes"| C["return undefined, stop the chain"]
            B -->|"no"| D["read .city normally"]
        `)),
        mistake(
          "إنك تحط `?.` في كل حتة (`a?.b?.c?.d`) \"احتياطي\". ده بيخبي bugs: لو `order.id` **لازم** يكون موجود، خليه يقع بدري بدل ما `undefined` تتسرب لحتة تانية وتعمل مشكلة أصعب في الـ debugging. استخدم `?.` بس على الحاجات اللي **فعلًا** optional.",
          "Sprinkling `?.` everywhere (`a?.b?.c?.d`) \"just in case\". It hides bugs: if `order.id` **must** exist, let it fail early instead of letting `undefined` leak somewhere and cause a harder-to-debug issue. Use `?.` only on things that are **genuinely** optional.",
        ),
        info(
          "الـ `?.` مينفعش على الشمال في assignment: `user?.name = 'x'` SyntaxError.",
          "`?.` cannot be the target of an assignment: `user?.name = 'x'` is a SyntaxError.",
        ),
      ]),

      sec('nullish', t('الـ Nullish Coalescing `??` مقابل `||`', 'Nullish coalescing `??` vs `||`'), [
        p(
          "عشان تحط قيمة default، الناس كانت بتكتب `value || 'default'`. المشكلة إن `||` بيرجع الـ default لأي قيمة **falsy**: `0`، `''`، `false`، `NaN`، `null`، `undefined`. يعني لو المستخدم اختار كمية `0` أو اسم فاضي عن قصد، `||` هيدوس عليه. الـ `??` بيرجع الـ default **لو القيمة `null` أو `undefined` بس**.",
          "To provide a default, people used to write `value || 'default'`. The problem is that `||` falls back for any **falsy** value: `0`, `''`, `false`, `NaN`, `null`, `undefined`. If a user intentionally chose quantity `0` or an empty label, `||` overrides it. `??` falls back **only when the value is `null` or `undefined`**.",
        ),
        code('javascript', `
          const settings = { volume: 0, nickname: '', darkMode: false, timeout: null };

          console.log(settings.volume || 50);    // 50  (bug!)
          console.log(settings.volume ?? 50);    // 0   (correct)
          console.log(settings.nickname || 'Guest', '|', settings.nickname ?? 'Guest');
          console.log(settings.darkMode ?? true);
          console.log(settings.timeout ?? 3000);
        `, {
          notes: [
            [3, '`0` falsy فـ `||` رجّع الـ default وضيّع اختيار المستخدم.', '`0` is falsy, so `||` returned the default and lost the user\'s choice.'],
            [4, '`??` شاف إن `0` مش nullish فرجعه زي ما هو.', '`??` sees `0` is not nullish and keeps it.'],
            [7, '`null` nullish، فالـ default اشتغل.', '`null` is nullish, so the default applies.'],
          ],
          output: `
            50
            0
            Guest |
            false
            3000
          `,
        }),
        table(
          [t('القيمة', 'Value'), '`v || \'d\'`', '`v ?? \'d\'`'],
          ['`undefined`', "'d'", "'d'"],
          ['`null`', "'d'", "'d'"],
          ['`0`', "'d'", '`0`'],
          ["`''`", "'d'", "`''`"],
          ['`false`', "'d'", '`false`'],
          ['`NaN`', "'d'", '`NaN`'],
          ["`'hi'`", "`'hi'`", "`'hi'`"],
        ),
        p(
          "ومع بعض `?.` و `??` بيبقوا combo قوي: `user?.settings?.theme ?? 'light'` = \"اقرا الـ theme لو موجود، ولو أي حاجة في السكة ناقصة، استخدم light\".",
          "Together `?.` and `??` form a strong combo: `user?.settings?.theme ?? 'light'` means \"read the theme if present; if anything along the way is missing, use light\".",
        ),
        warn(
          "مينفعش تخلط `??` مع `||` أو `&&` من غير أقواس: `a || b ?? c` SyntaxError. اكتب `(a || b) ?? c`.",
          "You cannot mix `??` with `||` or `&&` without parentheses: `a || b ?? c` is a SyntaxError. Write `(a || b) ?? c`.",
        ),
      ]),

      sec('logical-assignment', t('الـ Logical Assignment: `??=` و `||=` و `&&=`', 'Logical assignment: `??=`, `||=` and `&&=`'), [
        version("الـ logical assignment operators من ES2021، مدعومة في كل الـ browsers الحديثة و Node 15+.", "Logical assignment operators are ES2021, supported in all modern browsers and Node 15+."),
        ul(
          ["`a ??= b` يعني: لو `a` nullish، خليه `b`. (زي `a ?? (a = b)`).", "`a ??= b` means: if `a` is nullish, set it to `b` (like `a ?? (a = b)`)."],
          ["`a ||= b` يعني: لو `a` falsy، خليه `b`.", "`a ||= b` means: if `a` is falsy, set it to `b`."],
          ["`a &&= b` يعني: لو `a` truthy، خليه `b`.", "`a &&= b` means: if `a` is truthy, set it to `b`."],
        ),
        code('javascript', `
          const config = { retries: 0 };
          config.retries ??= 3;       // stays 0
          config.baseUrl ??= '/api';  // set, it was undefined

          const cache = {};
          (cache.users ??= []).push('ali');
          (cache.users ??= []).push('mona');

          let token = 'abc';
          token &&= token.toUpperCase();

          console.log(config, cache, token);
        `, {
          notes: [
            [2, '`0` مش nullish، فمفيش assignment.', '`0` is not nullish, so no assignment happens.'],
            [6, 'Pattern مشهور: اعمل الـ array أول مرة بس وبعدين استخدمها.', 'A popular pattern: create the array only the first time, then reuse it.'],
            [10, 'بيحول الـ token بس لو موجود.', 'Transforms the token only if it exists.'],
          ],
          output: "{ retries: 0, baseUrl: '/api' } { users: ['ali', 'mona'] } ABC",
        }),
        tip(
          "الـ logical assignment **short-circuit**: لو الشرط مش متحقق، الـ assignment نفسه مش بيحصل خالص. ده مهم مع الـ setters أو الـ frozen objects.",
          "Logical assignment **short-circuits**: if the condition is not met, the assignment does not happen at all. This matters with setters or frozen objects.",
        ),
      ]),

      sec('other-shorthands', t('اختصارات تانية بتشوفها كل يوم', 'Other everyday shorthands'), [
        code('javascript', `
          const name = 'Sara';
          const age = 28;
          const field = 'email';

          const user = {
            name,                      // property shorthand
            age,
            [field]: 'sara@example.com', // computed key
            greet() {                  // method shorthand
              return \`Hi, I'm \${this.name}\`;
            },
          };

          console.log(user, user.greet());
          console.log(Number('1_000_000'.replaceAll('_', '')), 1_000_000);
          console.log([10, 20, 30].at(-1));
        `, {
          notes: [
            [6, '`{ name }` اختصار لـ `{ name: name }`.', '`{ name }` is short for `{ name: name }`.'],
            [8, 'الـ computed key: اسم الـ property بيتحسب من expression.', 'Computed key: the property name is computed from an expression.'],
            [9, 'Method shorthand بدل `greet: function () {}`.', 'Method shorthand instead of `greet: function () {}`.'],
            [15, 'الـ numeric separators `_` للقراية بس، القيمة واحدة.', 'Numeric separators `_` only aid readability; the value is the same.'],
            [16, '`at(-1)` آخر عنصر من غير `arr[arr.length - 1]`.', '`at(-1)` returns the last element without `arr[arr.length - 1]`.'],
          ],
          output: `
            { name: 'Sara', age: 28, email: 'sara@example.com', greet: [Function: greet] } Hi, I'm Sara
            1000000 1000000
            30
          `,
        }),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          title: t('?. و ?? في response حقيقي', '?. and ?? on a realistic response'),
          js: `
            const responses = [
              { user: { name: 'Ali', prefs: { theme: 'dark', pageSize: 0 } } },
              { user: { name: 'Mona' } },
              {},
            ];
            for (const res of responses) {
              const name = res.user?.name ?? 'Anonymous';
              const theme = res.user?.prefs?.theme ?? 'light';
              const pageSize = res.user?.prefs?.pageSize ?? 20;
              console.log(\`\${name}: theme=\${theme}, pageSize=\${pageSize}\`);
            }
            // Try replacing ?? with || for pageSize and compare the first line
          `,
        }),
      ]),
    ],
    quiz: [
      {
        q: t('`const qty = 0; console.log(qty || 1, qty ?? 1);` بيطبع إيه؟', 'What does `const qty = 0; console.log(qty || 1, qty ?? 1);` print?'),
        options: [t('1 1', '1 1'), t('0 0', '0 0'), t('1 0', '1 0'), t('0 1', '0 1')],
        answer: 2,
        explanation: t('`||` بيعتبر `0` falsy فيرجع 1، و `??` بيعتبر `0` قيمة حقيقية.', '`||` treats `0` as falsy and returns 1; `??` treats `0` as a real value.'),
        difficulty: 'beginner',
      },
      {
        q: t('`const o = null; o?.a.b.c` بيعمل إيه؟', 'What does `const o = null; o?.a.b.c` evaluate to?'),
        options: [t('TypeError', 'TypeError'), t('undefined', 'undefined'), t('null', 'null'), t('SyntaxError', 'SyntaxError')],
        answer: 1,
        explanation: t('الـ `?.` بيعمل short-circuit للـ chain كلها لما `o` يبقى nullish.', '`?.` short-circuits the whole chain when `o` is nullish.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي سطر SyntaxError؟', 'Which line is a SyntaxError?'),
        options: [t('`a ?? b`', '`a ?? b`'), t('`(a || b) ?? c`', '`(a || b) ?? c`'), t('`a || b ?? c`', '`a || b ?? c`'), t('`a?.[0]`', '`a?.[0]`')],
        answer: 2,
        explanation: t('خلط `??` مع `||` من غير أقواس ممنوع عشان الأولوية تبقى صريحة.', 'Mixing `??` with `||` without parentheses is forbidden so precedence is explicit.'),
        difficulty: 'intermediate',
      },
      {
        q: t('لو عندك tag function اسمها `tag` واتنادت على الـ template `a${1}b${2}c`، الـ `strings` اللي بتوصلها هي إيه؟', 'A tag function `tag` is applied to the template `a${1}b${2}c`. What `strings` array does it receive?'),
        options: [t('`[\'a\', \'b\', \'c\']`', '`[\'a\', \'b\', \'c\']`'), t('`[\'a1b2c\']`', '`[\'a1b2c\']`'), t('`[1, 2]`', '`[1, 2]`'), t('`[\'a\', 1, \'b\', 2, \'c\']`', '`[\'a\', 1, \'b\', 2, \'c\']`')],
        answer: 0,
        explanation: t('الأجزاء الثابتة بتيجي في array (طولها دايمًا عدد القيم + 1)، والقيم بتيجي كـ arguments منفصلة.', 'Static parts arrive in an array (always one longer than the values), and values arrive as separate arguments.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('اقرا config بأمان', 'Read a config safely'),
        difficulty: 'beginner',
        requirements: [
          t('اكتب `getSettings(raw)` تاخد object ممكن يكون ناقص أو `undefined`.', 'Write `getSettings(raw)` that takes a possibly incomplete or `undefined` object.'),
          t('ترجع `{ theme, pageSize, notifications }` من `raw.user.preferences` بـ defaults: `\'light\'` و `20` و `true`.', 'Return `{ theme, pageSize, notifications }` from `raw.user.preferences` with defaults `\'light\'`, `20` and `true`.'),
          t('لازم `pageSize: 0` و `notifications: false` يتحفظوا.', '`pageSize: 0` and `notifications: false` must be preserved.'),
          t('ترجع كمان `label` كـ template literal: `"light theme, 20 per page"`.', 'Also return a `label` built with a template literal: `"light theme, 20 per page"`.'),
        ],
        hints: [t('`?.` لكل مستوى optional و `??` للـ defaults.', 'Use `?.` for each optional level and `??` for defaults.')],
        expected: t('`getSettings(undefined).label` → `"light theme, 20 per page"`.', '`getSettings(undefined).label` → `"light theme, 20 per page"`.'),
        solution: {
          lang: 'javascript',
          code: `
function getSettings(raw) {
  const prefs = raw?.user?.preferences;
  const theme = prefs?.theme ?? 'light';
  const pageSize = prefs?.pageSize ?? 20;
  const notifications = prefs?.notifications ?? true;
  return { theme, pageSize, notifications, label: \`\${theme} theme, \${pageSize} per page\` };
}

console.log(getSettings(undefined));
console.log(getSettings({ user: { preferences: { pageSize: 0, notifications: false } } }));
`,
        },
        explanation: t(
          'بنحسب `prefs` مرة واحدة بـ `?.` عشان ما نكررش الـ chain. استخدام `??` بدل `||` هو اللي بيحافظ على `0` و `false`.',
          'We compute `prefs` once with `?.` to avoid repeating the chain. Using `??` instead of `||` is what preserves `0` and `false`.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `??` و `||`؟ وإمتى تستخدم كل واحد؟', 'What is the difference between `??` and `||`, and when do you use each?'),
        a: t(
          '`||` بيرجع الطرف اليمين لو الشمال **falsy** (`0`، `\'\'`، `false`، `NaN`، `null`، `undefined`). `??` بيرجعه لو الشمال **nullish** بس (`null`/`undefined`). للـ defaults بتاعة config أو input من المستخدم استخدم `??` عشان `0` و `\'\'` و `false` قيم صالحة. استخدم `||` لما فعلًا عايز تعامل أي falsy كـ \"مفيش قيمة\"، زي string فاضي في search box.',
          '`||` returns the right side when the left is **falsy** (`0`, `\'\'`, `false`, `NaN`, `null`, `undefined`). `??` does so only when the left is **nullish** (`null`/`undefined`). For config or user-input defaults use `??`, since `0`, `\'\'` and `false` are valid values. Use `||` when you truly want any falsy value treated as \"no value\", such as an empty search box.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه ممنوع تخلطهم من غير أقواس؟', 'Why can they not be mixed without parentheses?')],
      },
      {
        q: t('الـ optional chaining ممكن يضر إمتى؟', 'When can optional chaining hurt?'),
        a: t(
          'لما تستخدمه على بيانات **المفروض** تكون موجودة. بدل ما البرنامج يقع بـ TypeError واضح في المكان الصح، `undefined` بتتسرب وتظهر كـ bug غريب بعيد (UI فاضية، request بـ `id=undefined`). القاعدة: `?.` للحاجات الـ optional حسب الـ contract، والباقي اعمله validate صريح.',
          'When used on data that **should** always exist. Instead of failing with a clear TypeError at the right spot, `undefined` leaks and surfaces as a strange bug far away (an empty UI, a request with `id=undefined`). Rule: use `?.` for fields optional by contract, and validate the rest explicitly.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['js-basics-operators-conditionals', 'js-basics-objects', 'js-basics-destructuring-spread', 'typescript'],
    realWorld: [
      t('قراية responses من APIs فيها fields optional: `res.data?.items ?? []`.', 'Reading API responses with optional fields: `res.data?.items ?? []`.'),
      t('الـ defaults في config files وفي props بتاعة components.', 'Defaults in config objects and component props.'),
      t('Tagged templates في `styled-components` و `graphql-tag` و SQL builders.', 'Tagged templates in `styled-components`, `graphql-tag` and SQL builders.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── error handling
  {
    id: 'js-basics-error-handling',
    title: t('الـ Error Handling', 'Error Handling'),
    summary: t(
      'إزاي تتعامل مع الأخطاء صح: try/catch/finally، الـ Error objects وأنواعها، الـ throw، الـ custom errors، والـ `cause`.',
      'Handling errors properly: try/catch/finally, Error objects and their types, throwing, custom errors, and `cause`.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    prerequisites: ['js-basics-functions', 'js-basics-objects'],
    objectives: [
      t('تفرق بين أنواع الأخطاء: syntax و runtime و logical', 'Distinguish syntax, runtime and logical errors'),
      t('تستخدم `try/catch/finally` وتفهم ترتيب التنفيذ', 'Use `try/catch/finally` and understand its execution order'),
      t('تعرف الـ built-in errors: TypeError و ReferenceError و RangeError و SyntaxError', 'Know the built-in errors: TypeError, ReferenceError, RangeError, SyntaxError'),
      t('تعمل `throw` لـ Error صح وتعمل custom error classes', 'Throw proper Errors and create custom error classes'),
      t('تعرف إمتى تمسك الـ error وإمتى تسيبه يطلع', 'Know when to catch an error and when to let it propagate'),
    ],
    sections: [
      sec('what', t('أنواع الأخطاء', 'Kinds of errors'), [
        ul(
          ["**Syntax errors**: الكود نفسه مكتوب غلط (قوس ناقص). الـ engine بيرفض الـ script كله قبل ما يشغله، و `try/catch` جوه نفس الـ script مش هيمسكه.", "**Syntax errors**: the code is malformed (a missing brace). The engine rejects the whole script before running it, so a `try/catch` in that same script cannot catch it."],
          ["**Runtime errors (exceptions)**: الكود سليم بس حصلت مشكلة وقت التشغيل: نداء حاجة مش function، JSON بايظ، شبكة واقعة. دول اللي `try/catch` بيمسكهم.", "**Runtime errors (exceptions)**: valid code that fails while running: calling a non-function, invalid JSON, a network failure. These are what `try/catch` handles."],
          ["**Logical errors**: الكود بيشتغل من غير أي error بس بيطلع نتيجة غلط. مفيش حاجة هتمسكها غير الـ tests.", "**Logical errors**: the code runs without throwing but produces wrong results. Only tests catch these."],
        ),
        table(
          [t('النوع', 'Type'), t('بيحصل إمتى', 'When it happens'), t('مثال', 'Example')],
          ['`TypeError`', t('عملية على قيمة من نوع غلط', 'Operation on a value of the wrong type'), '`undefined.name`, `null()`'],
          ['`ReferenceError`', t('variable مش موجود أو في الـ TDZ', 'Variable does not exist or is in the TDZ'), '`console.log(notDefined)`'],
          ['`RangeError`', t('قيمة برا المدى المسموح', 'Value outside the allowed range'), '`new Array(-1)`, `(1.5).toFixed(200)`'],
          ['`SyntaxError`', t('parsing فشل (برضه من `JSON.parse`)', 'Parsing failed (also from `JSON.parse`)'), "`JSON.parse('{bad')`"],
          ['`AggregateError`', t('أكتر من error مع بعض', 'Several errors at once'), '`Promise.any` rejecting'],
        ),
      ]),

      sec('try-catch', t('`try` و `catch` و `finally`', '`try`, `catch` and `finally`'), [
        p(
          "الـ `try` بيحاول ينفذ الكود. لو حصل exception، التنفيذ بيقف فورًا عند السطر ده ويقفز للـ `catch` ومعاه الـ error object. الـ `finally` بيتنفذ **دايمًا**: نجح، فشل، أو حتى لو فيه `return` جوه الـ try. بنستخدمه للتنظيف (نقفل loader، نقفل connection).",
          "`try` attempts to run the code. If an exception occurs, execution stops at that line and jumps to `catch` with the error object. `finally` **always** runs: on success, on failure, and even if the try block contains a `return`. It is used for cleanup (hide a loader, close a connection).",
        ),
        code('javascript', `
          function parseOrder(json) {
            console.log('1. start');
            try {
              const order = JSON.parse(json);
              console.log('2. parsed', order.id);
              return order;
            } catch (err) {
              console.log('3. failed:', err.name, '-', err.message);
              return null;
            } finally {
              console.log('4. cleanup always runs');
            }
          }

          parseOrder('{"id": 7}');
          parseOrder('{id: 7}');
        `, {
          notes: [
            [4, 'لو الـ JSON بايظ، السطر ده بيرمي `SyntaxError` والسطر 5 مش هيتنفذ.', 'If the JSON is invalid this line throws `SyntaxError` and line 5 never runs.'],
            [7, '`err` هو الـ object اللي اترمى. ينفع تكتب `catch {` من غير variable لو مش محتاجه (ES2019).', '`err` is the thrown object. You may write `catch {` without a binding if unused (ES2019).'],
            [10, '`finally` بيتنفذ حتى بعد `return` في الـ try أو الـ catch.', '`finally` runs even after a `return` in try or catch.'],
          ],
          output: `
            1. start
            2. parsed 7
            4. cleanup always runs
            1. start
            3. failed: SyntaxError - Expected property name or '}' in JSON at position 1
            4. cleanup always runs
          `,
        }),
        diagram(t(`
          flowchart TD
            A["try block"] -->|"نجح"| F["finally"]
            A -->|"exception"| C["catch err"]
            C --> F
            F --> E["كمل بعد الـ try statement"]
            C -->|"throw تاني"| X["الـ error يطلع للي نادى"]
            X -.-> F
        `, `
          flowchart TD
            A["try block"] -->|"success"| F["finally"]
            A -->|"exception"| C["catch err"]
            C --> F
            F --> E["continue after the try statement"]
            C -->|"rethrow"| X["error propagates to caller"]
            X -.-> F
        `), t('الـ finally بيتنفذ في كل المسارات، حتى لو الـ catch عمل rethrow.', 'finally runs on every path, even when catch rethrows.')),
        warn(
          "لو عملت `return` جوه `finally`، هيدوس على أي `return` أو error من الـ try/catch، والـ error هيضيع خالص. ماترجعش قيم من `finally`.",
          "A `return` inside `finally` overrides any `return` or thrown error from try/catch, silently swallowing the error. Never return values from `finally`.",
        ),
        info(
          "الـ `try/catch` بيمسك الأخطاء **الـ synchronous** بس اللي جواه. callback جوه `setTimeout` بيتنفذ بعدين برا الـ try خالص. مع الـ Promises استخدم `await` جوه `try` أو `.catch()`؛ التفاصيل في [[browser-async-await]].",
          "`try/catch` only catches **synchronous** errors inside it. A callback in `setTimeout` runs later, completely outside the try. With promises, use `await` inside `try` or `.catch()`; see [[browser-async-await]].",
        ),
      ]),

      sec('throw', t('الـ throw والـ Error object', 'Throwing and the Error object'), [
        p(
          "تقدر ترمي أي قيمة بـ `throw`، بس **دايمًا ارمي `Error`** (أو subclass منه). الـ `Error` بيشيل `name` و `message` والأهم `stack`: مسار الـ calls اللي وصلنا للمكان ده، واللي من غيره الـ debugging بيبقى تخمين.",
          "You can `throw` any value, but **always throw an `Error`** (or a subclass). An `Error` carries `name`, `message` and, most importantly, `stack`: the call path that led here, without which debugging is guesswork.",
        ),
        code('javascript', `
          function withdraw(balance, amount) {
            if (typeof amount !== 'number' || amount <= 0) {
              throw new RangeError(\`Invalid amount: \${amount}\`);
            }
            if (amount > balance) {
              throw new Error('Insufficient funds');
            }
            return balance - amount;
          }

          try {
            withdraw(100, 500);
          } catch (err) {
            console.log(err instanceof Error, err.name, err.message);
            console.log(err.stack.split('\\n')[1].trim());
          }
        `, {
          notes: [
            [3, 'Validation: نوقف بدري بـ error واضح ونوعه بيوصف المشكلة.', 'Validation: stop early with a clear error whose type describes the problem.'],
            [15, 'الـ `stack` بيوريك السطر اللي اترمى منه الـ error.', '`stack` shows the line where the error was thrown.'],
          ],
          output: `
            true Error Insufficient funds
            at withdraw (file.js:6:11)
          `,
        }),
        mistake(
          "`throw 'Something failed'` (string). مفيش stack، و `err.message` بيبقى `undefined`، والـ tools زي Sentry مش بتعرف تجمّعه.",
          "`throw 'Something failed'` (a string). There is no stack, `err.message` is `undefined`, and tools like Sentry cannot group it.",
        ),
      ]),

      sec('custom-errors', t('Custom Errors و `cause`', 'Custom errors and `cause`'), [
        p(
          "في app حقيقي محتاج تفرّق بين \"المستخدم دخل بيانات غلط\" (تعرضله رسالة) و\"الـ server وقع\" (تسجل وتعرض رسالة عامة). الحل إنك تعمل classes للأخطاء بتورث من `Error` وتشيك عليها بـ `instanceof`.",
          "In a real app you must distinguish \"the user entered invalid data\" (show a message) from \"the server failed\" (log it and show a generic message). The solution is error classes that extend `Error`, checked with `instanceof`.",
        ),
        code('javascript', `
          class ValidationError extends Error {
            constructor(field, message) {
              super(message);
              this.name = 'ValidationError';
              this.field = field;
            }
          }

          class ApiError extends Error {
            constructor(status, message, options) {
              super(message, options);
              this.name = 'ApiError';
              this.status = status;
            }
          }

          function handle(err) {
            if (err instanceof ValidationError) return \`Fix the \${err.field} field\`;
            if (err instanceof ApiError && err.status === 404) return 'Not found';
            throw err; // unknown: let it propagate
          }

          console.log(handle(new ValidationError('email', 'Email is invalid')));

          try {
            JSON.parse('<html>');
          } catch (e) {
            const wrapped = new ApiError(502, 'Bad response from orders service', { cause: e });
            console.log(wrapped.name, wrapped.status, '<-', wrapped.cause.name);
          }
        `, {
          notes: [
            [3, 'لازم `super(message)` قبل استخدام `this`.', '`super(message)` must be called before using `this`.'],
            [4, 'بنظبط `name` عشان يظهر صح في الـ logs والـ stack.', 'Set `name` so it shows correctly in logs and stack traces.'],
            [11, 'الـ `options.cause` (ES2022) بيربط الـ error الأصلي بالجديد.', '`options.cause` (ES2022) links the original error to the new one.'],
            [20, 'أي error مش عارفين نتعامل معاه نرميه تاني، مانبلعوش.', 'Any error we do not know how to handle is rethrown, not swallowed.'],
          ],
          output: `
            Fix the email field
            ApiError 502 <- SyntaxError
          `,
        }),
        version("`new Error(message, { cause })` من ES2022: Chrome 93+، Firefox 91+، Safari 15+، Node 16.9+.", "`new Error(message, { cause })` is ES2022: Chrome 93+, Firefox 91+, Safari 15+, Node 16.9+."),
        p(
          "التفاصيل بتاعة `class` و `extends` و `super` في [[js-advanced-classes]].",
          "The details of `class`, `extends` and `super` are in [[js-advanced-classes]].",
        ),
      ]),

      sec('strategy', t('استراتيجية: تمسك فين وإمتى؟', 'Strategy: where and when to catch'), [
        ol(
          ["**امسك بس اللي تقدر تعمل فيه حاجة مفيدة**: retry، قيمة default، رسالة للمستخدم. غير كده سيبه يطلع.", "**Catch only what you can act on**: retry, a default value, a user message. Otherwise let it propagate."],
          ["**ما تبلعش الأخطاء**: `catch (e) {}` فاضي بيخلي المشاكل تختفي من الـ logs وتظهر بعدين كـ bugs غريبة.", "**Never swallow errors**: an empty `catch (e) {}` hides problems from the logs until they resurface as strange bugs."],
          ["**عند الحدود (boundaries)**: حط handler عام عند حدود الـ app (route handler في الـ server، error boundary في React، `window.onerror`) يسجل ويرجع response مناسب.", "**At boundaries**: place a general handler at the app's edges (a server route handler, a React error boundary, `window.onerror`) that logs and responds appropriately."],
          ["**Validate بدري**: ارمي error واضح عند أول نقطة تكتشف فيها input غلط (fail fast).", "**Validate early**: throw a clear error at the first point invalid input is detected (fail fast)."],
          ["**الأخطاء المتوقعة مش exceptions بالضرورة**: لو \"مش لاقي user\" حاجة عادية، ممكن ترجع `null` بدل ما ترمي.", "**Expected outcomes are not necessarily exceptions**: if \"user not found\" is routine, returning `null` may beat throwing."],
        ),
        code('javascript', `
          // Bad: swallows everything, hides bugs
          try { saveOrder(order); } catch (e) {}

          // Good: handle what you understand, rethrow the rest
          try {
            saveOrder(order);
          } catch (e) {
            if (e instanceof ValidationError) showFieldError(e.field, e.message);
            else {
              reportToMonitoring(e);
              throw e;
            }
          }
        `),
        best(
          "سجّل الـ error الأصلي كامل (مع الـ stack والـ cause) في الـ logs، واعرض للمستخدم رسالة بسيطة ومفهومة. ماتعرضش `err.stack` للمستخدم أبدًا.",
          "Log the full original error (with stack and cause), and show the user a short, understandable message. Never display `err.stack` to users.",
        ),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          title: t('ترتيب try/catch/finally', 'try/catch/finally ordering'),
          js: `
            function test(input) {
              try {
                console.log('try:', input);
                if (input < 0) throw new RangeError('negative!');
                return 'ok';
              } catch (e) {
                console.log('catch:', e.name, e.message);
                return 'recovered';
              } finally {
                console.log('finally');
              }
            }
            console.log('result =', test(5));
            console.log('result =', test(-1));
            // Try: add "return 'from finally'" inside finally and watch it override everything
          `,
        }),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake("تلف الـ function كلها في `try` كبير. خلي الـ try حوالين السطور اللي ممكن ترمي بس عشان تعرف مصدر الخطأ.", "Wrapping an entire function in one big `try`. Keep the try around the lines that can throw so the source is clear."),
        mistake("تفتكر إن `try/catch` هيمسك error جوه callback بتاع `setTimeout` أو Promise من غير `await`.", "Expecting `try/catch` to catch an error inside a `setTimeout` callback or an un-awaited promise."),
        mistake("تشيك على نوع الـ error بالـ `message` (`if (e.message === '...')`). الرسائل بتتغير؛ استخدم `instanceof` أو `name` أو `code`.", "Checking error type via `message` (`if (e.message === '...')`). Messages change; use `instanceof`, `name` or a `code`."),
        best("ارمي `Error` objects بس، وسمّي الـ custom errors بوضوح، واستخدم `cause` لما تلف error جوه error.", "Throw only `Error` objects, name custom errors clearly, and use `cause` when wrapping one error in another."),
        tip("في TypeScript الـ `err` في `catch` نوعه `unknown`؛ لازم تعمل narrowing بـ `instanceof Error` قبل ما تقرا `message`.", "In TypeScript the `catch` variable is `unknown`; narrow it with `instanceof Error` before reading `message`."),
      ]),
    ],
    quiz: [
      {
        q: t('`function f() { try { return 1; } finally { console.log(\'F\'); } }` لما نادينا `console.log(f())` إيه الـ output؟', 'With `function f() { try { return 1; } finally { console.log(\'F\'); } }`, what does `console.log(f())` print?'),
        options: [t('1 بعدين F', '1 then F'), t('F بعدين 1', 'F then 1'), t('1 بس', 'Only 1'), t('F بس', 'Only F')],
        answer: 1,
        explanation: t('الـ `finally` بيتنفذ قبل ما الـ function ترجع فعلًا، فـ F يتطبع الأول وبعدين الـ caller يطبع 1.', '`finally` runs before the function actually returns, so F prints first, then the caller prints 1.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`JSON.parse(\'{bad}\')` بيرمي أنهي نوع؟', 'What type does `JSON.parse(\'{bad}\')` throw?'),
        options: [t('TypeError', 'TypeError'), t('SyntaxError', 'SyntaxError'), t('RangeError', 'RangeError'), t('JSONError', 'JSONError')],
        answer: 1,
        explanation: t('فشل الـ parsing بيرمي `SyntaxError`.', 'Parse failures throw `SyntaxError`.'),
        difficulty: 'beginner',
      },
      {
        q: t('`try { setTimeout(() => { throw new Error(\'x\'); }, 0); } catch (e) { console.log(\'caught\'); }` هيحصل إيه؟', 'What happens with `try { setTimeout(() => { throw new Error(\'x\'); }, 0); } catch (e) { console.log(\'caught\'); }`?'),
        options: [t('بيطبع caught', 'Prints caught'), t('Uncaught Error: x', 'Uncaught Error: x'), t('مفيش حاجة', 'Nothing'), t('SyntaxError', 'SyntaxError')],
        answer: 1,
        explanation: t('الـ callback بيتنفذ بعد ما الـ try خلص خالص، فالـ error مش جوه أي catch.', 'The callback runs after the try has completely finished, so the error is outside any catch.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('`safeJsonParse` مع custom error', '`safeJsonParse` with a custom error'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل class اسمها `ParseError` بتورث من `Error` وفيها `input`.', 'Create a `ParseError` class extending `Error` that stores `input`.'),
          t('اكتب `parseJson(text)` ترمي `ParseError` (مع `cause` = الـ error الأصلي) لو الـ JSON بايظ.', 'Write `parseJson(text)` that throws a `ParseError` (with `cause` = the original error) for invalid JSON.'),
          t('اكتب `safeJsonParse(text, fallback)` ترجع `fallback` لو `ParseError` بس، وأي error تاني يطلع.', 'Write `safeJsonParse(text, fallback)` returning `fallback` only for `ParseError`; any other error propagates.'),
        ],
        hints: [t('`super(message, { cause })` ثم `this.name = \'ParseError\'`.', '`super(message, { cause })` then `this.name = \'ParseError\'`.')],
        expected: t('`safeJsonParse(\'{x\', {})` → `{}`، و `safeJsonParse(\'[1]\', [])` → `[1]`.', '`safeJsonParse(\'{x\', {})` → `{}`, and `safeJsonParse(\'[1]\', [])` → `[1]`.'),
        solution: {
          lang: 'javascript',
          code: `
class ParseError extends Error {
  constructor(input, cause) {
    super(\`Invalid JSON: \${String(input).slice(0, 20)}\`, { cause });
    this.name = 'ParseError';
    this.input = input;
  }
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new ParseError(text, e);
  }
}

function safeJsonParse(text, fallback) {
  try {
    return parseJson(text);
  } catch (e) {
    if (e instanceof ParseError) return fallback;
    throw e;
  }
}

console.log(safeJsonParse('{x', {}));  // {}
console.log(safeJsonParse('[1]', [])); // [1]
`,
        },
        explanation: t(
          'بنلف الـ SyntaxError في error بتاعنا عشان اللي فوق يقدر يميزه بـ `instanceof`، ومحتفظين بالأصلي في `cause` للـ debugging. الـ fallback بيتطبق على نوع واحد بس، والباقي بيطلع.',
          'We wrap the SyntaxError in our own type so callers can identify it with `instanceof`, keeping the original in `cause` for debugging. The fallback applies to one type only; everything else propagates.',
        ),
      },
    ],
    interview: [
      {
        q: t('ليه نرمي `Error` objects بدل strings؟', 'Why throw `Error` objects rather than strings?'),
        a: t(
          'الـ `Error` بيجمع `stack` وقت إنشائه، وده أهم حاجة في الـ debugging. كمان ليه `name` و `message` بشكل ثابت، فالـ handlers والـ monitoring tools (Sentry) بتقدر تقراه وتجمّعه، وتقدر تعمل subclasses وتميزها بـ `instanceof`، وتربط الأسباب بـ `cause`. الـ string مفيهوش أي حاجة من دي.',
          'An `Error` captures a `stack` when created, which is essential for debugging. It also has consistent `name` and `message`, so handlers and monitoring tools (Sentry) can read and group it; you can subclass it and discriminate with `instanceof`, and chain causes with `cause`. A string has none of that.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('صمّم error handling لـ checkout في e-commerce.', 'Design error handling for an e-commerce checkout.'),
        a: t(
          'أعمل hierarchy: `ValidationError` (عنوان ناقص → رسالة جنب الـ field)، `PaymentDeclinedError` (رسالة واضحة واقتراح كارت تاني)، `ApiError` بـ status (5xx → retry مع backoff للعمليات idempotent بس)، وأي حاجة تانية → `reportToMonitoring` + رسالة عامة. الـ catch يكون عند حدود الـ UI action، والـ `finally` يرجّع الزرار enabled. ماعملش retry للدفع إلا لو فيه idempotency key عشان ماخصمش مرتين.',
          'Build a hierarchy: `ValidationError` (missing address → message next to the field), `PaymentDeclinedError` (clear message, suggest another card), `ApiError` with status (5xx → retry with backoff only for idempotent operations), and everything else → `reportToMonitoring` plus a generic message. Catch at the UI action boundary, and use `finally` to re-enable the button. Never retry payment without an idempotency key, to avoid double charges.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إزاي تعرض الأخطاء دي في React؟', 'How would you surface these errors in React?')],
      },
    ],
    related: ['js-basics-functions', 'js-basics-objects', 'js-advanced-classes', 'browser-async-await', 'security'],
    realWorld: [
      t('Error middleware في Express و exception filters في NestJS بيحولوا الـ custom errors لـ HTTP responses.', 'Express error middleware and NestJS exception filters turn custom errors into HTTP responses.'),
      t('Error boundaries في React بتمسك الأخطاء في الـ render وتعرض fallback UI.', 'React error boundaries catch render errors and show a fallback UI.'),
      t('أدوات زي Sentry بتجمع الأخطاء بالـ `name` والـ `stack` من الـ production.', 'Tools like Sentry group production errors by `name` and `stack`.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── modules
  {
    id: 'js-basics-modules',
    title: t('الـ Modules: import و export', 'Modules: import and export'),
    summary: t(
      'إزاي تقسم الكود على ملفات بـ ES Modules: named و default exports، الـ import بأشكاله، الـ dynamic import، وإزاي الـ modules بتشتغل في الـ browser و Node.',
      'Splitting code across files with ES Modules: named and default exports, import forms, dynamic import, and how modules work in browsers and Node.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    prerequisites: ['js-basics-functions'],
    objectives: [
      t('تفهم المشكلة اللي الـ modules بتحلها (global scope pollution والترتيب)', 'Understand the problem modules solve (global scope pollution and ordering)'),
      t('تستخدم named exports و default export وتعرف الفرق', 'Use named and default exports and know the difference'),
      t('تستخدم أشكال الـ import: named، default، namespace، rename', 'Use import forms: named, default, namespace, renamed'),
      t('تعمل lazy loading بالـ `import()` الديناميكي', 'Lazy-load code with dynamic `import()`'),
      t('تفرق بين ES Modules و CommonJS', 'Distinguish ES Modules from CommonJS'),
    ],
    sections: [
      sec('why', t('ليه Modules؟', 'Why modules?'), [
        p(
          "زمان كنا بنحط كل ملف بـ `<script>` في الـ HTML، وكل ملف بيعرّف variables في الـ **global scope**. ملفين فيهم `function format()`؟ التاني بيدوس على الأول من غير أي تحذير. وكمان ترتيب الـ scripts لازم يكون مظبوط بالإيد. الـ **module** ملف ليه scope خاص بيه، مفيش حاجة بتطلع منه إلا اللي تعمله `export` صراحةً، ومفيش حاجة بتدخله إلا اللي تعمله `import`.",
          "We used to include each file with a `<script>` tag, and every file defined variables in the **global scope**. Two files with `function format()`? The second silently overwrites the first. Script order also had to be maintained manually. A **module** is a file with its own scope: nothing leaves it unless explicitly `export`ed, and nothing enters unless `import`ed.",
        ),
        ul(
          ["**Encapsulation**: الـ helpers الداخلية بتفضل private.", "**Encapsulation**: internal helpers stay private."],
          ["**Dependencies صريحة**: أول الملف بيقولك هو معتمد على إيه.", "**Explicit dependencies**: the top of the file states what it depends on."],
          ["**Tree shaking**: الـ bundler يقدر يشيل الكود اللي محدش عمله import.", "**Tree shaking**: bundlers can drop code nobody imports."],
          ["**كل module بيتنفذ مرة واحدة** حتى لو اتعمله import من 10 أماكن، وكلهم بياخدوا نفس النسخة.", "**Each module is evaluated once** even if imported from 10 places; all importers share the same instance."],
        ),
      ]),

      sec('export-import', t('Named و Default exports', 'Named and default exports'), [
        code('javascript', `
          // math.js
          export const TAX_RATE = 0.14;

          export function addTax(price) {
            return price * (1 + TAX_RATE);
          }

          function roundTo(n, digits) { // not exported: private to this module
            return Number(n.toFixed(digits));
          }

          export default function formatPrice(price) {
            return roundTo(price, 2) + ' EGP';
          }
        `, {
          title: t('ملف math.js', 'File math.js'),
          notes: [
            [2, '**Named export**: بيتعمله import بنفس الاسم بالظبط.', '**Named export**: imported by its exact name.'],
            [8, 'من غير `export` الـ function دي مش هتبان بره الملف.', 'Without `export` this function is invisible outside the file.'],
            [12, '**Default export**: واحد بس لكل module، والـ importer يسميه اللي هو عايزه.', '**Default export**: only one per module; the importer chooses its name.'],
          ],
        }),
        code('javascript', `
          // app.js
          import formatPrice, { addTax, TAX_RATE } from './math.js';
          import { addTax as withVat } from './math.js';
          import * as math from './math.js';

          console.log(formatPrice(addTax(100)));
          console.log(withVat(50), TAX_RATE);
          console.log(Object.keys(math));
        `, {
          title: t('ملف app.js', 'File app.js'),
          notes: [
            [2, 'الـ default الأول من غير أقواس، والـ named جوه `{}`.', 'The default comes first without braces; named ones go inside `{}`.'],
            [3, '`as` بيغير الاسم محليًا (مفيد لو فيه تعارض أسماء).', '`as` renames locally (useful for name clashes).'],
            [4, 'Namespace import: object فيه كل الـ exports، والـ default اسمه `default`.', 'Namespace import: an object of all exports; the default is under `default`.'],
          ],
          output: `
            114 EGP
            57 0.14
            ['TAX_RATE', 'addTax', 'default']
          `,
        }),
        table(
          [t('الجانب', 'Aspect'), 'Named export', 'Default export'],
          [t('العدد', 'Count'), t('أي عدد', 'Any number'), t('واحد بس', 'At most one')],
          [t('اسم الـ import', 'Import name'), t('لازم نفس الاسم (أو `as`)', 'Must match (or use `as`)'), t('أي اسم', 'Any name')],
          [t('الـ refactoring والـ autocomplete', 'Refactoring and autocomplete'), t('أحسن: الاسم ثابت في كل حتة', 'Better: the name is consistent everywhere'), t('أضعف: كل ملف ممكن يسميه بشكل', 'Weaker: each file may name it differently')],
          [t('الاستخدام الشائع', 'Common use'), t('utilities وconstants', 'Utilities and constants'), t('component واحد لكل ملف، config', 'One component per file, config')],
        ),
        tip(
          "فرق كتير بتفضل named exports بس، عشان نفس الاسم يتستخدم في الـ codebase كلها ويبقى البحث والـ rename سهل.",
          "Many teams prefer named exports only, so the same name is used across the codebase, making search and rename easy.",
        ),
        h('Re-exports وملف index', 'Re-exports and index files'),
        code('javascript', `
          // utils/index.js
          export { addTax, TAX_RATE } from './math.js';
          export { default as formatPrice } from './math.js';
          export * from './dates.js';
        `, {
          notes: [[3, 'بنعمل re-export للـ default تحت اسم. ده بيخلي `import { formatPrice } from \'./utils\'` يشتغل.', 'Re-export the default under a name, enabling `import { formatPrice } from \'./utils\'`.']],
        }),
        warn(
          "ملفات الـ \"barrel\" (`index.js` بيعمل re-export لكل حاجة) مريحة بس ممكن تبطّأ الـ build والـ tests وتعمل circular imports في projects كبيرة. استخدمها بحساب.",
          "\"Barrel\" files (an `index.js` that re-exports everything) are convenient but can slow builds and tests and create circular imports in large projects. Use them judiciously.",
        ),
      ]),

      sec('live-bindings', t('الـ Imports هي Live Bindings', 'Imports are live bindings'), [
        p(
          "الـ import مش نسخة من القيمة، ده **reference حي** للـ variable اللي في الـ module الأصلي. لو الـ module غير القيمة، كل الـ importers بيشوفوا القيمة الجديدة. وفي نفس الوقت، الـ imports **read-only** من ناحية الـ importer: مينفعش تعمل assignment ليها.",
          "An import is not a copy of the value; it is a **live reference** to the variable in the source module. If the module changes the value, every importer sees the new value. At the same time, imports are **read-only** for the importer: you cannot assign to them.",
        ),
        code('javascript', `
          // counter.js
          export let count = 0;
          export function increment() { count++; }

          // main.js
          import { count, increment } from './counter.js';
          console.log(count);
          increment();
          console.log(count);
          // count = 10; // TypeError: Assignment to constant variable.
        `, {
          notes: [
            [9, 'القيمة اتحدثت لأن `count` binding حي مش نسخة.', 'The value updated because `count` is a live binding, not a copy.'],
            [10, 'الـ importer مايقدرش يغير الـ binding؛ الـ module صاحبه بس اللي يقدر.', 'The importer cannot reassign the binding; only the owning module can.'],
          ],
          output: `
            0
            1
          `,
        }),
      ]),

      sec('browser-node', t('الـ Modules في الـ Browser و Node', 'Modules in the browser and Node'), [
        code('html', `
          <script type="module" src="/js/app.js"></script>
          <script nomodule src="/js/legacy-bundle.js"></script>
        `, {
          notes: [
            [1, '`type="module"` بيخلي الـ script module: scope خاص، strict mode تلقائي، و `defer` تلقائي.', '`type="module"` makes it a module: own scope, automatic strict mode, and deferred by default.'],
            [2, '`nomodule` للـ browsers القديمة جدًا اللي مش فاهمة modules.', '`nomodule` targets very old browsers that do not understand modules.'],
          ],
        }),
        ul(
          ["في الـ browser لازم الـ path يبقى كامل بالامتداد (`'./math.js'`)؛ الـ bare specifiers زي `'lodash'` محتاجة bundler (Vite) أو import map.", "In the browser, paths must be complete with extension (`'./math.js'`); bare specifiers like `'lodash'` need a bundler (Vite) or an import map."],
          ["الـ modules بتتحمل بـ CORS، فمش هتشتغل من `file://`؛ محتاج local server.", "Modules are fetched with CORS, so they do not work from `file://`; you need a local server."],
          ["`this` في أعلى الـ module بيبقى `undefined` مش `window`.", "Top-level `this` in a module is `undefined`, not `window`."],
          ["الـ top-level `await` مسموح جوه الـ modules بس.", "Top-level `await` is only allowed inside modules."],
        ),
        h('ES Modules مقابل CommonJS', 'ES Modules vs CommonJS'),
        p(
          "Node اتولد قبل ES Modules، فكان عنده نظام اسمه **CommonJS**: `require()` و `module.exports`. لسه هتشوفه في كود قديم وفي packages كتير. Node بيعتبر الملف ESM لو امتداده `.mjs` أو الـ `package.json` فيه `\"type\": \"module\"`. التفاصيل في [[node]].",
          "Node predates ES Modules, so it had its own system, **CommonJS**: `require()` and `module.exports`. You will still see it in older code and many packages. Node treats a file as ESM if it ends in `.mjs` or `package.json` contains `\"type\": \"module\"`. Details in [[node]].",
        ),
        table(
          [t('الجانب', 'Aspect'), 'ES Modules', 'CommonJS'],
          ['Syntax', '`import` / `export`', '`require()` / `module.exports`'],
          [t('التحميل', 'Loading'), t('Static، بيتحلل قبل التنفيذ', 'Static, analysed before execution'), t('Dynamic، وقت التنفيذ', 'Dynamic, at runtime')],
          [t('الـ bindings', 'Bindings'), t('Live', 'Live'), t('نسخة من الـ exports وقت الـ require', 'Copy of exports at require time')],
          ['Tree shaking', t('أيوه', 'Yes'), t('صعب', 'Hard')],
          ['Top-level await', t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('مدعوم في', 'Runs in'), t('الـ browser و Node', 'Browser and Node'), t('Node (والـ bundlers)', 'Node (and bundlers)')],
        ),
      ]),

      sec('dynamic-import', t('الـ Dynamic `import()` والـ Lazy Loading', 'Dynamic `import()` and lazy loading'), [
        p(
          "الـ `import` العادي لازم يبقى في أعلى الملف وبمسار ثابت. لكن ساعات عايز تحمّل كود **وقت الحاجة بس**: مكتبة charts تقيلة بتظهر لما المستخدم يدوس على tab معين. الـ `import()` function بترجع Promise بالـ module، والـ bundlers بيقسموه في chunk منفصل (code splitting).",
          "A static `import` must be top-level with a fixed path. Sometimes you want to load code **only when needed**: a heavy charting library shown only when the user opens a specific tab. The `import()` function returns a promise for the module, and bundlers split it into a separate chunk (code splitting).",
        ),
        code('javascript', `
          const button = document.querySelector('#show-report');

          button.addEventListener('click', async () => {
            const { renderChart } = await import('./charts.js');
            renderChart(document.querySelector('#report'), salesData);
          });

          const lang = navigator.language.startsWith('ar') ? 'ar' : 'en';
          const messages = (await import(\`./i18n/\${lang}.js\`)).default;
        `, {
          notes: [
            [4, 'الملف بيتحمل أول مرة يدوس فيها بس، والمرات اللي بعدها من الـ cache.', 'The file loads on the first click only; later clicks reuse the cached module.'],
            [9, 'المسار ممكن يتحسب وقت التشغيل، والـ default موجود في `.default`.', 'The path may be computed at runtime; the default export lives on `.default`.'],
          ],
        }),
        tip(
          "الـ `React.lazy` و lazy routes في Angular و Next.js كلهم مبنيين على `import()`.",
          "`React.lazy`, Angular lazy routes and Next.js dynamic imports are all built on `import()`.",
        ),
      ]),

      sec('graph', t('الـ Module Graph والـ Circular imports', 'The module graph and circular imports'), [
        diagram(t(`
          flowchart TD
            A["main.js"] --> B["cart.js"]
            A --> C["ui.js"]
            B --> D["math.js"]
            C --> D
            D -.->|"بيتنفذ مرة واحدة بس"| D
        `, `
          flowchart TD
            A["main.js"] --> B["cart.js"]
            A --> C["ui.js"]
            B --> D["math.js"]
            C --> D
            D -.->|"evaluated only once"| D
        `), t('الـ engine بيبني graph من الـ imports، بيحمّل كل الملفات، وبعدين بينفذهم من الأعمق للأعلى.', 'The engine builds a graph from imports, fetches all files, then evaluates them deepest-first.')),
        p(
          "لو `a.js` بيعمل import من `b.js` و `b.js` بيعمل import من `a.js`، ده **circular import**. ESM بيتعامل معاه، بس أول واحد بيتنفذ ممكن يلاقي variables من التاني لسه في الـ TDZ فيقع بـ ReferenceError. الحل غالبًا إنك تطلع الكود المشترك في module تالت.",
          "If `a.js` imports from `b.js` and `b.js` imports from `a.js`, that is a **circular import**. ESM handles it, but the first to evaluate may see the other's variables still in the TDZ and crash with a ReferenceError. The usual fix is to extract shared code into a third module.",
        ),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake("تكتب `import { formatPrice } from './math.js'` والـ function معمولة default export (أو العكس). النتيجة `undefined` أو SyntaxError عن export مش موجود.", "Writing `import { formatPrice } from './math.js'` when it is a default export (or vice versa). You get `undefined` or a SyntaxError about a missing export."),
        mistake("تفتح ملف HTML بـ module من `file://` وتستغرب ليه CORS error.", "Opening an HTML file with a module from `file://` and wondering about the CORS error."),
        mistake("تعمل side effects تقيلة في أعلى الـ module (requests مثلًا)؛ بتحصل بمجرد الـ import حتى لو محدش استخدم حاجة.", "Doing heavy side effects at a module's top level (such as requests); they run on import even if nothing is used."),
        best("Module واحد = مسؤولية واحدة. اعمل export للـ API العامة بس، وخلي الـ helpers private.", "One module = one responsibility. Export only the public API and keep helpers private."),
        best("رتب الـ imports: packages خارجية الأول، بعدين internal، بعدين relative. الـ linters (ESLint `import/order`) بتعملها لوحدها.", "Order imports: external packages, then internal, then relative. Linters (ESLint `import/order`) do this automatically."),
      ]),
    ],
    quiz: [
      {
        q: t('ملف فيه `export default function a() {}` و `export const b = 1;`. أنهي import صح؟', 'A file has `export default function a() {}` and `export const b = 1;`. Which import is correct?'),
        options: [t('`import { a, b } from \'./f.js\'`', '`import { a, b } from \'./f.js\'`'), t('`import x, { b } from \'./f.js\'`', '`import x, { b } from \'./f.js\'`'), t('`import { default, b } from \'./f.js\'`', '`import { default, b } from \'./f.js\'`'), t('`import b, a from \'./f.js\'`', '`import b, a from \'./f.js\'`')],
        answer: 1,
        explanation: t('الـ default بيتعمله import من غير أقواس وبأي اسم، والـ named جوه `{}`.', 'The default is imported without braces under any name; named exports go in `{}`.'),
        difficulty: 'beginner',
      },
      {
        q: t('Module اتعمله import من 3 ملفات مختلفة. الكود اللي في أعلاه بيتنفذ كام مرة؟', 'A module is imported by 3 different files. How many times does its top-level code run?'),
        options: [t('3', '3'), t('1', '1'), t('0 لحد ما حد يستخدمه', '0 until something uses it'), t('حسب الـ bundler', 'Depends on the bundler')],
        answer: 1,
        explanation: t('الـ modules singletons: بتتنفذ مرة واحدة والكل بيشارك نفس الـ instance.', 'Modules are singletons: evaluated once and shared by all importers.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`import()` الديناميكي بيرجع إيه؟', 'What does dynamic `import()` return?'),
        options: [t('الـ module object على طول', 'The module object directly'), t('Promise بالـ module namespace object', 'A promise for the module namespace object'), t('الـ default export', 'The default export'), t('undefined', 'undefined')],
        answer: 1,
        explanation: t('بيرجع Promise، فبتستخدم `await` أو `.then()`، والـ default جوه `.default`.', 'It returns a promise, so use `await` or `.then()`; the default is on `.default`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('قسّم cart لـ modules', 'Split a cart into modules'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل `pricing.js` فيه named exports: `TAX_RATE` و `subtotal(items)` و `total(items)`، و helper private `round2`.', 'Create `pricing.js` with named exports `TAX_RATE`, `subtotal(items)`, `total(items)`, and a private helper `round2`.'),
          t('اعمل `cart.js` فيه default export لـ `createCart()` بترجع `{ add, items, summary }` وبتستخدم `pricing.js`.', 'Create `cart.js` with a default export `createCart()` returning `{ add, items, summary }` that uses `pricing.js`.'),
          t('اعمل `main.js` يعمل import ويطبع الـ summary.', 'Create `main.js` that imports and prints the summary.'),
        ],
        expected: t('`{ subtotal: 100, total: 114 }` لعنصرين 60 و 40.', '`{ subtotal: 100, total: 114 }` for two items priced 60 and 40.'),
        solution: {
          lang: 'javascript',
          code: `
// pricing.js
export const TAX_RATE = 0.14;
const round2 = (n) => Math.round(n * 100) / 100;
export const subtotal = (items) => round2(items.reduce((s, i) => s + i.price, 0));
export const total = (items) => round2(subtotal(items) * (1 + TAX_RATE));

// cart.js
import { subtotal, total } from './pricing.js';
export default function createCart() {
  const items = [];
  return {
    add: (item) => items.push(item),
    items: () => [...items],
    summary: () => ({ subtotal: subtotal(items), total: total(items) }),
  };
}

// main.js
import createCart from './cart.js';
const cart = createCart();
cart.add({ name: 'ful', price: 60 });
cart.add({ name: 'taameya', price: 40 });
console.log(cart.summary()); // { subtotal: 100, total: 114 }
`,
        },
        explanation: t(
          '`round2` مش exported فهو private للـ module. `cart.js` بيعتمد على `pricing.js` بس عن طريق الـ API العامة، و `items()` بترجع نسخة عشان محدش يعدل الـ state من بره.',
          '`round2` is not exported, so it stays private. `cart.js` depends only on the public API of `pricing.js`, and `items()` returns a copy so outsiders cannot mutate the state.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين ES Modules و CommonJS؟', 'What is the difference between ES Modules and CommonJS?'),
        a: t(
          'ESM static: الـ imports/exports بتتحلل قبل التنفيذ، فالـ bundlers تقدر تعمل tree shaking وتكتشف الأخطاء بدري، والـ bindings live، وبيدعم top-level await، وشغال native في الـ browser. CommonJS dynamic: `require()` function عادية بتتنفذ وقت التشغيل وممكن تتنادى بشرط، وبترجع نسخة من `module.exports`، وكانت الـ default في Node. Node بيدعم الاتنين؛ ESM بيقدر يعمل import لـ CJS بسهولة، والعكس محتاج `import()` أو `require(esm)` في الإصدارات الحديثة.',
          'ESM is static: imports/exports are analysed before execution, enabling tree shaking and early errors; bindings are live; it supports top-level await and runs natively in browsers. CommonJS is dynamic: `require()` is an ordinary runtime call that can be conditional and returns a copy of `module.exports`; it was Node\'s default. Node supports both; ESM imports CJS easily, while the reverse needs `import()` or `require(esm)` in recent versions.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('يعني إيه tree shaking وليه محتاج static imports؟', 'What is tree shaking and why does it need static imports?')],
      },
      {
        q: t('إزاي تقلل حجم الـ bundle الأولاني في SPA كبيرة؟', 'How do you reduce the initial bundle size of a large SPA?'),
        a: t(
          'Code splitting بـ `import()` للـ routes والـ features التقيلة (charts, editors) فتتحمل وقت الحاجة، named imports من libraries بتدعم tree shaking (`lodash-es` بدل `lodash`)، وتحليل الـ bundle بأداة زي `rollup-plugin-visualizer` عشان تلاقي التقيل. ومع كده preload للـ chunks المتوقعة عشان ماتبقاش فيه latency لما المستخدم يضغط.',
          'Code-split with `import()` for routes and heavy features (charts, editors) so they load on demand; use named imports from tree-shakable libraries (`lodash-es` instead of `lodash`); analyse the bundle with a tool like `rollup-plugin-visualizer` to find heavy parts; and preload likely-needed chunks to avoid latency on click.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['js-basics-intro', 'js-basics-functions', 'node', 'fe-arch'],
    realWorld: [
      t('كل project حديث (Vite, Next.js, Angular) مبني على ES Modules.', 'Every modern project (Vite, Next.js, Angular) is built on ES Modules.'),
      t('الـ lazy loading للـ routes بـ `import()` بيقلل وقت التحميل الأولاني.', 'Lazy-loading routes with `import()` reduces initial load time.'),
      t('الـ npm packages بتنشر ESM و CJS مع بعض عن طريق `exports` في `package.json`.', 'npm packages publish both ESM and CJS via the `exports` field in `package.json`.'),
    ],
  },
];

export default lessons;
