import { t, p, h, ul, ol, code, diagram, table, tip, info, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'projects-portfolio',
    title: t('مشروع 1: موقع Portfolio شخصي', 'Project 1: Personal Portfolio'),
    summary: t(
      'هتبني موقع portfolio responsive بـ HTML و CSS و JavaScript من غير framework، وهتفهم كل قرار ليه اتاخد.',
      'Build a responsive portfolio site with plain HTML, CSS and JavaScript, and understand the reasoning behind every decision.',
    ),
    difficulty: 'beginner',
    minutes: 25,
    group: t('مشاريع Frontend', 'Frontend Projects'),
    prerequisites: ['html', 'css', 'responsive', 'js-basics'],
    objectives: [
      t('تحوّل متطلبات غامضة لـ requirements واضحة وقابلة للقياس', 'Turn vague wishes into clear, measurable requirements'),
      t('تبني layout semantic و accessible و mobile-first', 'Build a semantic, accessible, mobile-first layout'),
      t('تضيف JavaScript تدريجيًا (progressive enhancement) لـ dark mode وفلترة المشاريع والـ contact form', 'Add JavaScript progressively for dark mode, project filtering and a contact form'),
      t('تعمل deploy على static hosting وتقيس الأداء بـ Lighthouse', 'Deploy to static hosting and measure performance with Lighthouse'),
    ],
    sections: [
      sec('requirements', t('المتطلبات', 'Requirements'), [
        p(
          'بص، أول غلطة بيعملها أي حد بيبني portfolio إنه يفتح VS Code على طول. الصح إنك تكتب الأول الموقع ده **لمين** و**هيعمل إيه**. الـ portfolio جمهوره الأساسي recruiter فاتحه من الموبايل في 30 ثانية، وtech lead هيفتح الـ GitHub بتاعك. يعني السرعة والوضوح أهم من الـ animations.',
          'The most common mistake when building a portfolio is opening the editor first. Start by writing **who** the site is for and **what** it must do. The primary audience is a recruiter skimming on a phone for 30 seconds, and a tech lead who will open your GitHub. Speed and clarity matter more than animations.',
        ),
        h('المتطلبات الوظيفية', 'Functional requirements'),
        ul(
          ['Hero section فيه اسمك، دورك، وزرار CTA واضح (Contact / Download CV)', 'Hero section with your name, role and a clear CTA (Contact / Download CV)'],
          ['قسم Projects فيه cards بفلترة حسب التكنولوجيا', 'Projects section with cards filterable by technology'],
          ['قسم About و Skills و Experience', 'About, Skills and Experience sections'],
          ['Contact form بيبعت فعلًا (عن طريق form service زي Formspree أو serverless function)', 'A contact form that actually sends (via a form service such as Formspree or a serverless function)'],
          ['Dark mode بيفتكر اختيار المستخدم', 'Dark mode that remembers the user preference'],
        ),
        h('المتطلبات غير الوظيفية', 'Non-functional requirements'),
        table(
          [t('المتطلب', 'Requirement'), t('الهدف', 'Target'), t('إزاي هنقيسه', 'How we measure')],
          [t('الأداء', 'Performance'), 'LCP < 2.5s, CLS < 0.1', 'Lighthouse / PageSpeed Insights'],
          [t('الـ Accessibility', 'Accessibility'), 'Lighthouse a11y ≥ 95, keyboard navigable', t('axe DevTools + تجربة بالكيبورد', 'axe DevTools + keyboard testing')],
          [t('الـ Responsiveness', 'Responsiveness'), '320px → 1920px', t('DevTools device mode + موبايل حقيقي', 'DevTools device mode + a real phone')],
          ['SEO', t('title و meta description و Open Graph', 'title, meta description, Open Graph tags'), 'Lighthouse SEO'],
          [t('الحجم', 'Weight'), t('أقل من 300KB أول تحميل', 'Under 300KB initial load'), 'Network tab'],
        ),
        tip(
          'اكتب الـ requirements دي في `README.md` في أول commit. لما حد يقرا الـ repo بيفهم إنك بتفكر زي engineer مش بس بتكتب كود.',
          'Put these requirements in `README.md` in the very first commit. Anyone reading the repo sees you think like an engineer, not just a coder.',
        ),
      ]),
      sec('architecture', t('الـ Architecture وهيكل الملفات', 'Architecture and folder structure'), [
        p(
          'مفيش backend هنا. الموقع static بالكامل، والـ JavaScript طبقة تحسين فوق HTML شغال لوحده. ده اسمه **progressive enhancement**: لو الـ JS فشل يحمّل، المحتوى لسه موجود ومقروء.',
          'There is no backend. The site is fully static, and JavaScript is an enhancement layer on top of HTML that works on its own. This is **progressive enhancement**: if JS fails to load, the content is still there and readable.',
        ),
        diagram(t(`
          flowchart LR
            U["المستخدم"] --> CDN["Static hosting / CDN"]
            CDN --> HTML["index.html"]
            HTML --> CSS["styles/*.css"]
            HTML --> JS["scripts/main.js - module"]
            JS --> DATA["projects.json"]
            JS --> FORM["Form service API"]
        `, `
          flowchart LR
            U["User"] --> CDN["Static hosting / CDN"]
            CDN --> HTML["index.html"]
            HTML --> CSS["styles/*.css"]
            HTML --> JS["scripts/main.js - module"]
            JS --> DATA["projects.json"]
            JS --> FORM["Form service API"]
        `)),
        code('text', `
          portfolio/
          ├── index.html
          ├── assets/
          │   ├── img/          # صور مضغوطة WebP/AVIF بمقاسات متعددة
          │   └── cv.pdf
          ├── styles/
          │   ├── tokens.css    # CSS variables: colors, spacing, fonts
          │   ├── base.css      # reset + typography
          │   ├── layout.css    # header, sections, grid
          │   └── components.css# cards, buttons, form
          ├── scripts/
          │   ├── main.js       # entry (type="module")
          │   ├── theme.js
          │   ├── projects.js
          │   └── contact.js
          ├── data/projects.json
          └── README.md
        `, {
          notes: [
            ['7-10', 'قسّمنا الـ CSS حسب المسؤولية: tokens الأول عشان كل حاجة تعتمد عليها.', 'CSS is split by responsibility; tokens come first because everything depends on them.'],
            ['11-15', 'كل feature في JS module لوحدها، و`main.js` بس بيعمل import وينادي `init`.', 'Each feature is its own JS module; `main.js` only imports and calls `init`.'],
            [16, 'البيانات في JSON منفصل عشان تضيف مشروع من غير ما تلمس الـ HTML.', 'Data lives in a separate JSON so you can add a project without touching HTML.'],
          ],
        }),
        info(
          'ليه مش React؟ لأن المحتوى ثابت تقريبًا، وإضافة framework هتزوّد الحجم والتعقيد من غير فايدة حقيقية. اختيار الأداة المناسبة لحجم المشكلة هو نفسه مهارة engineering.',
          'Why not React? The content is almost static, and a framework adds weight and complexity without real benefit. Choosing a tool that fits the size of the problem is itself an engineering skill.',
        ),
      ]),
      sec('html-css', t('الـ HTML والـ CSS', 'HTML and CSS implementation'), [
        p(
          'ابدأ بالـ HTML الـ semantic: `header` و`nav` و`main` و`section` لكل جزء بـ `aria-labelledby`، و`footer`. ده بيخدم الـ screen readers والـ SEO مع بعض.',
          'Start with semantic HTML: `header`, `nav`, `main`, a `section` per part with `aria-labelledby`, and `footer`. This serves screen readers and SEO at the same time.',
        ),
        code('html', `
          <!doctype html>
          <html lang="en" data-theme="light">
          <head>
            <meta charset="utf-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1" />
            <title>Sara Ali — Frontend Engineer</title>
            <meta name="description" content="Frontend engineer building fast, accessible web apps." />
            <meta property="og:image" content="/assets/img/og.png" />
            <link rel="stylesheet" href="styles/tokens.css" />
            <link rel="stylesheet" href="styles/base.css" />
            <script type="module" src="scripts/main.js"></script>
          </head>
          <body>
            <a class="skip-link" href="#main">Skip to content</a>
            <header class="site-header">
              <nav aria-label="Primary">
                <a href="#projects">Projects</a>
                <a href="#about">About</a>
                <a href="#contact">Contact</a>
              </nav>
              <button id="theme-toggle" aria-pressed="false">Dark mode</button>
            </header>
            <main id="main">
              <section id="projects" aria-labelledby="projects-title">
                <h2 id="projects-title">Projects</h2>
                <div role="group" aria-label="Filter projects" id="filters"></div>
                <ul class="project-grid" id="project-list"></ul>
              </section>
            </main>
          </body>
          </html>
        `, {
          notes: [
            [11, 'الـ `type="module"` بيعمل defer تلقائيًا، فمش هيوقف الـ parsing.', '`type="module"` is deferred automatically, so it never blocks parsing.'],
            [14, 'الـ skip link بيخلي مستخدم الكيبورد يتخطى الـ nav على طول.', 'The skip link lets keyboard users jump past the navigation.'],
            [21, 'الـ `aria-pressed` بيعرّف الـ screen reader إن الزرار toggle.', '`aria-pressed` tells screen readers the button is a toggle.'],
          ],
        }),
        code('css', `
          /* tokens.css */
          :root {
            --bg: #ffffff; --fg: #1a1a1a; --accent: #2563eb;
            --space: clamp(1rem, 2vw, 2rem);
            --radius: 12px;
          }
          [data-theme="dark"] { --bg: #0f172a; --fg: #e2e8f0; --accent: #60a5fa; }

          /* layout.css — mobile first */
          .project-grid {
            display: grid;
            gap: var(--space);
            grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
            list-style: none; padding: 0;
          }
          @media (prefers-reduced-motion: no-preference) {
            .card { transition: transform .2s ease; }
            .card:hover { transform: translateY(-4px); }
          }
        `, {
          notes: [
            [7, 'الـ dark mode كله مجرد تغيير tokens، مفيش CSS مكرر.', 'Dark mode is just a token swap; no duplicated CSS.'],
            [13, 'الـ `auto-fill` مع `minmax(min(100%, 280px), 1fr)` بيعمل grid responsive من غير ولا media query وما بيعملش overflow على شاشة 320px.', '`auto-fill` with `minmax(min(100%, 280px), 1fr)` gives a responsive grid with no media query and no overflow at 320px.'],
            ['16-19', 'الـ animation بس للناس اللي ما طلبتش تقليل الحركة.', 'Animations only apply for users who have not requested reduced motion.'],
          ],
        }),
      ]),
      sec('javascript', t('الـ JavaScript: theme وفلترة وفورم', 'JavaScript: theme, filtering and form'), [
        code('javascript', `
          // scripts/theme.js
          const KEY = 'theme';
          export function initTheme() {
            const btn = document.getElementById('theme-toggle');
            const saved = localStorage.getItem(KEY);
            const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
            apply(saved ?? (prefersDark ? 'dark' : 'light'));
            btn.addEventListener('click', () => {
              const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
              apply(next);
              localStorage.setItem(KEY, next);
            });
            function apply(theme) {
              document.documentElement.dataset.theme = theme;
              btn.setAttribute('aria-pressed', String(theme === 'dark'));
            }
          }
        `, {
          notes: [
            [7, 'الأولوية: اختيار المستخدم المحفوظ، وبعدين إعداد الـ OS.', 'Priority: the saved user choice, then the OS setting.'],
          ],
        }),
        code('javascript', `
          // scripts/projects.js
          export async function initProjects() {
            const list = document.getElementById('project-list');
            const filters = document.getElementById('filters');
            const projects = await fetch('data/projects.json').then((r) => r.json());
            const tags = ['All', ...new Set(projects.flatMap((p) => p.tags))];

            filters.innerHTML = tags
              .map((tag) => \`<button type="button" data-tag="\${tag}" aria-pressed="\${tag === 'All'}">\${tag}</button>\`)
              .join('');

            filters.addEventListener('click', (e) => {
              const btn = e.target.closest('button[data-tag]');
              if (!btn) return;
              filters.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
              render(btn.dataset.tag);
            });

            function render(tag) {
              const visible = tag === 'All' ? projects : projects.filter((p) => p.tags.includes(tag));
              list.replaceChildren(...visible.map(card));
            }
            function card(p) {
              const li = document.createElement('li');
              li.className = 'card';
              const title = document.createElement('h3');
              title.textContent = p.title; // textContent: no XSS from data
              li.append(title);
              return li;
            }
            render('All');
          }
        `, {
          notes: [
            [6, 'الـ `Set` بيشيل التكرار من الـ tags.', '`Set` removes duplicate tags.'],
            [12, 'Event delegation: listener واحد على الأب بدل listener لكل زرار.', 'Event delegation: one listener on the parent instead of one per button.'],
            [27, 'بنستخدم `textContent` مش `innerHTML` للبيانات عشان نتجنب XSS.', 'We use `textContent`, not `innerHTML`, for data to avoid XSS.'],
          ],
        }),
        code('javascript', `
          // scripts/contact.js — progressive enhancement of a normal <form action="https://formspree.io/f/xxx" method="POST">
          export function initContact() {
            const form = document.getElementById('contact-form');
            const status = document.getElementById('form-status'); // has aria-live="polite"
            form.addEventListener('submit', async (e) => {
              e.preventDefault();
              if (!form.checkValidity()) return form.reportValidity();
              status.textContent = 'Sending…';
              try {
                const res = await fetch(form.action, {
                  method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' },
                });
                if (!res.ok) throw new Error(res.statusText);
                form.reset();
                status.textContent = 'Thanks! I will reply soon.';
              } catch {
                status.textContent = 'Could not send. Please email me directly.';
              }
            });
          }
        `, {
          notes: [
            [1, 'الفورم شغال من غير JS أصلًا (submit عادي). الـ JS بس بيحسّن التجربة.', 'The form works without JS (plain submit). JS only improves the experience.'],
            [4, 'الـ `aria-live` بيخلي الـ screen reader يقرا رسالة الحالة.', '`aria-live` makes screen readers announce the status message.'],
          ],
        }),
        mistake(
          'غلطة شائعة: إنك تحط الـ API key بتاع خدمة الإيميل في الـ JS. أي حاجة في الـ frontend مكشوفة للكل. استخدم form service بـ endpoint عام أو serverless function بتحتفظ بالـ secret.',
          'Common mistake: putting an email-service API key in frontend JS. Everything in the frontend is public. Use a form service with a public endpoint or a serverless function that holds the secret.',
        ),
      ]),
      sec('steps', t('خطوات التنفيذ بالترتيب', 'Implementation steps in order'), [
        ol(
          ['اكتب المحتوى الأول (نصوص حقيقية مش Lorem ipsum) عشان التصميم يخدم المحتوى.', 'Write real content first (no Lorem ipsum) so the design serves the content.'],
          ['ابني HTML semantic كامل واتأكد إنه مقروء من غير CSS.', 'Build complete semantic HTML and check it reads well with no CSS.'],
          ['حط الـ tokens والـ base styles، وبعدين layout بـ mobile-first.', 'Add tokens and base styles, then a mobile-first layout.'],
          ['ضيف الـ JS modules واحدة واحدة، وكل واحدة commit لوحدها.', 'Add JS modules one at a time, one commit each.'],
          ['حسّن الصور: WebP/AVIF، `srcset`، `loading="lazy"` لكل حاجة تحت الـ fold، و`width`/`height` لمنع الـ CLS.', 'Optimize images: WebP/AVIF, `srcset`, `loading="lazy"` below the fold, and `width`/`height` to prevent CLS.'],
          ['شغّل Lighthouse و axe وصلّح المشاكل.', 'Run Lighthouse and axe and fix findings.'],
          ['اعمل deploy واربط domain.', 'Deploy and attach a domain.'],
        ),
      ]),
      sec('testing-deploy', t('الاختبار والـ Deployment', 'Testing and deployment'), [
        table(
          [t('نوع الاختبار', 'Test type'), t('الأداة', 'Tool'), t('بنتأكد من إيه', 'What we verify')],
          [t('يدوي بالكيبورد', 'Manual keyboard'), 'Tab / Shift+Tab / Enter', t('كل حاجة تتوصل وفيه focus ظاهر', 'Everything reachable with a visible focus ring')],
          ['Accessibility', 'axe DevTools, Lighthouse', t('contrast و labels و headings', 'Contrast, labels, heading order')],
          [t('الأداء', 'Performance'), 'Lighthouse, WebPageTest', 'LCP, CLS, INP'],
          ['HTML validity', 'W3C validator', t('مفيش tags مكسورة', 'No broken markup')],
          [t('الروابط', 'Links'), 'lychee / linkinator', t('مفيش روابط ميتة', 'No dead links')],
        ),
        p(
          'للـ deployment، أي static host ينفع: GitHub Pages أو Netlify أو Vercel أو Cloudflare Pages. الميزة إن كل push على `main` بيعمل deploy تلقائي، وكل pull request بياخد preview URL.',
          'For deployment any static host works: GitHub Pages, Netlify, Vercel or Cloudflare Pages. Every push to `main` deploys automatically, and every pull request gets a preview URL.',
        ),
        code('yaml', `
          # .github/workflows/ci.yml — quality gate before deploy
          name: ci
          on: [pull_request]
          jobs:
            lighthouse:
              runs-on: ubuntu-latest
              steps:
                - uses: actions/checkout@v4
                - run: npx @lhci/cli autorun --collect.staticDistDir=. --assert.preset=lighthouse:recommended
        `, {
          notes: [[9, 'الـ PR بيفشل لو الأداء أو الـ a11y نزلوا تحت الحد.', 'The PR fails if performance or accessibility drop below the threshold.']],
        }),
      ]),
      sec('decisions', t('القرارات الهندسية', 'Engineering decisions'), [
        table(
          [t('القرار', 'Decision'), t('البديل', 'Alternative'), t('ليه اخترناه', 'Why we chose it')],
          ['Vanilla HTML/CSS/JS', 'React / Next.js', t('محتوى ثابت، حجم أقل، مفيش build step', 'Static content, smaller bundle, no build step')],
          ['projects.json', t('HTML مكتوب يدوي', 'Hand-written HTML'), t('إضافة مشروع = تعديل JSON بس', 'Adding a project is a JSON edit')],
          ['CSS custom properties', 'Sass variables', t('بتتغير وقت التشغيل (dark mode)', 'They change at runtime (dark mode)')],
          ['Form service', t('backend خاص بيك', 'Own backend'), t('مفيش server تصونه', 'No server to maintain')],
        ),
        best(
          'في الـ README اكتب قسم "Decisions" زي الجدول ده. في الـ interview لما يسألوك "ليه عملت كده؟" هيكون عندك إجابة جاهزة ومقنعة.',
          'Add a "Decisions" section like this table to your README. When an interviewer asks "why did you do it this way?" you will have a ready, convincing answer.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنحط `width` و`height` على الـ `<img>`؟', 'Why set `width` and `height` on `<img>`?'),
        options: [t('عشان الصورة تبقى أصغر في الحجم', 'To make the file smaller'), t('عشان المتصفح يحجز المساحة ويمنع الـ layout shift', 'So the browser reserves space and prevents layout shift'), t('عشان الـ SEO بس', 'Only for SEO'), t('مالهاش لازمة مع CSS', 'They are useless with CSS')],
        answer: 1,
        explanation: t('المتصفح بيحسب الـ aspect ratio قبل ما الصورة تنزل، فالمحتوى ما يتنططش وده بيحسن الـ CLS.', 'The browser computes the aspect ratio before the image loads, so content does not jump, improving CLS.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه معنى progressive enhancement في الـ contact form؟', 'What does progressive enhancement mean for the contact form?'),
        options: [t('الفورم بيشتغل بـ JS بس', 'The form only works with JS'), t('الفورم شغال كـ HTML عادي والـ JS بيحسن التجربة', 'The form works as plain HTML and JS improves the experience'), t('بنحمل الـ JS بعد 5 ثواني', 'JS loads after 5 seconds'), t('بنستخدم polyfills', 'We use polyfills')],
        answer: 1,
        explanation: t('الأساس شغال من غير JS، وأي حاجة زيادة طبقة فوقه.', 'The baseline works without JS; anything extra is layered on top.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه استخدمنا `textContent` في render الـ cards؟', 'Why use `textContent` when rendering cards?'),
        options: [t('أسرع من أي حاجة', 'It is the fastest API'), t('بيمنع تنفيذ HTML/JS جاي من البيانات (XSS)', 'It prevents HTML/JS from data being executed (XSS)'), t('عشان الـ CSS يشتغل', 'So CSS applies'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('الـ `textContent` بيتعامل مع القيمة كنص عادي، فأي `<script>` مش هيتنفذ.', '`textContent` treats the value as plain text, so no markup is executed.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('ضيف بحث نصي للمشاريع', 'Add text search to projects'),
        difficulty: 'beginner',
        requirements: [
          t('input بحث يفلتر بالاسم أو الوصف مع الفلتر الحالي', 'A search input that filters by title or description together with the active tag'),
          t('استخدم debounce بـ 200ms', 'Debounce input by 200ms'),
          t('اعرض رسالة "No projects found" لو مفيش نتايج', 'Show "No projects found" when nothing matches'),
        ],
        hints: [t('خزّن الـ tag الحالي والـ query في state object واحد', 'Keep the active tag and query in one state object')],
        solution: {
          lang: 'javascript',
          code: `const state = { tag: 'All', q: '' };
let timer;
search.addEventListener('input', (e) => {
  clearTimeout(timer);
  timer = setTimeout(() => { state.q = e.target.value.trim().toLowerCase(); render(); }, 200);
});
function render() {
  const visible = projects.filter((p) =>
    (state.tag === 'All' || p.tags.includes(state.tag)) &&
    (p.title + ' ' + p.description).toLowerCase().includes(state.q));
  list.replaceChildren(...(visible.length ? visible.map(card) : [emptyMessage()]));
}`,
        },
        explanation: t('الفلترين بيتجمعوا بـ AND على نفس الـ state، والـ debounce بيقلل عدد مرات الـ render وقت الكتابة.', 'Both filters combine with AND over one state object, and debouncing reduces renders while typing.'),
      },
    ],
    interview: [
      {
        q: t('ليه ما استخدمتش framework في الـ portfolio؟', 'Why did you not use a framework for your portfolio?'),
        a: t('لأن المحتوى ثابت تقريبًا والتفاعل بسيط. Framework كان هيزود الـ bundle size ويحتاج build step من غير فايدة. قست ده بـ Lighthouse والنتيجة 100 في الأداء. لو الموقع كبر وبقى فيه blog بمئات الصفحات كنت هفكر في static site generator.', 'The content is mostly static and interactivity is minimal. A framework would add bundle size and a build step with no benefit. I measured it with Lighthouse and scored 100 on performance. If the site grew into a blog with hundreds of pages I would consider a static site generator.'),
        level: 'junior',
        kind: 'scenario',
        followUps: [t('إمتى هتغير رأيك؟', 'When would you change your mind?')],
        mistakes: [t('تقول "عشان أنا مش بعرف React" بدل ما تشرح trade-off', 'Saying "because I do not know React" instead of explaining a trade-off')],
      },
      {
        q: t('إزاي اتأكدت إن الموقع accessible؟', 'How did you make sure the site is accessible?'),
        a: t('HTML semantic، skip link، focus ظاهر، contrast بنسبة 4.5:1، `aria-pressed` للأزرار الـ toggle، `aria-live` لرسايل الفورم، وجربته بالكيبورد بس وبـ screen reader (NVDA/VoiceOver) وكمان axe.', 'Semantic HTML, a skip link, visible focus, 4.5:1 contrast, `aria-pressed` on toggles, `aria-live` for form status, and I tested keyboard-only, with a screen reader (NVDA/VoiceOver) and with axe.'),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه الفرق بين `aria-label` و`aria-labelledby`؟', 'What is the difference between `aria-label` and `aria-labelledby`?')],
      },
    ],
    related: ['html', 'css', 'responsive', 'js-basics', 'browser', 'projects-dashboard'],
    realWorld: [
      t('الـ landing pages والمواقع التسويقية بتتبني بنفس الطريقة: static + CDN + تحسين تدريجي.', 'Landing pages and marketing sites are built the same way: static + CDN + progressive enhancement.'),
      t('الـ portfolio نفسه أول حاجة recruiter بيشوفها، فالأداء والوضوح بيأثروا على فرصتك.', 'Your portfolio is the first thing a recruiter sees, so performance and clarity directly affect your chances.'),
    ],
  },
];
export default lessons;
