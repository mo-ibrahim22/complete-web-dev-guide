import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const browserLessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 5
  {
    id: 'web-hosting-static-dynamic',
    title: t('الاستضافة والمواقع الـ Static والـ Dynamic', 'Web Hosting, Static and Dynamic Sites'),
    summary: t(
      'الفرق بين الموقع الـ static والـ dynamic، وأنواع الاستضافة من shared hosting لحد الـ serverless والـ CDNs، وإزاي تختار.',
      'The difference between static and dynamic sites, the hosting options from shared hosting to serverless and CDNs, and how to choose.',
    ),
    difficulty: 'beginner',
    minutes: 15,
    prerequisites: ['web-internet-and-www'],
    objectives: [
      t('تفرق بين static و dynamic و SSR و SSG', 'Distinguish static, dynamic, SSR and SSG'),
      t('تعرف أنواع الاستضافة ومميزات وعيوب كل نوع', 'Know the hosting types and their trade-offs'),
      t('تفهم دور الـ CDN', 'Understand the role of a CDN'),
      t('تنشر موقع static على الإنترنت', 'Deploy a static site to the Internet'),
    ],
    sections: [
      sec('static-vs-dynamic', t('Static vs Dynamic', 'Static vs dynamic'), [
        p(
          "الموقع الـ **static** عبارة عن ملفات جاهزة (HTML, CSS, JS, صور) السيرفر بيرجعها زي ما هي لأي حد — زي المنيو المطبوع في المطعم: نفس الورقة للكل. الموقع الـ **dynamic** السيرفر بيبني الـ response وقت الطلب حسب مين بيطلب وإيه اللي في الـ database — زي الشيف اللي بيعملك الطبق حسب طلبك.",
          'A **static** site is a set of ready-made files (HTML, CSS, JS, images) the server returns as-is to everyone — like a printed restaurant menu: the same sheet for every customer. A **dynamic** site builds each response at request time based on who is asking and what is in the database — like a chef cooking your dish to order.',
        ),
        diagram(t(`
          flowchart LR
            subgraph ST["Static"]
              U1["مستخدم"] --> W1["Web server / CDN"] --> F1["about.html جاهز"]
            end
            subgraph DY["Dynamic"]
              U2["مستخدم"] --> W2["App server"] --> DB[("Database")]
              W2 --> T["Template + data = HTML جديد"]
            end
        `, `
          flowchart LR
            subgraph ST["Static"]
              U1["User"] --> W1["Web server / CDN"] --> F1["prebuilt about.html"]
            end
            subgraph DY["Dynamic"]
              U2["User"] --> W2["App server"] --> DB[("Database")]
              W2 --> T["Template + data = fresh HTML"]
            end
        `)),
        table(
          ['', 'Static', 'Dynamic'],
          [t('المحتوى', 'Content'), t('نفسه للكل', 'Same for everyone'), t('بيتغير حسب المستخدم/الداتا', 'Varies by user/data')],
          [t('السرعة', 'Speed'), t('سريع جداً، يتخزن في CDN', 'Very fast, CDN-cacheable'), t('أبطأ، فيه processing و DB', 'Slower; processing and DB work')],
          [t('التكلفة', 'Cost'), t('رخيص أو ببلاش', 'Cheap or free'), t('محتاج سيرفر شغال طول الوقت', 'Needs a running server')],
          [t('الأمان', 'Security'), t('سطح هجوم صغير', 'Small attack surface'), t('محتاج حماية (SQLi, auth...)', 'Needs hardening (SQLi, auth…)')],
          [t('أمثلة', 'Examples'), t('Portfolio، docs، landing page', 'Portfolio, docs, landing page'), t('فيسبوك، متجر، بنك', 'Social network, store, bank')],
        ),
        h('الأنواع اللي في النص', 'The in-between models'),
        ul(
          ['**SSG** (Static Site Generation): بتبني صفحات HTML من الداتا وقت الـ build (Astro, Next.js `generateStaticParams`). سرعة static مع محتوى من database.', '**SSG** (Static Site Generation): HTML is built from data at build time (Astro, Next.js `generateStaticParams`). Static speed with database content.'],
          ['**SSR** (Server-Side Rendering): الـ HTML بيتبني مع كل request (PHP, Laravel Blade, Next.js dynamic).', '**SSR** (Server-Side Rendering): HTML is built per request (PHP, Laravel Blade, dynamic Next.js).'],
          ['**CSR / SPA**: السيرفر بيرجع HTML شبه فاضي + JS، والـ JS يجيب الداتا من API ويرسم الصفحة (React/Angular التقليدي). الملفات نفسها static لكن الموقع dynamic.', '**CSR / SPA**: the server returns a near-empty HTML shell plus JS, which fetches data from an API and renders (classic React/Angular). The files are static yet the app is dynamic.'],
        ),
        info(
          "يعني \"static\" بيوصف إزاي الملفات بتتخدم، مش إن الصفحة مفيهاش تفاعل. موقع React كامل ممكن يتنشر على static hosting عادي جداً.",
          '"Static" describes how files are served, not a lack of interactivity. A full React app can be deployed on plain static hosting.',
        ),
      ]),
      sec('hosting', t('أنواع الاستضافة', 'Hosting types'), [
        p(
          "الـ **Web hosting** يعني إنك تأجر مكان على كمبيوتر متوصل بالإنترنت 24 ساعة عشان ملفات موقعك أو الـ app بتاعك يبقى متاح. الاختيار بيعتمد على نوع الموقع، الميزانية، وقد إيه عايز تتحكم.",
          '**Web hosting** means renting space on an always-online computer so your files or app are reachable. The choice depends on the site type, budget and how much control you want.',
        ),
        table(
          [t('النوع', 'Type'), t('بيعمل إيه', 'What you get'), t('مناسب لـ', 'Good for'), t('أمثلة', 'Examples')],
          ['Static / Jamstack', t('ترفع ملفات، يتوزعوا على CDN', 'Upload files; served from a CDN'), t('Portfolio، docs، SPA', 'Portfolios, docs, SPAs'), 'GitHub Pages, Netlify, Cloudflare Pages, Vercel'],
          ['Shared hosting', t('سيرفر متقسم بين مواقع كتير + cPanel', 'One server shared by many sites + cPanel'), t('WordPress/PHP صغير', 'Small WordPress/PHP sites'), 'Hostinger, Namecheap'],
          ['VPS', t('جهاز افتراضي، root access، إنت المسؤول عن كل حاجة', 'A virtual machine with root; you manage everything'), t('Backends، تحكم كامل', 'Backends, full control'), 'DigitalOcean, Hetzner, Linode'],
          ['PaaS', t('ترفع الكود والمنصة تشغله وتعمل scaling', 'Push code; the platform runs and scales it'), t('APIs بسرعة من غير DevOps', 'APIs without DevOps work'), 'Render, Railway, Heroku, Laravel Cloud'],
          ['Serverless', t('functions بتشتغل مع كل request وبتدفع على الاستخدام', 'Per-request functions, pay per use'), t('traffic متقلب', 'Spiky traffic'), 'AWS Lambda, Vercel Functions, Cloudflare Workers'],
          ['Cloud IaaS', t('كل حاجة: سيرفرات، شبكات، databases', 'Everything: servers, networks, databases'), t('شركات كبيرة', 'Large systems'), 'AWS, GCP, Azure'],
        ),
        h('الـ CDN', 'CDNs'),
        p(
          "الـ **CDN** (Content Delivery Network) شبكة سيرفرات (edge) في مدن كتير حوالين العالم بتخزن نسخ من ملفاتك. المستخدم في القاهرة بياخد الملف من edge قريب (مثلاً في مارسيليا أو القاهرة نفسها) بدل سيرفر في أمريكا، فالـ latency بتقل جداً.",
          'A **CDN** (Content Delivery Network) is a network of edge servers in many cities that cache copies of your files. A user in Cairo fetches from a nearby edge instead of a US origin, drastically cutting latency.',
        ),
        diagram(`
          flowchart LR
            U["User in Cairo"] -->|"10 ms"| E["CDN edge nearby"]
            E -->|"cache miss only"| O["Origin server in Virginia"]
        `),
      ]),
      sec('deploy', t('مثال: انشر موقع static في دقيقتين', 'Example: deploy a static site in two minutes'), [
        code('bash', `
          mkdir my-site && cd my-site
          echo '<!doctype html><title>Hi</title><h1>Ahlan!</h1>' > index.html
          git init && git add . && git commit -m "first page"
          git remote add origin https://github.com/<you>/my-site.git
          git push -u origin main
          # GitHub → Settings → Pages → Deploy from branch: main
        `, {
          notes: [
            [2, 'أقل ملف HTML صالح — السيرفر هيرجعه زي ما هو.', 'A minimal valid HTML file — the server returns it as-is.'],
            [6, 'GitHub Pages بيخدم الملفات static على `https://<you>.github.io/my-site` ومعاه HTTPS ببلاش.', 'GitHub Pages serves the files at `https://<you>.github.io/my-site` with free HTTPS.'],
          ],
          output: 'https://<you>.github.io/my-site  →  Ahlan!',
        }),
        tip(
          "لو عندك React/Vite app: `npm run build` بيطلعلك فولدر `dist` كله static — ارفعه على أي static host. بس لو بتستخدم client-side routing، اعمل fallback لـ `index.html` عشان الـ refresh على `/about` ميجيبش 404.",
          'For a React/Vite app, `npm run build` outputs a fully static `dist` folder — upload it to any static host. If you use client-side routing, configure a fallback to `index.html` so refreshing `/about` does not return 404.',
        ),
        mistake(
          "ترفع API keys سرية (زي مفتاح Stripe الـ secret) في كود الـ frontend على static hosting. أي ملف static بيتقرا من أي حد. الأسرار مكانها السيرفر أو serverless function.",
          'Shipping secret API keys (like a Stripe secret key) in frontend code on static hosting. Any static file is readable by anyone. Secrets belong on a server or in a serverless function.',
        ),
        best(
          "ابدأ بأبسط حاجة تكفي: static + CDN للمحتوى الثابت، و PaaS للـ API. انقل لـ VPS أو cloud لما يبقى عندك سبب حقيقي (تكلفة، تحكم، compliance).",
          'Start with the simplest thing that works: static + CDN for fixed content, PaaS for the API. Move to a VPS or cloud only for a concrete reason (cost, control, compliance).',
        ),
        warn(
          "الـ shared hosting الرخيص غالباً بطيء ومحدود (مفيش Node، مفيش SSH أحياناً). مناسب لـ WordPress بسيط بس.",
          'Cheap shared hosting is often slow and restricted (no Node, sometimes no SSH). It suits simple WordPress sites only.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('تطبيق React معمول build ومرفوع على Netlify. ده؟', 'A built React app deployed on Netlify is…'),
        options: [t('static hosting لتطبيق dynamic من ناحية الـ UI', 'Static hosting of an app that is dynamic in the UI'), t('SSR', 'SSR'), t('shared hosting', 'Shared hosting'), t('مستحيل', 'Impossible')],
        answer: 0,
        explanation: t('الملفات static، والـ JS بيجيب الداتا ويرسم في المتصفح (CSR).', 'The files are static; JS fetches data and renders in the browser (CSR).'),
        difficulty: 'intermediate',
      },
      {
        q: t('فايدة الـ CDN الأساسية؟', 'Main benefit of a CDN?'),
        options: [t('يشفر الـ database', 'Encrypts the database'), t('يقرب الملفات من المستخدم ويقلل الـ latency والحمل على الـ origin', 'Moves files closer to users, cutting latency and origin load'), t('يكتب HTML', 'Writes HTML'), t('بديل للـ DNS', 'Replaces DNS')],
        answer: 1,
        explanation: t('الـ edges بتخزن نسخ وبترد من مكان قريب.', 'Edges cache copies and respond from nearby.'),
        difficulty: 'beginner',
      },
      {
        q: t('مدونة محتواها بيتغير مرة في الأسبوع ومحتاجة SEO قوي. الأنسب؟', 'A blog updated weekly that needs strong SEO. Best fit?'),
        options: [t('SPA بـ CSR بس', 'Pure CSR SPA'), t('SSG', 'SSG'), t('VPS بـ PHP مخصوص', 'Custom PHP on a VPS'), t('Serverless لكل صفحة', 'Serverless per page')],
        answer: 1,
        explanation: t('SSG بيطلع HTML كامل جاهز للـ crawlers وسريع جداً، ونعمل rebuild لما المحتوى يتغير.', 'SSG produces complete, fast HTML for crawlers; rebuild when content changes.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اختار الاستضافة', 'Choose the hosting'),
        difficulty: 'beginner',
        requirements: [
          t('لكل مشروع اقترح نوع استضافة وبرر: (1) portfolio شخصي، (2) API لـ app توصيل أكل بـ Node و PostgreSQL، (3) متجر WordPress صغير، (4) webhook بيجيله 10 requests في اليوم.', 'Suggest and justify hosting for: (1) a personal portfolio, (2) a Node + PostgreSQL API for a food-delivery app, (3) a small WordPress store, (4) a webhook receiving 10 requests per day.'),
        ],
        expected: t('4 اختيارات مع سبب واضح لكل واحد.', 'Four choices, each with a clear reason.'),
        solution: {
          lang: 'text',
          code: `1) Portfolio      → GitHub Pages / Netlify (static, free, CDN, HTTPS)
2) Delivery API   → PaaS (Render/Railway) + managed PostgreSQL; VPS later if cost/control demands
3) WordPress shop → Managed WordPress or shared hosting with PHP + MySQL
4) Rare webhook   → Serverless function (pay per request, zero idle cost)`,
        },
        explanation: t('الفكرة إنك توفق بين طبيعة الحمل (ثابت/متقلب)، ومحتاج سيرفر شغال ولا لأ، والتكلفة.', 'Match the workload shape (steady/spiky), whether a long-running server is needed, and cost.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين SSR و SSG و CSR؟ وإمتى تستخدم كل واحد؟', 'SSR vs SSG vs CSR — when to use each?'),
        a: t(
          'الـ SSG بيبني HTML وقت الـ build: أسرع حاجة ومناسب للمحتوى اللي مبيتغيرش كتير. الـ SSR بيبني HTML مع كل request: مناسب لمحتوى شخصي أو بيتغير بسرعة ومحتاج SEO. الـ CSR بيبعت shell والـ JS يرسم: مناسب للـ dashboards ورا login مش محتاجة SEO. الفريموركات الحديثة بتخليك تخلط بينهم لكل صفحة.',
          'SSG renders HTML at build time: fastest, ideal for rarely changing content. SSR renders per request: for personalised or fast-changing content that needs SEO. CSR ships a shell and renders with JS: fine for dashboards behind login with no SEO needs. Modern frameworks let you mix per route.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه هو ISR أو revalidation؟', 'What is ISR / revalidation?')],
      },
      {
        q: t('ليه SPA بترجع 404 لما تعمل refresh على /about على static host؟ وإزاي تحلها؟', 'Why does an SPA 404 when refreshing /about on a static host, and how do you fix it?'),
        a: t(
          'السيرفر بيدور على ملف `/about/index.html` ومش لاقيه لأن الـ routing بيحصل في الـ JS. الحل: rewrite rule ترجع `index.html` لأي path مش ملف (مثلاً `_redirects` في Netlify أو `try_files $uri /index.html` في Nginx).',
          'The server looks for `/about/index.html`, which does not exist because routing happens in JS. Fix: a rewrite rule serving `index.html` for any non-file path (e.g. Netlify `_redirects` or Nginx `try_files $uri /index.html`).',
        ),
        level: 'junior',
        kind: 'debugging',
      },
    ],
    related: ['web-internet-and-www', 'web-url-to-page', 'nextjs', 'infra'],
    realWorld: [
      t('مواقع الـ documentation (زي React docs) بتستخدم SSG على CDN.', 'Documentation sites (like the React docs) use SSG on a CDN.'),
      t('المتاجر الكبيرة بتخلط: صفحات المنتجات SSG/ISR، والسلة والحساب SSR أو CSR.', 'Large stores mix modes: product pages SSG/ISR, cart and account SSR or CSR.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 6
  {
    id: 'web-browser-rendering',
    title: t('المتصفح بيرسم الصفحة إزاي؟ (Critical Rendering Path)', 'How Browsers Render a Page (Critical Rendering Path)'),
    summary: t(
      'من bytes الـ HTML لحد pixels على الشاشة: DOM و CSSOM و render tree و layout و paint و composite، وإيه اللي بيعمل block.',
      'From HTML bytes to pixels: DOM, CSSOM, render tree, layout, paint and composite — and what blocks rendering.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['web-http-request-response'],
    objectives: [
      t('تشرح مراحل الـ critical rendering path بالترتيب', 'Explain the stages of the critical rendering path in order'),
      t('تفرق بين DOM و CSSOM و render tree', 'Distinguish DOM, CSSOM and the render tree'),
      t('تعرف إيه اللي بيعمل render-blocking و parser-blocking', 'Know what is render-blocking vs parser-blocking'),
      t('تفهم reflow و repaint و composite وتأثيرهم على الأداء', 'Understand reflow, repaint and composite and their performance cost'),
    ],
    sections: [
      sec('pipeline', t('الصورة الكبيرة', 'The big picture'), [
        p(
          "المتصفح بيستقبل الـ HTML كـ **bytes** في stream، ومش بيستنى الملف كله — بيبدأ يقرا ويبني وهو بيستلم. الرحلة من bytes لـ pixels اسمها **Critical Rendering Path**:",
          'The browser receives HTML as a stream of **bytes** and does not wait for the whole file — it parses and builds as data arrives. The journey from bytes to pixels is the **Critical Rendering Path**:',
        ),
        diagram(t(`
          flowchart LR
            HTML["HTML bytes"] --> TOK["Tokenize + Parse"] --> DOM["DOM Tree"]
            CSS["CSS bytes"] --> CP["Parse"] --> CSSOM["CSSOM Tree"]
            DOM --> RT["Render Tree: العناصر الظاهرة + الستايل المحسوب"]
            CSSOM --> RT
            RT --> L["Layout: المقاسات والأماكن"]
            L --> P["Paint: رسم layers إلى bitmaps"]
            P --> C["Composite: تركيب الطبقات على الـ GPU"]
            C --> S["الشاشة"]
        `, `
          flowchart LR
            HTML["HTML bytes"] --> TOK["Tokenize + Parse"] --> DOM["DOM Tree"]
            CSS["CSS bytes"] --> CP["Parse"] --> CSSOM["CSSOM Tree"]
            DOM --> RT["Render Tree: visible nodes + computed styles"]
            CSSOM --> RT
            RT --> L["Layout: sizes and positions"]
            L --> P["Paint: layers to bitmaps"]
            P --> C["Composite: layers combined on the GPU"]
            C --> S["Screen"]
        `), t('الـ Critical Rendering Path', 'The Critical Rendering Path')),
      ]),
      sec('dom-cssom', t('الـ DOM والـ CSSOM', 'DOM and CSSOM'), [
        p(
          "**الـ DOM** (Document Object Model): المتصفح بيحول الـ HTML لـ tokens (start tag، end tag، text) وبعدين لـ nodes متنظمة في شجرة. ده الـ object اللي JavaScript بتتعامل معاه بـ `document.querySelector`. الـ HTML parser متسامح جداً — لو نسيت تقفل `<p>` هيصلحها.",
          '**DOM** (Document Object Model): the browser converts HTML into tokens (start tag, end tag, text) and then into nodes arranged in a tree. This is the object JavaScript manipulates via `document.querySelector`. The HTML parser is very forgiving — a missing `</p>` gets repaired.',
        ),
        code('html', `
          <html>
            <head><link rel="stylesheet" href="style.css"></head>
            <body>
              <h1>Menu</h1>
              <p class="hidden">Secret</p>
              <p>Koshary <span>45 EGP</span></p>
            </body>
          </html>
        `, {
          notes: [
            [2, 'لما الـ parser يلاقي الـ `link` بيبدأ يحمل الـ CSS بالتوازي.', 'On hitting `link`, the parser starts downloading CSS in parallel.'],
            [5, 'العنصر ده هيبقى في الـ DOM حتى لو الـ CSS خفاه.', 'This element is in the DOM even if CSS hides it.'],
          ],
        }),
        p(
          "**الـ CSSOM**: نفس الفكرة للـ CSS — شجرة فيها كل القواعد بعد تطبيق الـ cascade والـ inheritance. الفرق المهم: الـ CSSOM **مينفعش يتبني جزئياً** لأن قاعدة في آخر الملف ممكن تلغي قاعدة في أوله. عشان كده الـ CSS **render-blocking**: المتصفح مش هيرسم أي حاجة لحد ما الـ CSS بتاع الـ `<head>` يتحمل ويتعمله parse.",
          '**CSSOM**: the same idea for CSS — a tree of all rules after the cascade and inheritance are applied. Crucially, the CSSOM **cannot be built incrementally**, because a rule at the end of a file can override one at the start. That is why CSS is **render-blocking**: nothing is painted until the CSS in `<head>` is downloaded and parsed.',
        ),
        diagram(`
          flowchart TB
            subgraph DOMT["DOM"]
              html --> head
              html --> body
              body --> h1
              body --> p1["p.hidden"]
              body --> p2["p"]
              p2 --> span
            end
            subgraph RTT["Render Tree"]
              rbody["body"] --> rh1["h1"]
              rbody --> rp2["p"]
              rp2 --> rspan["span"]
            end
        `, t('الـ head والـ p.hidden مش موجودين في الـ render tree', 'head and p.hidden are absent from the render tree')),
      ]),
      sec('render-tree-layout', t('الـ Render Tree والـ Layout', 'Render tree and layout'), [
        p(
          "الـ **Render Tree** = الـ DOM + الـ CSSOM، بس فيه العناصر **الظاهرة** بس. عناصر زي `<head>` و `<script>` واللي عليها `display: none` مش بتدخل. لكن `visibility: hidden` بتدخل (بتاخد مكان بس مش ظاهرة). والـ pseudo-elements زي `::before` بتدخل رغم إنها مش في الـ DOM.",
          'The **render tree** combines DOM and CSSOM but contains only **visible** nodes. `<head>`, `<script>` and anything with `display: none` are excluded. `visibility: hidden` elements are included (they take space but are invisible), and pseudo-elements like `::before` are included even though they are not in the DOM.',
        ),
        p(
          "بعد كده **Layout** (اسمه reflow في Firefox): المتصفح يحسب المقاس والمكان الهندسي لكل box بالـ pixels، بادئاً من الـ viewport. `width: 50%` بتتحول لرقم حقيقي هنا. الـ layout مكلف لأن تغيير عنصر واحد ممكن يأثر على كل اللي حواليه.",
          'Next comes **layout** (called reflow in Firefox): the browser computes the exact geometry of every box in pixels, starting from the viewport. `width: 50%` becomes a concrete number here. Layout is expensive because changing one element can affect everything around it.',
        ),
      ]),
      sec('paint-composite', t('الـ Paint والـ Composite', 'Paint and composite'), [
        p(
          "**Paint**: تحويل كل box لـ pixels فعلية — ألوان، نصوص، borders، ظلال، صور. المتصفح بيقسم الصفحة لـ **layers**. **Composite**: الـ GPU بيركب الـ layers فوق بعض بالترتيب الصح. عناصر زي اللي عليها `transform` أو `opacity` متحركة أو `will-change` بتاخد layer خاصة بيها، فتحريكها مش محتاج layout ولا paint — composite بس.",
          '**Paint** turns each box into actual pixels — colours, text, borders, shadows, images. The browser splits the page into **layers**. **Composite**: the GPU stacks the layers in the right order. Elements with animated `transform`/`opacity` or `will-change` get their own layer, so animating them skips layout and paint — composite only.',
        ),
        table(
          [t('لما تغير', 'When you change'), 'Layout', 'Paint', 'Composite', t('التكلفة', 'Cost')],
          ['width, height, top, margin, font-size', '✔', '✔', '✔', t('الأغلى', 'Highest')],
          ['color, background, box-shadow', '✘', '✔', '✔', t('متوسطة', 'Medium')],
          ['transform, opacity', '✘', '✘', '✔', t('الأرخص', 'Lowest')],
        ),
        code('javascript', `
          const boxes = document.querySelectorAll('.box');

          // ❌ Layout thrashing: read → write → read → write
          boxes.forEach(b => {
            const w = b.offsetWidth;          // forces layout
            b.style.width = (w + 10) + 'px';  // invalidates layout
          });

          // ✅ Batch reads, then writes
          const widths = [...boxes].map(b => b.offsetWidth);
          boxes.forEach((b, i) => { b.style.width = (widths[i] + 10) + 'px'; });
        `, {
          notes: [
            [5, 'قراية `offsetWidth` بتجبر المتصفح يعمل layout حالاً عشان يديك رقم صح.', 'Reading `offsetWidth` forces a synchronous layout to return an accurate value.'],
            [6, 'الكتابة بتبوظ الـ layout، فالقراية الجاية هتعمل layout تاني — مع 100 عنصر = 100 layout.', 'The write invalidates layout, so the next read forces another — 100 elements = 100 layouts.'],
            ['10-11', 'كل القرايات الأول ثم كل الكتابات = layout واحد بس.', 'All reads first, then all writes = a single layout.'],
          ],
        }),
        best(
          "في الـ animations استخدم `transform` و `opacity` بدل `top/left/width`. ودي هتشوفها تاني في [[css-transitions-animations]] و [[browser]].",
          'For animations use `transform` and `opacity` instead of `top/left/width`. You will revisit this in [[css-transitions-animations]] and [[browser]].',
        ),
      ]),
      sec('blocking', t('إيه اللي بيعطل الـ rendering؟', 'What blocks rendering?'), [
        ul(
          ['**CSS** في الـ `<head>`: **render-blocking** — مفيش paint لحد ما يخلص.', '**CSS** in `<head>`: **render-blocking** — no paint until it is done.'],
          ['**`<script>` عادي** (من غير async/defer): **parser-blocking** — الـ HTML parser بيقف، يحمل السكربت، ويشغله. ولو فيه CSS لسه بيتحمل، السكربت بيستناه كمان (لأن الـ JS ممكن يسأل عن styles).', '**Plain `<script>`** (no async/defer): **parser-blocking** — the HTML parser pauses, downloads and executes it. If CSS is still loading, the script waits for it too (JS may query styles).'],
          ['**`defer` / `async` / `type=\"module\"`**: مش بيوقفوا الـ parser — التفاصيل في [[html-scripts-and-data]].', '**`defer` / `async` / `type="module"`**: do not block the parser — details in [[html-scripts-and-data]].'],
          ['**الصور**: مش بتعطل الـ rendering، بس ممكن تعمل layout shift لو مفيش `width/height`.', '**Images** do not block rendering, but can cause layout shift without `width/height`.'],
        ),
        p(
          "عشان كده الأحداث `DOMContentLoaded` (الـ DOM خلص والـ defer scripts اشتغلت) و `load` (كل حاجة اتحملت بما فيها الصور) مختلفين.",
          'Hence the separate events `DOMContentLoaded` (DOM complete and deferred scripts run) and `load` (everything, images included, has loaded).',
        ),
        code('javascript', `
          document.addEventListener('DOMContentLoaded', () => console.log('DOM ready'));
          window.addEventListener('load', () => console.log('all assets loaded'));
        `, { output: 'DOM ready\nall assets loaded' }),
        mistake(
          "تحط `<script src=\"app.js\">` في الـ `<head>` من غير `defer`. الصفحة هتفضل بيضا لحد ما الملف يتحمل ويشتغل، و `document.querySelector` جوه هترجع `null` لأن الـ body لسه متعملهوش parse.",
          'Placing `<script src="app.js">` in `<head>` without `defer`. The page stays blank until it downloads and runs, and `document.querySelector` inside returns `null` because the body has not been parsed yet.',
        ),
        tip(
          "افتح DevTools → Performance وسجل تحميل الصفحة. هتشوف بالألوان: Parse HTML (أزرق)، Recalculate Style و Layout (بنفسجي)، Paint (أخضر).",
          'Open DevTools → Performance and record a page load. You will see colour-coded Parse HTML (blue), Recalculate Style and Layout (purple), and Paint (green).',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('عنصر عليه `display: none` هل بيظهر في الـ render tree؟', 'Is an element with `display: none` in the render tree?'),
        options: [t('أيوه', 'Yes'), t('لأ', 'No'), t('بس لو فيه نص', 'Only if it has text'), t('بس في Chrome', 'Only in Chrome')],
        answer: 1,
        explanation: t('الـ render tree فيه العناصر الظاهرة بس؛ `visibility: hidden` بيبقى موجود لكن `display: none` لأ.', 'The render tree holds visible boxes only; `visibility: hidden` stays, `display: none` does not.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه الـ CSS بيعتبر render-blocking؟', 'Why is CSS render-blocking?'),
        options: [t('لأنه بيتحمل بعد الـ JS', 'It loads after JS'), t('لأن الـ CSSOM لازم يكمل عشان القواعد اللي بعدين ممكن تلغي اللي قبلها', 'The CSSOM must be complete since later rules can override earlier ones'), t('لأنه بيتنفذ على الـ GPU', 'It runs on the GPU'), t('مش render-blocking', 'It is not')],
        answer: 1,
        explanation: t('لو المتصفح رسم بـ CSS ناقص هيحصل FOUC والصفحة تترسم مرتين.', 'Painting with partial CSS would cause a flash of unstyled content and double rendering.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أرخص property في الـ animation؟', 'Cheapest property to animate?'),
        options: [t('left', 'left'), t('width', 'width'), t('transform', 'transform'), t('margin', 'margin')],
        answer: 2,
        explanation: t('الـ transform بيتعمل في مرحلة الـ composite بس على الـ GPU.', 'transform is handled at the composite stage on the GPU.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ترتيب المراحل الصح؟', 'Correct order of stages?'),
        options: [t('Paint → Layout → Composite', 'Paint → Layout → Composite'), t('Layout → Paint → Composite', 'Layout → Paint → Composite'), t('Composite → Layout → Paint', 'Composite → Layout → Paint'), t('Layout → Composite → Paint', 'Layout → Composite → Paint')],
        answer: 1,
        explanation: t('لازم تعرف المكان (layout) قبل ما ترسم (paint)، وبعدين تركب الطبقات (composite).', 'You must know positions (layout) before drawing (paint), then combine layers (composite).'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صلح الـ layout thrashing', 'Fix the layout thrashing'),
        difficulty: 'advanced',
        requirements: [
          t('عندك كود بيخلي كل `.card` ارتفاعها زي عرضها في loop فيها قراية وكتابة. اكتبه من غير thrashing.', 'Given a loop that sets each `.card` height equal to its width with interleaved reads and writes, rewrite it without thrashing.'),
          t('استخدم `requestAnimationFrame` للكتابة.', 'Use `requestAnimationFrame` for the writes.'),
        ],
        hints: [t('اقرا كل العروض في array الأول.', 'Read all widths into an array first.')],
        expected: t('layout واحد بس مهما كان عدد الكروت.', 'A single layout regardless of card count.'),
        solution: {
          lang: 'javascript',
          code: `const cards = [...document.querySelectorAll('.card')];
const widths = cards.map(c => c.getBoundingClientRect().width); // reads (1 layout)
requestAnimationFrame(() => {
  cards.forEach((c, i) => { c.style.height = widths[i] + 'px'; }); // writes only
});
// Modern CSS alternative with zero JS: .card { aspect-ratio: 1; }`,
        },
        explanation: t(
          'فصلنا القرايات عن الكتابات فالمتصفح بيعمل layout مرة واحدة. وفي الحالة دي بالذات `aspect-ratio` في CSS بيحل المشكلة من غير JS خالص.',
          'Separating reads from writes means one layout pass. For this specific case, CSS `aspect-ratio` solves it with no JS at all.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ Critical Rendering Path.', 'Explain the Critical Rendering Path.'),
        a: t(
          'HTML → DOM، CSS → CSSOM، الاتنين يتدمجوا في render tree (العناصر الظاهرة بس) → layout يحسب الأبعاد → paint يرسم الطبقات → composite يركبها على الـ GPU. الـ CSS بيعمل render-blocking، والـ scripts العادية parser-blocking. التحسين: CSS قليل و critical inline، و`defer` للـ JS، وتقليل حجم الـ DOM.',
          'HTML → DOM, CSS → CSSOM, merged into a render tree of visible nodes → layout computes geometry → paint rasterises layers → composite combines them on the GPU. CSS is render-blocking; classic scripts are parser-blocking. Optimise with lean/critical inline CSS, `defer` for JS and a smaller DOM.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه الفرق بين reflow و repaint؟', 'Reflow vs repaint?'), t('إزاي تقيس ده (LCP, FCP)؟', 'How do you measure it (LCP, FCP)?')],
      },
      {
        q: t('animation بتقطع (janky). إزاي تحقق وتصلح؟', 'An animation is janky. How do you investigate and fix it?'),
        a: t(
          'سجل في Performance panel وشوف لو فيه Layout/Paint في كل frame. غالباً بتحرك `top/left/width`. حولها لـ `transform`/`opacity`، واستخدم `will-change` بحذر، واتأكد مفيش layout thrashing في JS، وخلي الشغل في `requestAnimationFrame`.',
          'Record in the Performance panel and look for layout/paint in every frame. Usually `top/left/width` is being animated. Switch to `transform`/`opacity`, use `will-change` sparingly, eliminate JS layout thrashing and schedule work in `requestAnimationFrame`.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['web-url-to-page', 'html-scripts-and-data', 'css-transitions-animations', 'browser'],
    realWorld: [
      t('Lighthouse بيقيس FCP و LCP اللي بيتأثروا مباشرة بالـ render-blocking resources.', 'Lighthouse measures FCP and LCP, which are directly affected by render-blocking resources.'),
      t('مكتبات الـ animation زي Framer Motion و GSAP بتحرك transform عشان تفضل 60fps.', 'Animation libraries such as Framer Motion and GSAP animate transforms to stay at 60fps.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 7
  {
    id: 'web-url-to-page',
    title: t('إيه اللي بيحصل لما تكتب URL وتدوس Enter؟', 'What Happens When You Type a URL and Press Enter?'),
    summary: t(
      'الرحلة الكاملة خطوة بخطوة: من الـ URL parsing و DNS و TCP و TLS و HTTP لحد الـ rendering — أشهر سؤال interview في الويب.',
      'The complete step-by-step journey: URL parsing, DNS, TCP, TLS, HTTP and rendering — the most famous web interview question.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['web-dns-ip-domains', 'web-http-headers-cookies', 'web-browser-rendering'],
    objectives: [
      t('تحكي الرحلة كاملة بالترتيب الصح', 'Narrate the whole journey in the correct order'),
      t('تربط كل مرحلة بالدرس اللي اتشرحت فيه', 'Connect each stage to the lesson that explained it'),
      t('تعرف فين الـ caching بيختصر الطريق', 'Know where caching short-circuits the path'),
      t('تجاوب على السؤال في interview بعمق مناسب للمستوى', 'Answer the interview question at the right depth for your level'),
    ],
    sections: [
      sec('overview', t('الرحلة كلها في diagram واحد', 'The whole journey in one diagram'), [
        p(
          "ده السؤال اللي بيجمع كل اللي اتعلمناه في الموديول. خلينا نمشي ورا `https://www.example.com/products` من لحظة ما تدوس Enter لحد ما الصفحة تتفاعل.",
          'This question ties together everything in the module. Let us follow `https://www.example.com/products` from the moment you press Enter until the page becomes interactive.',
        ),
        diagram(t(`
          sequenceDiagram
            autonumber
            actor U as المستخدم
            participant B as المتصفح
            participant D as DNS Resolver
            participant S as السيرفر/CDN
            U->>B: يكتب URL ويدوس Enter
            B->>B: يحلل الـ URL ويشيك HSTS والكاش
            B->>D: الـ IP بتاع www.example.com ؟
            D-->>B: 93.184.216.34
            B->>S: TCP handshake SYN / SYN-ACK / ACK
            B->>S: TLS handshake + التحقق من الـ certificate
            B->>S: GET /products + headers + cookies
            S-->>B: 200 OK + HTML بيتبعت stream
            B->>B: Parse HTML وبناء DOM ويكتشف CSS و JS
            B->>S: GET style.css و app.js و الصور
            S-->>B: الملفات
            B->>B: CSSOM ثم Render Tree ثم Layout ثم Paint ثم Composite
            B-->>U: الصفحة ظاهرة وبعدين تفاعلية
        `, `
          sequenceDiagram
            autonumber
            actor U as User
            participant B as Browser
            participant D as DNS Resolver
            participant S as Server/CDN
            U->>B: types URL, presses Enter
            B->>B: parse URL, check HSTS and caches
            B->>D: IP for www.example.com ?
            D-->>B: 93.184.216.34
            B->>S: TCP handshake SYN / SYN-ACK / ACK
            B->>S: TLS handshake + certificate check
            B->>S: GET /products + headers + cookies
            S-->>B: 200 OK + streamed HTML
            B->>B: parse HTML, build DOM, discover CSS and JS
            B->>S: GET style.css, app.js, images
            S-->>B: assets
            B->>B: CSSOM, Render Tree, Layout, Paint, Composite
            B-->>U: page visible, then interactive
        `), t('من الـ Enter لحد الـ pixels', 'From Enter to pixels')),
      ]),
      sec('steps-1-3', t('الخطوات 1–3: قبل ما أي حاجة تخرج من جهازك', 'Steps 1–3: before anything leaves your machine'), [
        ol(
          ['**Input parsing**: المتصفح يقرر: ده URL ولا كلمة بحث؟ `example.com` من غير scheme بيتحول لـ `https://example.com` في المتصفحات الحديثة. الحروف غير الـ ASCII بتتعمل encoding (Punycode للدومين و percent-encoding للـ path).', '**Input parsing**: the browser decides whether it is a URL or a search query. `example.com` without a scheme becomes `https://example.com` in modern browsers. Non-ASCII characters are encoded (Punycode for the host, percent-encoding for the path).'],
          ['**HSTS check**: لو الدومين في قايمة HSTS (من زيارة قبل كده أو preload list)، المتصفح يحول `http` لـ `https` داخلياً من غير ما يبعت request.', '**HSTS check**: if the domain is on the HSTS list (from a past visit or the preload list), the browser upgrades `http` to `https` internally without sending a request.'],
          ['**Caches**: ممكن الصفحة نفسها تبقى في الـ HTTP cache أو يتحكم فيها **Service Worker** — ساعتها ممكن الرحلة كلها تتختصر.', '**Caches**: the page may be in the HTTP cache or controlled by a **Service Worker** — in which case most of the journey is skipped.'],
        ),
      ]),
      sec('steps-4-6', t('الخطوات 4–6: DNS و TCP و TLS', 'Steps 4–6: DNS, TCP and TLS'), [
        ol(
          ['**DNS lookup**: browser cache → OS → resolver → root → TLD → authoritative. التفاصيل في [[web-dns-ip-domains]].', '**DNS lookup**: browser cache → OS → resolver → root → TLD → authoritative. Details in [[web-dns-ip-domains]].'],
          ['**TCP 3-way handshake**: `SYN` ← `SYN-ACK` ← `ACK` على port 443. ده round trip كامل (RTT) قبل أي بيانات. في HTTP/3 بنستخدم **QUIC** على UDP وبيدمج النقل والتشفير في handshake واحد.', '**TCP three-way handshake**: `SYN` → `SYN-ACK` → `ACK` on port 443 — one full round trip before any data. HTTP/3 uses **QUIC** over UDP, merging transport and crypto into a single handshake.'],
          ['**TLS handshake**: الاتفاق على التشفير، والسيرفر يبعت الـ certificate، والمتصفح يتأكد منها (الدومين صح، مش منتهية، موقعة من CA موثوقة). وفيه **ALPN** بيتفقوا عليه على HTTP/2 ولا HTTP/1.1. التفاصيل في [[web-http-headers-cookies]].', '**TLS handshake**: cipher negotiation, the server sends its certificate, the browser validates it (matching domain, not expired, signed by a trusted CA). **ALPN** also negotiates HTTP/2 vs HTTP/1.1. Details in [[web-http-headers-cookies]].'],
        ),
        diagram(`
          sequenceDiagram
            participant C as Client
            participant S as Server
            C->>S: SYN
            S-->>C: SYN-ACK
            C->>S: ACK
            Note over C,S: TCP ready - 1 RTT
            C->>S: ClientHello
            S-->>C: ServerHello + Certificate + Finished
            C->>S: Finished + GET /products
            Note over C,S: TLS 1.3 - 1 RTT
        `),
        tip(
          "عشان كده الـ latency بتفرق جداً: لو الـ RTT للسيرفر 150ms، إنت دفعت 300ms+ قبل أول byte من الـ HTML. الـ CDNs بتقرب الـ edge منك عشان تقلل ده.",
          'This is why latency matters: with a 150 ms RTT you pay 300 ms+ before the first HTML byte. CDNs move the edge closer to cut this.',
        ),
      ]),
      sec('steps-7-8', t('الخطوات 7–8: الـ HTTP request والسيرفر', 'Steps 7–8: the HTTP request and the server'), [
        code('http', `
          GET /products HTTP/2
          Host: www.example.com
          Accept: text/html,application/xhtml+xml
          Accept-Language: ar-EG,ar;q=0.9,en;q=0.8
          Accept-Encoding: gzip, br
          Cookie: sid=abc123
          User-Agent: Mozilla/5.0 ...
        `, {
          notes: [
            [4, 'السيرفر ممكن يرجع النسخة العربي بناء على ده.', 'The server may return the Arabic version based on this.'],
            [5, 'المتصفح بيقول يقدر يفك ضغط إيه.', 'The browser advertises supported compression.'],
            [6, 'الـ cookies بتتبعت تلقائياً للدومين.', 'Cookies are attached automatically for the domain.'],
          ],
        }),
        p(
          "على السيرفر: الـ load balancer أو CDN يستقبل الطلب ← لو مش في الكاش يوصل لـ Nginx ← اللي يحوله للـ app (Node/Laravel) ← الـ app يعمل routing، يتأكد من الـ session، يكلم الـ database، يبني HTML (أو JSON) ← يرجع response فيه status و headers زي `Content-Type` و `Cache-Control` و `Set-Cookie`.",
          'On the server: a load balancer or CDN receives the request → on a cache miss it reaches Nginx → which proxies to the app (Node/Laravel) → the app routes, checks the session, queries the database and renders HTML (or JSON) → it returns a response with a status and headers such as `Content-Type`, `Cache-Control` and `Set-Cookie`.',
        ),
        info(
          "لو الـ response كان 301/302، المتصفح يكرر الرحلة للـ `Location` الجديد — وده ممكن يكلف DNS + TCP + TLS تاني لو دومين مختلف. عشان كده redirect chains وحشة للأداء.",
          'If the response is a 301/302, the browser repeats the journey to the new `Location` — possibly another DNS + TCP + TLS for a different domain. That is why redirect chains hurt performance.',
        ),
      ]),
      sec('steps-9-12', t('الخطوات 9–12: من HTML لـ pixels وتفاعل', 'Steps 9–12: from HTML to pixels and interactivity'), [
        ol(
          ['**Parsing**: الـ HTML بيتعمله parse وهو بيوصل (streaming) → DOM. الـ **preload scanner** بيبص قدام ويبدأ يحمل الـ CSS والـ JS والصور بدري.', '**Parsing**: HTML is parsed as it streams in → DOM. The **preload scanner** looks ahead and starts fetching CSS, JS and images early.'],
          ['**Subresources**: كل CSS/JS/font/image = request جديد (غالباً على نفس الـ HTTP/2 connection). الـ CSS بيبني CSSOM، والـ scripts بتتنفذ حسب async/defer.', '**Subresources**: each CSS/JS/font/image is another request (usually over the same HTTP/2 connection). CSS builds the CSSOM; scripts run per async/defer rules.'],
          ['**Rendering**: Render tree → Layout → Paint → Composite. أول ما يترسم أي حاجة = **FCP**؛ أكبر عنصر = **LCP**. التفاصيل في [[web-browser-rendering]].', '**Rendering**: render tree → layout → paint → composite. First content painted = **FCP**; largest element = **LCP**. Details in [[web-browser-rendering]].'],
          ['**Interactivity**: الـ JS يخلص، الـ event listeners تتربط، `DOMContentLoaded` ثم `load`. الـ framework (React/Angular) ممكن يعمل **hydration** هنا.', '**Interactivity**: JS finishes, event listeners attach, `DOMContentLoaded` then `load` fire. Frameworks (React/Angular) may **hydrate** here.'],
        ),
        table(
          [t('المرحلة', 'Stage'), t('بتتقاس بـ', 'Measured by'), t('إزاي تسرعها', 'How to speed it up')],
          ['DNS', 'DevTools Timing: DNS Lookup', t('`dns-prefetch`، DNS سريع', '`dns-prefetch`, fast DNS')],
          ['TCP + TLS', 'Initial connection / SSL', t('`preconnect`، CDN، HTTP/3', '`preconnect`, CDN, HTTP/3')],
          [t('السيرفر', 'Server'), 'TTFB', t('caching، queries أسرع', 'Caching, faster queries')],
          ['Download', 'Content Download', t('ضغط Brotli، ملفات أصغر', 'Brotli, smaller files')],
          ['Rendering', 'FCP, LCP', t('CSS أقل، `defer`، صور متظبطة', 'Less CSS, `defer`, optimised images')],
          ['Interactivity', 'INP, TBT', t('JS أقل، code splitting', 'Less JS, code splitting')],
        ),
      ]),
      sec('answering', t('إزاي تجاوب في الـ interview', 'How to answer in an interview'), [
        p(
          "ابدأ بالهيكل في 30 ثانية (URL → DNS → TCP → TLS → HTTP → Server → Response → Parse → Render)، وبعدين اسأل المحاور: \"تحب أتعمق في أنهي جزء؟\". ده بيوريه إنك فاهم الصورة الكبيرة ومش بتحفظ.",
          'Give the skeleton in 30 seconds (URL → DNS → TCP → TLS → HTTP → server → response → parse → render), then ask: "Which part would you like me to go deeper on?" This shows you see the big picture rather than reciting.',
        ),
        mistake(
          "إنك تنسى الـ caching (المتصفح، الـ DNS، الـ CDN، الـ Service Worker). أغلب الزيارات الحقيقية مش بتعدي على كل الخطوات دي.",
          'Forgetting caching (browser, DNS, CDN, Service Worker). Most real visits skip many of these steps.',
        ),
        mistake(
          "تقول إن المتصفح بيستنى الـ HTML كله يوصل وبعدين يبدأ. الـ parsing بيحصل incrementally على الـ stream.",
          'Saying the browser waits for the full HTML before starting. Parsing happens incrementally on the stream.',
        ),
        best(
          "خصص العمق حسب الوظيفة: frontend يركز على الـ rendering والأداء، backend يركز على السيرفر والـ load balancing والـ caching، و DevOps يركز على DNS و TLS والشبكة.",
          'Tailor depth to the role: frontend emphasises rendering and performance; backend emphasises servers, load balancing and caching; DevOps emphasises DNS, TLS and networking.',
        ),
        code('html', `
          <head>
            <link rel="preconnect" href="https://cdn.example.com" crossorigin>
            <link rel="dns-prefetch" href="https://analytics.example.com">
            <link rel="preload" href="/fonts/cairo.woff2" as="font" type="font/woff2" crossorigin>
          </head>
        `, {
          title: t('Resource hints بتختصر الرحلة', 'Resource hints shorten the journey'),
          notes: [
            [2, 'يعمل DNS + TCP + TLS بدري لدومين هنحتاجه أكيد.', 'Performs DNS + TCP + TLS early for a domain we will surely need.'],
            [3, 'DNS بس — أرخص، للدومينات الأقل أهمية.', 'DNS only — cheaper, for less critical domains.'],
            [4, 'يحمل الـ font بدري بدل ما يستنى الـ CSS يتعمله parse.', 'Fetches the font early instead of waiting for CSS parsing.'],
          ],
        }),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي بيحصل الأول؟', 'What happens first?'),
        options: [t('TLS handshake', 'TLS handshake'), t('DNS lookup', 'DNS lookup'), t('TCP handshake', 'TCP handshake'), t('HTTP GET', 'HTTP GET')],
        answer: 1,
        explanation: t('محتاج الـ IP الأول عشان تفتح connection.', 'You need the IP before opening a connection.'),
        difficulty: 'beginner',
      },
      {
        q: t('المتصفح حول http لـ https من غير أي request. ده بسبب؟', 'The browser switched http to https without any request. Why?'),
        options: [t('301 redirect', 'A 301 redirect'), t('HSTS', 'HSTS'), t('DNS', 'DNS'), t('CORS', 'CORS')],
        answer: 1,
        explanation: t('HSTS بيخلي المتصفح يعمل upgrade داخلياً.', 'HSTS makes the browser upgrade internally.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`<link rel=\"preconnect\">` بيوفر إيه؟', 'What does `<link rel="preconnect">` save?'),
        options: [t('وقت الـ parsing', 'Parsing time'), t('DNS + TCP + TLS لدومين تاني', 'DNS + TCP + TLS for another origin'), t('حجم الصور', 'Image size'), t('الـ layout', 'Layout')],
        answer: 1,
        explanation: t('بيجهز الـ connection مقدماً.', 'It warms up the connection ahead of time.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ preload scanner بيعمل إيه؟', 'What does the preload scanner do?'),
        options: [t('يحمل الصفحات اللي جاية', 'Loads future pages'), t('يكتشف الـ resources في الـ HTML بدري ويبدأ تحميلها والـ parser لسه واقف', 'Finds resources early in the HTML and fetches them while the parser is blocked'), t('يعمل minify', 'Minifies files'), t('يعمل DNS', 'Does DNS')],
        answer: 1,
        explanation: t('حتى لو الـ parser واقف عند script، الـ scanner بيكمل يدور على resources.', 'Even when the parser is blocked on a script, the scanner keeps discovering resources.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('اكتب إجابتك الكاملة', 'Write your full answer'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب إجابة من 12 خطوة على السؤال بكلامك.', 'Write a 12-step answer in your own words.'),
          t('لكل خطوة اذكر مكان ممكن يحصل فيه caching أو تحسين.', 'For each step, mention where caching or an optimisation applies.'),
          t('افتح DevTools → Network → اختار الـ document → Timing وطابق الأرقام بخطواتك.', 'Open DevTools → Network → select the document → Timing and map the numbers to your steps.'),
        ],
        expected: t('قايمة مرقمة كاملة ومطابقة لتاب Timing.', 'A complete numbered list that maps onto the Timing tab.'),
        solution: {
          lang: 'text',
          code: `1. Parse input → URL (HSTS upgrade)            | cache: HSTS list
2. Check Service Worker / HTTP cache            | cache: may end here
3. DNS lookup                                   | cache: browser/OS/resolver, dns-prefetch
4. TCP handshake (Timing: Initial connection)   | reuse keep-alive, preconnect
5. TLS handshake (Timing: SSL)                  | session resumption, TLS 1.3
6. Send HTTP request (+cookies)                 |
7. Server: LB/CDN → Nginx → app → DB            | CDN cache, app cache (Redis)
8. Response: status + headers (Timing: Waiting/TTFB)
9. Stream + parse HTML → DOM, preload scanner   | (Content Download)
10. Fetch CSS/JS/images; build CSSOM; run JS    | Cache-Control on hashed assets
11. Render tree → layout → paint → composite    | critical CSS, defer
12. Interactive: DOMContentLoaded, load, hydration | less JS, code splitting`,
        },
        explanation: t('اللي يفرق إجابة junior عن senior هو ذكر الـ caching والقياس (TTFB/LCP) وإزاي تحسن كل مرحلة.', 'What separates a junior from a senior answer is mentioning caching, measurement (TTFB/LCP) and how to optimise each stage.'),
      },
    ],
    interview: [
      {
        q: t('إيه اللي بيحصل لما تكتب google.com في المتصفح وتدوس Enter؟', 'What happens when you type google.com into the browser and press Enter?'),
        a: t(
          'المتصفح يحلل الإدخال ويضيف https (و HSTS)، يشيك الكاش و Service Worker، يعمل DNS (cache → resolver → root → TLD → authoritative)، يفتح TCP (أو QUIC)، يعمل TLS ويتحقق من الـ certificate ويتفق على HTTP/2 بـ ALPN، يبعت GET بالـ headers والـ cookies، السيرفر (عبر CDN/LB) يرجع HTML، المتصفح يعمل parse تدريجي ويبني DOM ويحمل الـ subresources ويبني CSSOM، ثم render tree → layout → paint → composite، وأخيراً الـ JS يشتغل والصفحة تبقى تفاعلية.',
          'The browser parses input and applies https (and HSTS), checks caches and Service Workers, resolves DNS (cache → resolver → root → TLD → authoritative), opens TCP (or QUIC), performs TLS with certificate validation and ALPN for HTTP/2, sends a GET with headers and cookies; the server (via CDN/LB) returns HTML; the browser parses incrementally into the DOM, fetches subresources, builds the CSSOM, then render tree → layout → paint → composite; finally JS runs and the page becomes interactive.',
        ),
        level: 'junior',
        kind: 'system-design',
        followUps: [
          t('إيه اللي بيتغير في HTTP/3؟', 'What changes with HTTP/3?'),
          t('إزاي الـ CDN بيأثر على الرحلة؟', 'How does a CDN change the journey?'),
          t('إيه اللي ممكن يخلي الصفحة بيضا لثواني؟', 'What could keep the page blank for seconds?'),
        ],
        mistakes: [
          t('إنك تنسى الـ TLS أو تحطه قبل الـ TCP.', 'Forgetting TLS or placing it before TCP.'),
          t('إنك تقف عند \"السيرفر بيرجع الصفحة\" من غير الـ rendering.', 'Stopping at "the server returns the page" without rendering.'),
        ],
      },
      {
        q: t('الـ TTFB عالي جداً بس باقي المراحل كويسة. تدور فين؟', 'TTFB is very high but other phases are fine. Where do you look?'),
        a: t(
          'الـ TTFB = الوقت من بعت الـ request لأول byte، يعني غالباً المشكلة في السيرفر: queries بطيئة، مفيش caching، cold start في serverless، أو السيرفر بعيد جغرافياً. هشيك الـ APM والـ logs وأقيس على الـ origin مباشرة مقابل الـ CDN.',
          'TTFB is the time from sending the request to the first byte, so the server is usually to blame: slow queries, no caching, serverless cold starts, or a geographically distant origin. Check APM and logs and compare timings against the origin directly versus through the CDN.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['web-dns-ip-domains', 'web-http-headers-cookies', 'web-browser-rendering', 'sd-basics', 'http'],
    realWorld: [
      t('أدوات زي WebPageTest بتوريك الرحلة دي كـ waterfall لكل request.', 'Tools like WebPageTest visualise this journey as a waterfall per request.'),
      t('شركات زي Google و Amazon بتقيس كل 100ms في الرحلة دي لأنها بتأثر على المبيعات.', 'Companies like Google and Amazon measure every 100 ms of this journey because it affects revenue.'),
    ],
  },
];
