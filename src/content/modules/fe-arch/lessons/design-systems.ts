import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'fe-arch-design-systems',
  title: t('الـ Design Systems: tokens و components و documentation', 'Design Systems: Tokens, Components and Documentation'),
  summary: t(
    'يعني إيه design system، طبقات الـ tokens (primitive → semantic → component)، بناء components قابلة لإعادة الاستخدام بـ variants، الـ theming و dark mode، Storybook، والـ versioning.',
    'What a design system is, token layers (primitive → semantic → component), building reusable components with variants, theming and dark mode, Storybook, and versioning.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('معمارية الـ Frontend', 'Frontend Architecture'),
  prerequisites: ['fe-arch-component-architecture'],
  objectives: [
    t('تفرّق بين UI kit و component library و design system', 'Distinguish a UI kit, a component library and a design system'),
    t('تصمم design tokens بـ 3 طبقات', 'Design three-layer design tokens'),
    t('تبني component API بـ variants بدل props عشوائية', 'Build a component API with variants instead of ad-hoc props'),
    t('توثق وتختبر الـ components في Storybook', 'Document and test components in Storybook'),
  ],
  sections: [
    sec('what', t('الـ design system ده إيه؟', 'What is a design system?'), [
      p(
        "بص، لو عندك 5 فرق كل واحد بيعمل زرار بنفسه، هتلاقي 14 درجة أزرق و 6 أنواع border-radius. الـ **design system** هو \"المصدر الوحيد للحقيقة\" للـ UI: قرارات التصميم (ألوان، مسافات، خطوط) كـ **tokens**، و **components** مبنية عليها، و **guidelines** بتقول تستخدم إيه إمتى، وكل ده متوثق ومتنشر كـ package.",
        "If 5 teams each build their own button, you end up with 14 shades of blue and 6 border radii. A **design system** is the single source of truth for UI: design decisions (colors, spacing, type) as **tokens**, **components** built on them, and **guidelines** on what to use when — all documented and published as a package.",
      ),
      table(
        ['', t('فيه إيه', 'Contains'), t('مثال', 'Example')],
        ['UI kit', t('ملفات تصميم (Figma)', 'Design files (Figma)'), t('مكتبة Figma', 'A Figma library')],
        ['Component library', t('كود components', 'Component code'), 'shadcn/ui, Angular Material'],
        ['Design system', t('tokens + components + guidelines + process', 'Tokens + components + guidelines + process'), 'Material Design, GitHub Primer, Shopify Polaris'],
      ),
    ]),
    sec('tokens', t('الـ Design tokens بـ 3 طبقات', 'Three-layer design tokens'), [
      diagram(`
        flowchart LR
          A["Primitive: blue-600 = #2563eb"] --> B["Semantic: color-action-primary"]
          B --> C["Component: button-bg"]
          D["Dark theme"] -. "remaps semantic" .-> B
      `),
      code('css', `
        /* 1. primitives: raw palette, never used directly in components */
        :root {
          --blue-600: #2563eb; --blue-400: #60a5fa;
          --gray-50: #f9fafb;  --gray-900: #111827;
          --space-1: 4px; --space-2: 8px; --space-4: 16px;
          --radius-md: 8px;
        }
        /* 2. semantic: meaning, switches per theme */
        :root {
          --color-bg: var(--gray-50);
          --color-text: var(--gray-900);
          --color-action: var(--blue-600);
        }
        [data-theme='dark'] {
          --color-bg: var(--gray-900);
          --color-text: var(--gray-50);
          --color-action: var(--blue-400);
        }
        /* 3. component tokens */
        .btn { --btn-bg: var(--color-action); background: var(--btn-bg); padding: var(--space-2) var(--space-4); border-radius: var(--radius-md); }
      `, {
        notes: [
          [1, 'الـ primitives بتوصف "إيه" اللون، مش "بيتستخدم في إيه".', 'Primitives describe *what* the color is, not *where* it is used.'],
          [9, 'الـ semantic tokens بتوصف المعنى — ده اللي الـ components بتستخدمه.', 'Semantic tokens describe meaning — what components consume.'],
          [14, 'الـ dark mode = إعادة ربط الـ semantic tokens بس؛ الـ components ما بتتغيرش.', 'Dark mode = remapping semantic tokens only; components stay unchanged.'],
        ],
      }),
      tip(
        "الـ tokens بتتكتب مرة في JSON (صيغة W3C Design Tokens) وأدوات زي Style Dictionary بتولّد منها CSS variables و Tailwind config و iOS/Android. كده التصميم والكود ما يبعدوش عن بعض.",
        "Tokens are authored once in JSON (W3C Design Tokens format) and tools like Style Dictionary generate CSS variables, Tailwind config and iOS/Android values. Design and code stay in sync.",
      ),
    ]),
    sec('components', t('Component API كويس', 'A good component API'), [
      p(
        "الـ component في design system لازم يكون **صعب استخدامه غلط**. بدل `color`، `bgColor`، `bigPadding`، اعمل `variant` و `size` بقيم محددة. ودعم الـ accessibility (focus، keyboard، ARIA) جوه الـ component مش مسؤولية اللي بيستخدمه.",
        "A design-system component must be **hard to misuse**. Instead of `color`, `bgColor`, `bigPadding`, expose `variant` and `size` with fixed values. Accessibility (focus, keyboard, ARIA) lives inside the component, not with its consumer.",
      ),
      code('tsx', `
        import { cva, type VariantProps } from 'class-variance-authority';

        const button = cva(
          'inline-flex items-center gap-2 rounded-md font-medium focus-visible:outline-2 disabled:opacity-50',
          {
            variants: {
              variant: {
                primary: 'bg-action text-white hover:bg-action/90',
                secondary: 'border border-border bg-transparent',
                danger: 'bg-red-600 text-white',
              },
              size: { sm: 'h-8 px-3 text-sm', md: 'h-10 px-4', lg: 'h-12 px-6 text-lg' },
            },
            defaultVariants: { variant: 'primary', size: 'md' },
          },
        );

        type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
          VariantProps<typeof button> & { loading?: boolean };

        export function Button({ variant, size, loading, children, className, ...rest }: ButtonProps) {
          return (
            <button className={button({ variant, size, className })} aria-busy={loading} disabled={loading || rest.disabled} {...rest}>
              {loading && <Spinner aria-hidden />}
              {children}
            </button>
          );
        }
      `, {
        notes: [
          [3, '`cva` بيحوّل الـ variants لـ classes و TypeScript بيعرف القيم المسموحة.', '`cva` maps variants to classes and TypeScript knows the allowed values.'],
          [19, 'بنورث كل attributes الـ `<button>` الأصلية — `type`، `onClick`، `aria-*`.', 'We inherit all native `<button>` attributes — `type`, `onClick`, `aria-*`.'],
          [24, '`aria-busy` و `disabled` وقت الـ loading — a11y مدمجة.', '`aria-busy` and `disabled` while loading — built-in a11y.'],
        ],
      }),
      info(
        "مكتبات headless (Radix UI، React Aria، Angular CDK) بتديك السلوك والـ a11y من غير أي شكل، وإنت بتحط الـ tokens بتاعتك. ده أسرع بكتير من بناء combobox أو dialog accessible من الصفر.",
        "Headless libraries (Radix UI, React Aria, Angular CDK) provide behavior and a11y without styling, and you apply your tokens. Far faster than building an accessible combobox or dialog from scratch.",
      ),
    ]),
    sec('storybook', t('التوثيق والاختبار في Storybook', 'Documentation and testing in Storybook'), [
      code('tsx', `
        // Button.stories.tsx
        import type { Meta, StoryObj } from '@storybook/react';
        import { Button } from './Button';

        const meta = { component: Button, args: { children: 'Save' }, tags: ['autodocs'] } satisfies Meta<typeof Button>;
        export default meta;
        type Story = StoryObj<typeof meta>;

        export const Primary: Story = {};
        export const Danger: Story = { args: { variant: 'danger', children: 'Delete' } };
        export const Loading: Story = { args: { loading: true } };
      `, {
        notes: [
          [5, '`autodocs` بيولّد صفحة توثيق من الـ props تلقائيًا.', '`autodocs` generates a docs page from props automatically.'],
          [11, 'كل state ليها story — ده كمان بيستخدم في visual regression testing (Chromatic).', 'Each state gets a story — also used for visual regression testing (Chromatic).'],
        ],
      }),
      ul(
        ["addon-a11y بيشغّل axe على كل story ويطلع مخالفات التباين والـ labels.", "addon-a11y runs axe on every story and flags contrast and label violations."],
        ["Visual regression بياخد screenshot لكل story ويقارنه في كل PR.", "Visual regression snapshots each story and diffs it on every PR."],
        ["Interaction tests (`play` function) بتختبر السلوك جوه الـ story.", "Interaction tests (`play` functions) exercise behavior inside the story."],
      ),
    ]),
    sec('governance', t('الإدارة والـ versioning', 'Governance and versioning'), [
      ul(
        ["انشره كـ package بـ semver: breaking change في الـ API = major version مع migration guide (أو codemod).", "Publish as a package with semver: an API breaking change = major version with a migration guide (or codemod)."],
        ["فريق صغير مسؤول (core team) + contribution model: أي فريق يقترح component جديد بـ RFC.", "A small owning core team + a contribution model: any team can propose a component via an RFC."],
        ["متعملش component للـ design system غير لما يتستخدم في 2-3 أماكن فعلًا.", "Do not add a component to the system until 2-3 places actually use it."],
      ),
      mistake(
        "إنك تفتح `className` أو `style` على كل حاجة جوه الـ component من غير حدود — الفرق هتعمل override لكل حاجة والـ consistency هتضيع. وفّر variants و slots، وخلي الـ escape hatch محدود.",
        "Exposing unlimited `className`/`style` overrides on every internal part — teams will override everything and consistency dies. Provide variants and slots and keep the escape hatch narrow.",
      ),
      warn(
        "الـ design system اللي ما فيهوش a11y من الأساس بينشر مشاكل الـ accessibility في كل التطبيقات مرة واحدة. شوف [[fe-arch-accessibility-seo]].",
        "A design system without built-in a11y spreads accessibility bugs to every app at once. See [[fe-arch-accessibility-seo]].",
      ),
      best(
        "ابدأ بالـ tokens. حتى لو مفيش components مشتركة، توحيد الألوان والمسافات والخطوط بيدي 70% من الـ consistency بأقل مجهود.",
        "Start with tokens. Even without shared components, unifying color, spacing and type gives 70% of the consistency for the least effort.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ component المفروض يستخدم أنهي نوع tokens؟', 'Which token layer should components consume?'),
      options: ['Semantic', 'Primitive', t('hex مباشرة', 'Raw hex values')],
      answer: 0,
      explanation: t('الـ semantic tokens هي اللي بتتغير مع الـ theme.', 'Semantic tokens are what change with the theme.'),
      difficulty: 'intermediate',
    },
    {
      q: t('تغيير اسم prop في Button المنشور ده إيه في semver؟', 'Renaming a prop on the published Button is what in semver?'),
      options: ['Major', 'Minor', 'Patch'],
      answer: 0,
      explanation: t('breaking change للـ API.', 'It is an API breaking change.'),
      difficulty: 'beginner',
    },
    {
      q: t('فايدة مكتبة headless زي Radix؟', 'What does a headless library like Radix give you?'),
      options: [t('سلوك و a11y من غير styles', 'Behavior and a11y without styles'), t('ثيم جاهز', 'A ready theme'), t('Server rendering', 'Server rendering')],
      answer: 0,
      explanation: t('بتحط الـ tokens بتاعتك فوقها.', 'You layer your own tokens on top.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Badge component بـ tokens و variants', 'A Badge component with tokens and variants'),
      difficulty: 'intermediate',
      requirements: [
        t('variants: success، warning، danger، neutral', 'Variants: success, warning, danger, neutral'),
        t('الألوان من semantic CSS variables وتشتغل في dark mode', 'Colors from semantic CSS variables that work in dark mode'),
      ],
      solution: {
        lang: 'css',
        code: `:root {
  --color-success-bg: #dcfce7; --color-success-fg: #166534;
  --color-danger-bg:  #fee2e2; --color-danger-fg:  #991b1b;
  --color-warning-bg: #fef3c7; --color-warning-fg: #92400e;
  --color-neutral-bg: #f3f4f6; --color-neutral-fg: #374151;
}
[data-theme='dark'] {
  --color-success-bg: #14532d; --color-success-fg: #bbf7d0;
  --color-danger-bg:  #7f1d1d; --color-danger-fg:  #fecaca;
  --color-warning-bg: #78350f; --color-warning-fg: #fde68a;
  --color-neutral-bg: #374151; --color-neutral-fg: #f3f4f6;
}
.badge { display: inline-flex; padding: 2px 8px; border-radius: 999px; font-size: .75rem;
  background: var(--badge-bg); color: var(--badge-fg); }
.badge[data-variant='success'] { --badge-bg: var(--color-success-bg); --badge-fg: var(--color-success-fg); }
.badge[data-variant='danger']  { --badge-bg: var(--color-danger-bg);  --badge-fg: var(--color-danger-fg); }
.badge[data-variant='warning'] { --badge-bg: var(--color-warning-bg); --badge-fg: var(--color-warning-fg); }
.badge[data-variant='neutral'] { --badge-bg: var(--color-neutral-bg); --badge-fg: var(--color-neutral-fg); }`,
      },
      explanation: t(
        'الـ component بيقرا component tokens (`--badge-bg`) اللي بتتربط بـ semantic tokens، والـ dark mode بيعيد ربط الـ semantic بس.',
        'The component reads component tokens (`--badge-bg`) mapped to semantic tokens; dark mode only remaps the semantic layer.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تبني design system لشركة فيها 4 منتجات؟', 'How would you build a design system for a company with 4 products?'),
      a: t(
        "أبدأ بـ audit للـ UI الموجود، وبعدين tokens (primitive/semantic) متولدة من مصدر واحد. بعدها components أساسية فوق مكتبة headless عشان الـ a11y، بـ variants محددة. Storybook للتوثيق مع a11y و visual tests. نشر كـ package بـ semver و changelog، و core team + contribution process. و adoption تدريجي منتج منتج.",
        "Start with an audit of the existing UI, then tokens (primitive/semantic) generated from one source. Next, core components on a headless library for a11y, with fixed variants. Storybook for docs plus a11y and visual tests. Publish as a semver package with a changelog, with a core team and a contribution process. Adopt incrementally product by product.",
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('إيه الفرق بين primitive و semantic tokens؟', 'What is the difference between primitive and semantic tokens?'),
      a: t(
        "الـ primitive قيمة خام (`blue-600`). الـ semantic معنى (`color-action`) بيشاور على primitive، وبيتغير حسب الـ theme أو الـ brand من غير ما تلمس الـ components.",
        "A primitive is a raw value (`blue-600`). A semantic token is a meaning (`color-action`) pointing to a primitive, and it changes per theme or brand without touching components.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['fe-arch-component-architecture', 'fe-arch-accessibility-seo', 'fe-arch-micro-frontends', 'tailwind', 'css'],
  realWorld: [
    t('Shopify Polaris و GitHub Primer و Atlassian Design System.', 'Shopify Polaris, GitHub Primer and the Atlassian Design System.'),
    t('White-label apps بتغيّر الـ brand بتبديل ملف tokens.', 'White-label apps rebrand by swapping a tokens file.'),
  ],
};

export default lesson;
