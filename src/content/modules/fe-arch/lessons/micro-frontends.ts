import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'fe-arch-micro-frontends',
  title: t('الـ Micro Frontends: إمتى وإزاي', 'Micro Frontends: When and How'),
  summary: t(
    'تقسيم الـ frontend لتطبيقات مستقلة بتتنشر لوحدها: طرق الدمج (build-time، Module Federation، iframes، Web Components)، المشاركة، التواصل، والتكلفة الحقيقية.',
    'Splitting a frontend into independently deployed apps: composition approaches (build-time, Module Federation, iframes, Web Components), sharing, communication, and the real costs.',
  ),
  difficulty: 'advanced',
  minutes: 20,
  group: t('معمارية الـ Frontend', 'Frontend Architecture'),
  prerequisites: ['fe-arch-folder-structure', 'fe-arch-design-systems'],
  objectives: [
    t('تفهم المشكلة التنظيمية اللي الـ micro frontends بتحلها', 'Understand the organizational problem micro frontends solve'),
    t('تقارن طرق الدمج المختلفة', 'Compare composition approaches'),
    t('تطبق Module Federation بشكل مبسط', 'Apply Module Federation in a simplified form'),
    t('تعرف إمتى **ما** تستخدمهاش', 'Know when **not** to use them'),
  ],
  sections: [
    sec('what', t('الفكرة', 'The idea'), [
      p(
        "الـ micro frontends هي تطبيق فكرة الـ microservices على الـ UI: بدل frontend واحد ضخم (monolith) كل الفرق بتعدل فيه وبيتنشر مرة واحدة، كل فريق يملك جزء (مثلًا: الكتالوج، السلة، الحساب) من الـ database لحد الـ UI، وبينشره **لوحده** في أي وقت. التطبيق الأساسي (shell / host) بيجمّع الأجزاء دي.",
        "Micro frontends apply the microservices idea to the UI: instead of one huge frontend that every team edits and deploys together, each team owns a slice (catalog, cart, account) end to end and deploys it **independently** at any time. A shell (host) app composes these slices.",
      ),
      diagram(`
        flowchart TD
          U["User"] --> S["Shell: routing, auth, layout"]
          S --> A["Catalog MFE - Team A"]
          S --> B["Cart MFE - Team B"]
          S --> C["Account MFE - Team C"]
          A --> DS["Shared design system package"]
          B --> DS
          C --> DS
      `),
      warn(
        "الـ micro frontends حل **تنظيمي** مش تقني. لو عندك فريق أو اتنين، monorepo منظم ([[fe-arch-folder-structure]]) هيديك 90% من الفوايد بـ 10% من التعقيد.",
        "Micro frontends are an **organizational** solution, not a technical one. With one or two teams, a well-structured monorepo ([[fe-arch-folder-structure]]) gives 90% of the benefits at 10% of the complexity.",
      ),
    ]),
    sec('approaches', t('طرق الدمج', 'Composition approaches'), [
      table(
        [t('الطريقة', 'Approach'), t('إزاي', 'How'), t('مزايا', 'Pros'), t('عيوب', 'Cons')],
        ['Build-time (npm packages)', t('كل MFE package والـ shell بيعمل install', 'Each MFE is a package the shell installs'), t('بسيط، type-safe', 'Simple, type-safe'), t('مفيش deploy مستقل', 'No independent deploys')],
        ['Module Federation', t('الـ shell بيحمّل remote JS في الـ runtime', 'Shell loads remote JS at runtime'), t('deploy مستقل، مشاركة dependencies', 'Independent deploys, shared deps'), t('versioning للـ shared libs معقد', 'Shared-lib versioning is tricky')],
        ['iframes', t('كل MFE في iframe', 'Each MFE in an iframe'), t('عزل كامل', 'Full isolation'), t('UX و a11y و performance أسوأ', 'Worse UX, a11y, performance')],
        ['Web Components', t('كل MFE custom element', 'Each MFE is a custom element'), t('framework-agnostic', 'Framework-agnostic'), t('SSR و styling أصعب', 'Harder SSR and styling')],
        [t('Server-side / edge composition', 'Server-side / edge composition'), t('السيرفر بيجمع HTML fragments', 'Server stitches HTML fragments'), t('أداء ممتاز و SEO', 'Great performance and SEO'), t('infrastructure معقدة', 'Complex infrastructure')],
        [t('Route-based (multi-zone)', 'Route-based (multi-zone)'), t('كل path تطبيق منفصل', 'Each path is a separate app'), t('الأبسط', 'Simplest'), t('full reload بين التطبيقات', 'Full reload between apps')],
      ),
    ]),
    sec('federation', t('Module Federation مبسط', 'Module Federation, simplified'), [
      code('javascript', `
        // cart/module-federation.config.js (remote)
        export default {
          name: 'cart',
          exposes: { './CartWidget': './src/CartWidget.tsx' },
          shared: { react: { singleton: true, requiredVersion: '^19.0.0' }, 'react-dom': { singleton: true } },
        };

        // shell/module-federation.config.js (host)
        export default {
          name: 'shell',
          remotes: { cart: 'cart@https://cart.shop.com/remoteEntry.js' },
          shared: { react: { singleton: true }, 'react-dom': { singleton: true } },
        };
      `, {
        notes: [
          [4, 'الـ remote بيعرض modules معينة بس — ده الـ public contract.', 'The remote exposes only specific modules — that is its public contract.'],
          [5, '`singleton` يمنع تحميل React مرتين (وده بيكسر الـ hooks).', '`singleton` prevents loading React twice (which breaks hooks).'],
          [11, 'الـ URL ممكن ييجي من manifest في الـ runtime عشان تغيّر الإصدار من غير rebuild للـ shell.', 'The URL can come from a runtime manifest so versions change without rebuilding the shell.'],
        ],
      }),
      code('tsx', `
        // shell
        const CartWidget = lazy(() => import('cart/CartWidget'));

        export function Header() {
          return (
            <ErrorBoundary fallback={<a href="/cart">Cart</a>}>
              <Suspense fallback={<CartSkeleton />}>
                <CartWidget />
              </Suspense>
            </ErrorBoundary>
          );
        }
      `, {
        notes: [[6, 'لو الـ remote وقع أو اتأخر، الـ shell يفضل شغال بـ fallback بسيط — ده أساسي.', 'If the remote is down or slow, the shell keeps working with a simple fallback — essential.']],
      }),
      tip(
        "في Angular فيه Native Federation (`@angular-architects/native-federation`) بيشتغل مع esbuild، وفي Rspack/Vite فيه Module Federation 2.0.",
        "For Angular there is Native Federation (`@angular-architects/native-federation`) working with esbuild; Rspack/Vite have Module Federation 2.0.",
      ),
    ]),
    sec('communication', t('التواصل والمشاركة', 'Communication and sharing'), [
      ul(
        ["**URL** هو أحسن وسيلة تواصل: `/products?category=shoes` مفهوم لكل الـ MFEs.", "The **URL** is the best channel: `/products?category=shoes` is understood by every MFE."],
        ["**Custom events** على `window` للأحداث (`cart:item-added`) — loose coupling.", "**Custom events** on `window` for events (`cart:item-added`) — loose coupling."],
        ["ممنوع global store مشترك بين الفرق — ده بيرجعك monolith موزع.", "No shared global store across teams — that recreates a distributed monolith."],
        ["المشاركة المسموحة: design system، auth token، و utils صغيرة — كـ packages بـ semver.", "Allowed sharing: design system, auth token and small utils — as semver packages."],
      ),
      code('typescript', `
        // contract package: @shop/events
        export type CartItemAdded = { productId: string; qty: number };
        export const emitCartItemAdded = (d: CartItemAdded) =>
          window.dispatchEvent(new CustomEvent<CartItemAdded>('cart:item-added', { detail: d }));
        export const onCartItemAdded = (fn: (d: CartItemAdded) => void) => {
          const h = (e: Event) => fn((e as CustomEvent<CartItemAdded>).detail);
          window.addEventListener('cart:item-added', h);
          return () => window.removeEventListener('cart:item-added', h);
        };
      `, {
        notes: [[1, 'العقد typed في package صغير — الفرق بتتفق عليه زي API contract.', 'The contract is typed in a tiny package — teams agree on it like an API contract.']],
      }),
    ]),
    sec('costs', t('التكلفة الحقيقية', 'The real costs'), [
      mistake(
        "تقسيم الـ MFEs حسب الطبقات التقنية (header MFE، footer MFE) بدل الـ business domains. ده بيخلي كل feature محتاجة تعديل في 3 MFEs وكل الفرق تستنى بعض.",
        "Splitting MFEs by technical layer (header MFE, footer MFE) instead of business domains. Every feature then touches 3 MFEs and teams block each other.",
      ),
      ul(
        ["Bundle أكبر لو كل فريق جاب نسخة من مكتبات مختلفة.", "Bigger bundles when each team ships different library versions."],
        ["UX مش متسق لو الـ design system مش ملزم.", "Inconsistent UX unless the design system is mandatory."],
        ["Debugging و E2E أصعب عبر حدود التطبيقات.", "Harder debugging and E2E across app boundaries."],
        ["محتاج platform team للـ shell والـ CI والـ monitoring.", "You need a platform team for the shell, CI and monitoring."],
      ),
      best(
        "استخدمها لما: فرق كتير (5+) مستقلة، كل فريق محتاج يعمل release بإيقاعه، أو بتعمل migration تدريجي من framework قديم (AngularJS → React مثلًا) — الـ strangler pattern.",
        "Use them when: many (5+) independent teams, each needing its own release cadence, or when migrating incrementally off a legacy framework (AngularJS → React, say) — the strangler pattern.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الدافع الأساسي للـ micro frontends؟', 'What is the primary driver for micro frontends?'),
      options: [t('استقلالية الفرق في الـ deploy', 'Team deployment independence'), t('أداء أعلى', 'Better performance'), t('bundle أصغر', 'Smaller bundles')],
      answer: 0,
      explanation: t('الأداء غالبًا بيقل مش بيزيد.', 'Performance usually gets worse, not better.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه `singleton: true` مهم لـ React في Module Federation؟', 'Why is `singleton: true` important for React in Module Federation?'),
      options: [t('نسختين React بيكسروا الـ hooks', 'Two React copies break hooks'), t('بيسرّع الـ build', 'Speeds up the build'), t('مطلوب للـ SSR', 'Required for SSR')],
      answer: 0,
      explanation: t('الـ hooks بتعتمد على dispatcher واحد.', 'Hooks rely on a single dispatcher.'),
      difficulty: 'advanced',
    },
    {
      q: t('أحسن طريقة تواصل بين MFEs؟', 'Best communication channel between MFEs?'),
      options: [t('URL و custom events', 'URL and custom events'), t('Redux store مشترك', 'A shared Redux store'), t('global variables', 'Global variables')],
      answer: 0,
      explanation: t('loose coupling بيحافظ على الاستقلالية.', 'Loose coupling preserves independence.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('قرار معماري', 'An architecture decision'),
      difficulty: 'advanced',
      requirements: [
        t('شركة فيها فريقين frontend وتطبيق React واحد بيتنشر أسبوعيًا. المدير عايز micro frontends. اكتب توصيتك.', 'A company has two frontend teams and one weekly-deployed React app. The manager wants micro frontends. Write your recommendation.'),
      ],
      solution: {
        lang: 'text',
        code: `Recommendation: do NOT adopt micro frontends now.
- Problem check: 2 teams, weekly releases -> no deployment bottleneck yet.
- Instead: monorepo with feature folders + public APIs + lint boundaries,
  CODEOWNERS per feature, trunk-based CI with feature flags for independent release.
- Revisit when: >5 teams, release queue blocks teams, or a legacy migration is needed.
- If needed later: route-based split first (cheapest), Module Federation only for shared widgets.`,
      },
      explanation: t(
        'القرار المعماري بيتبني على مشكلة حقيقية. التعقيد التشغيلي هنا أكبر من المكسب.',
        'Architecture decisions follow real problems. Here operational complexity outweighs the gain.',
      ),
    },
  ],
  interview: [
    {
      q: t('إمتى ترفض micro frontends؟', 'When would you reject micro frontends?'),
      a: t(
        "لما الفرق قليلة، أو الـ release مش عنق زجاجة، أو مفيش platform team. التكلفة: bundle أكبر، UX أقل اتساقًا، debugging أصعب، و infrastructure. الـ modular monolith بيحل أغلب المشاكل.",
        "When teams are few, releases are not a bottleneck, or there is no platform team. The costs: bigger bundles, less consistent UX, harder debugging and more infrastructure. A modular monolith solves most problems.",
      ),
      level: 'advanced',
      kind: 'scenario',
    },
    {
      q: t('اشرح Module Federation.', 'Explain Module Federation.'),
      a: t(
        "ميزة في الـ bundler بتخلي build يعرض modules (remote) وbuild تاني يحمّلها في الـ runtime (host) من URL، مع مشاركة dependencies زي React كـ singleton. بيسمح بـ deploy مستقل لكل remote.",
        "A bundler feature letting one build expose modules (remote) and another load them at runtime from a URL (host), sharing dependencies like React as singletons. It enables independent deploys per remote.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['fe-arch-folder-structure', 'fe-arch-design-systems', 'fe-arch-bundle-optimization', 'backend-arch'],
  realWorld: [
    t('IKEA و Spotify و Zalando استخدموا micro frontends مع فرق كتيرة.', 'IKEA, Spotify and Zalando used micro frontends with many teams.'),
    t('Migration تدريجي من AngularJS بتشغيل الجديد جنب القديم.', 'Incremental AngularJS migrations running new code alongside old.'),
  ],
};

export default lesson;
