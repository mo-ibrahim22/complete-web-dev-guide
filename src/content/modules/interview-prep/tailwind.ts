import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-tailwind',
    title: t('أسئلة إنترفيو: Tailwind CSS', 'Interview Questions: Tailwind CSS'),
    summary: t(
      'الـ utility-first، إزاي Tailwind بيولّد CSS، الـ customization والـ theme، الـ variants، وتنظيم الـ classes في مشروع كبير.',
      'Utility-first, how Tailwind generates CSS, customization and theme, variants, and organizing classes in a large project.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: t('Tailwind CSS', 'Tailwind CSS'),
    prerequisites: ['tailwind'],
    objectives: [
      t('تدافع عن (أو تنتقد) الـ utility-first بحجج حقيقية', 'Defend (or critique) utility-first with real arguments'),
      t('تشرح إزاي الـ build بيطلع CSS صغير', 'Explain how the build produces small CSS'),
      t('تنظم design system بـ Tailwind', 'Organize a design system with Tailwind'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'الإنترفيو بتاع Tailwind نادرًا بيسألك على class معين. بيسألوا: ليه utility-first؟ إزاي بتتجنب الـ class soup؟ إزاي بتعمل theme و dark mode؟ وإزاي الـ build بيشتغل. راجع [[tailwind]] و [[interview-prep-css]].',
          'Tailwind interviews rarely ask about a specific class. They ask: why utility-first? How do you avoid class soup? How do you theme and do dark mode? How does the build work? Review [[tailwind]] and [[interview-prep-css]].',
        ),
        table(
          [t('الموضوع', 'Topic'), t('النقطة المهمة', 'Key point')],
          ['Utility-first', t('constraints من design tokens بدل قيم عشوائية', 'Constraints from design tokens instead of arbitrary values')],
          ['Build', t('بيسكان الملفات ويولد الـ classes المستخدمة بس', 'Scans files and generates only used classes')],
          ['Theme', t('Tailwind v4: `@theme` في CSS؛ v3: `tailwind.config.js`', 'Tailwind v4: `@theme` in CSS; v3: `tailwind.config.js`')],
          ['Reuse', t('components (React/Angular) قبل `@apply`', 'Components (React/Angular) before `@apply`')],
        ),
        tip(
          'اذكر الإصدار: Tailwind v4 غيّر الـ configuration لـ CSS-first (`@import "tailwindcss"` و `@theme`). ده بيبين إنك متابع.',
          'Mention the version: Tailwind v4 moved configuration to CSS-first (`@import "tailwindcss"` and `@theme`). It shows you keep up.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('يعني إيه utility-first، وليه ممكن يكون أحسن من الـ CSS التقليدي؟', 'What is utility-first and why can it beat traditional CSS?'),
        a: t('بتبني الـ UI من classes صغيرة كل واحدة بتعمل حاجة واحدة (`flex`، `p-4`، `text-sm`) جوا الـ markup. المميزات: مفيش أسماء تفكر فيها، الـ CSS مابيكبرش مع المشروع (نفس الـ utilities بتتكرر)، التعديل محلي ومفيش side effects، والقيم جاية من scale ثابت فالتصميم consistent. العيوب: markup طويل، ومحتاج components عشان متكررش.', 'You build UI from small single-purpose classes (`flex`, `p-4`, `text-sm`) in the markup. Benefits: no naming, CSS size plateaus as the project grows (utilities are reused), changes are local without side effects, and values come from a fixed scale so the design stays consistent. Drawbacks: long markup, and you need components to avoid repetition.'),
        level: 'junior',
        kind: 'concept',
        mistakes: [t('القول إنه زي inline styles — الـ inline مفيهوش states ولا responsive ولا constraints', 'Saying it is like inline styles — inline has no states, responsiveness or constraints')],
      },
      {
        q: t('إزاي Tailwind بيطلع CSS صغير رغم آلاف الـ utilities؟', 'How does Tailwind produce small CSS despite thousands of utilities?'),
        a: t('الـ engine بيعمل scan لملفات المشروع (source detection في v4، أو `content` في v3) ويدور على strings شكلها class، ويولد CSS للي اتلقى بس. عشان كده لازم أسماء الـ classes تبقى كاملة في الكود: `bg-${color}-500` مش هيتلقى. استخدم map: `{ red: "bg-red-500" }`.', 'The engine scans project files (automatic source detection in v4, or `content` in v3), finds class-like strings, and generates CSS only for those. So class names must appear complete in source: `bg-${color}-500` will not be detected. Use a map: `{ red: "bg-red-500" }`.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'tsx', code: `// Broken: class is built at runtime
<span className={\`bg-\${color}-500\`} />
// Works: full class names exist in source
const bg = { red: 'bg-red-500', green: 'bg-green-500' } as const;
<span className={bg[color]} />` },
        mistakes: [t('dynamic class names بالـ string interpolation', 'Dynamic class names via string interpolation')],
      },
      {
        q: t('إزاي تضيف ألوان وfonts البراند؟', 'How do you add brand colors and fonts?'),
        a: t('في v4 بتعرفهم كـ CSS variables جوا `@theme`، وبتتولد الـ utilities تلقائيًا (`bg-brand-500`) وكمان بتبقى متاحة كـ `var(--color-brand-500)`. في v3 في `theme.extend` جوا `tailwind.config.js`. استخدم `extend` عشان متمسحش الـ defaults.', 'In v4 you define them as CSS variables inside `@theme`, and utilities are generated automatically (`bg-brand-500`) while also available as `var(--color-brand-500)`. In v3 use `theme.extend` in `tailwind.config.js`. Use `extend` so you do not wipe the defaults.'),
        level: 'junior',
        kind: 'coding',
        code: { lang: 'css', code: `@import "tailwindcss";
@theme {
  --color-brand-500: oklch(0.62 0.19 255);
  --font-display: "Cairo", sans-serif;
}` },
      },
      {
        q: t('إزاي تعمل dark mode بـ Tailwind؟', 'How do you implement dark mode in Tailwind?'),
        a: t('الـ `dark:` variant بيشتغل by default على `prefers-color-scheme`. لو عايز toggle يدوي، غيّر الـ variant يعتمد على class أو attribute (في v4: `@custom-variant dark (&:where(.dark, .dark *));`) وحط `.dark` على `<html>` واحفظ الاختيار. الأنضف: semantic tokens (`--color-surface`) تتغير قيمتها في الـ dark بدل `dark:` على كل element.', 'The `dark:` variant follows `prefers-color-scheme` by default. For a manual toggle, make the variant depend on a class or attribute (in v4: `@custom-variant dark (&:where(.dark, .dark *));`), add `.dark` on `<html>` and persist the choice. Cleaner: semantic tokens (`--color-surface`) whose values change in dark mode instead of `dark:` on every element.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('`@apply` — إمتى تستخدمه وإمتى لأ؟', '`@apply` — when to use it and when not?'),
        a: t('`@apply` بيجمع utilities في class CSS عادي. مفيد لحاجات مش تحت إيدك (markdown مولّد، third-party HTML) أو base styles صغيرة. بس لو استخدمته لكل component رجعت لنفس مشاكل الـ CSS التقليدي (naming، CSS بيكبر). الـ reuse الصح بيكون بـ component في الـ framework (`<Button variant="primary">`).', '`@apply` bundles utilities into a regular CSS class. Useful for markup you do not control (generated markdown, third-party HTML) or small base styles. Using it for every component brings back traditional CSS problems (naming, growing CSS). Proper reuse is a framework component (`<Button variant="primary">`).'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('في component، الـ `className` اللي جاي من برا مش بيغطي على الـ default (`p-4` و `p-2` الاتنين موجودين). ليه وإزاي تحلها؟', 'In a component, an external `className` does not override the default (`p-4` and `p-2` both present). Why, and how to fix?'),
        a: t('ترتيب الـ classes في الـ attribute مالوش أي تأثير؛ اللي بيكسب هو ترتيب الـ rules في ملف الـ CSS، وكلهم نفس الـ specificity. الحل: `tailwind-merge` (`twMerge`) اللي بيشيل الـ classes المتعارضة ويخلي الأخير، غالبًا مع `clsx` في helper اسمه `cn`. أو استخدم variants (`cva`) بدل override.', 'Class order in the attribute does not matter; what wins is rule order in the stylesheet, and all have equal specificity. Fix: `tailwind-merge` (`twMerge`) removes conflicting classes keeping the last, usually combined with `clsx` in a `cn` helper. Or use variants (`cva`) instead of overrides.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'typescript', code: `import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export const cn = (...c: ClassValue[]) => twMerge(clsx(c));
// cn('p-4 text-sm', 'p-2') -> 'text-sm p-2'` },
      },
      {
        q: t('اشرح الـ responsive prefixes: `md:flex` معناها إيه بالظبط؟', 'Explain responsive prefixes: what exactly does `md:flex` mean?'),
        a: t('Tailwind mobile-first: الـ class من غير prefix لكل الشاشات، و `md:flex` معناها `@media (min-width: 48rem)` وأكبر. فـ `hidden md:flex` = مخفي على الموبايل وظاهر من md. فيه كمان `max-md:` لعكس الاتجاه و `@md:` للـ container queries في v4.', 'Tailwind is mobile-first: unprefixed classes apply to all sizes, and `md:flex` means `@media (min-width: 48rem)` and up. So `hidden md:flex` = hidden on mobile, shown from md. There is also `max-md:` for the reverse and `@md:` for container queries in v4.'),
        level: 'beginner',
        kind: 'concept',
        mistakes: [t('استخدام `sm:` على إنه "للموبايل"', 'Using `sm:` as if it meant "for mobile"')],
      },
      {
        q: t('فريق فيه 5 developers وكل واحد بيكتب الأزرار بـ classes مختلفة. هتعمل إيه؟', 'A team of five developers writes buttons with different classes each time. What do you do?'),
        a: t('1) design tokens موحدة في الـ theme (ألوان، spacing، radius) وامنع الـ arbitrary values (`[13px]`) إلا للضرورة. 2) library components صغيرة (`Button`، `Input`، `Card`) بـ variants عن طريق `cva`. 3) `prettier-plugin-tailwindcss` لترتيب الـ classes و ESLint rules. 4) Storybook كـ مرجع. كده الـ consistency بتيجي من الـ components مش من الذاكرة.', '1) Unified design tokens in the theme (colors, spacing, radius) and discourage arbitrary values (`[13px]`) unless necessary. 2) A small component library (`Button`, `Input`, `Card`) with variants via `cva`. 3) `prettier-plugin-tailwindcss` for class ordering and ESLint rules. 4) Storybook as the reference. Consistency then comes from components, not memory.'),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['tailwind', 'css', 'interview-prep-css', 'interview-prep-react'],
    realWorld: [
      t('shadcn/ui بيستخدم نفس الـ pattern: Tailwind + `cva` + `cn` + components بتنسخها في مشروعك.', 'shadcn/ui uses exactly this pattern: Tailwind + `cva` + `cn` + components copied into your project.'),
    ],
  },
];
export default lessons;
