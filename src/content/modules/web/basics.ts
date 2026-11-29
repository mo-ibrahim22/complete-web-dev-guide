import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const basicsLessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1
  {
    id: 'web-internet-and-www',
    title: t('الإنترنت والويب والـ Client/Server', 'The Internet, the Web and Client/Server'),
    summary: t(
      'الفرق بين الإنترنت والـ World Wide Web، وإزاي المتصفح والسيرفر بيتكلموا مع بعض، والفرق بين الـ frontend والـ backend.',
      'The difference between the Internet and the World Wide Web, how browsers and servers talk to each other, and how frontend differs from backend.',
    ),
    difficulty: 'beginner',
    minutes: 14,
    objectives: [
      t('تفرق بين الإنترنت (الشبكة) والويب (خدمة فوق الشبكة)', 'Distinguish the Internet (the network) from the Web (a service running on top of it)'),
      t('تشرح نموذج الـ client-server ومين بيبدأ الكلام', 'Explain the client-server model and who initiates communication'),
      t('تفرق بين المتصفح والـ web server والـ application server', 'Tell apart a browser, a web server and an application server'),
      t('تعرف مسؤوليات الـ frontend والـ backend وبيتقابلوا فين', 'Know the responsibilities of frontend and backend and where they meet'),
    ],
    sections: [
      sec('internet-vs-web', t('الإنترنت مش هو الويب', 'The Internet is not the Web'), [
        p(
          "بص، أول غلطة بيقع فيها أي حد جديد إنه يقول \"الإنترنت\" و\"الويب\" كأنهم نفس الحاجة. الـ **Internet** هو الشبكة نفسها: ملايين الأجهزة والراوترات والكابلات (حتى الكابلات اللي تحت البحر اللي بتعدي من مصر) متوصلة ببعض وبتتكلم بلغة واحدة اسمها **TCP/IP**. الـ **World Wide Web** بقى هو *خدمة* واحدة من الخدمات اللي شغالة فوق الشبكة دي: صفحات مكتوبة بـ HTML، بتتنقل بـ HTTP، وبينها links.",
          'The most common beginner confusion is treating "the Internet" and "the Web" as the same thing. The **Internet** is the network itself: millions of devices, routers and cables (including submarine cables) connected together and speaking a common protocol suite called **TCP/IP**. The **World Wide Web** is *one* service that runs on top of that network: documents written in HTML, transferred over HTTP, and connected by links.',
        ),
        p(
          "يعني الإيميل (SMTP)، والـ SSH، والألعاب الأونلاين، ومكالمات الفيديو كلها بتستخدم الإنترنت بس مش \"ويب\". الويب اخترعه Tim Berners-Lee سنة 1989 في CERN، وكان عبارة عن تلات أفكار بس: **URL** عشان تعنون أي resource، و**HTTP** عشان تطلبه، و**HTML** عشان توصفه.",
          'Email (SMTP), SSH, online games and video calls all use the Internet but are not "the Web". Tim Berners-Lee invented the Web in 1989 at CERN, and it boiled down to three ideas: **URLs** to address any resource, **HTTP** to request it, and **HTML** to describe it.',
        ),
        table(
          [t('المفهوم', 'Concept'), t('هو إيه', 'What it is'), t('أمثلة', 'Examples')],
          [t('الإنترنت', 'Internet'), t('شبكة عالمية من الشبكات بتنقل packets', 'A global network of networks that moves packets'), 'TCP/IP, routers, ISPs, fiber'],
          [t('الويب', 'World Wide Web'), t('نظام documents مترابطة بـ links فوق الإنترنت', 'A system of linked documents on top of the Internet'), 'HTML, HTTP, URLs, browsers'],
          [t('خدمات تانية', 'Other services'), t('بروتوكولات تانية بتستخدم نفس الشبكة', 'Other protocols using the same network'), 'SMTP, SSH, FTP, WebRTC, DNS'],
        ),
        diagram(t(`
          flowchart TB
            subgraph NET["الإنترنت: الشبكة TCP/IP"]
              WEB["الويب: HTTP + HTML + URL"]
              MAIL["الإيميل: SMTP/IMAP"]
              SSH["SSH"]
              GAMES["ألعاب ومكالمات: UDP/WebRTC"]
            end
        `, `
          flowchart TB
            subgraph NET["The Internet: TCP/IP network"]
              WEB["The Web: HTTP + HTML + URL"]
              MAIL["Email: SMTP/IMAP"]
              SSH["SSH"]
              GAMES["Games and calls: UDP/WebRTC"]
            end
        `), t('الويب خدمة واحدة من خدمات كتير فوق الإنترنت', 'The Web is one of many services running on the Internet')),
      ]),
      sec('client-server', t('نموذج الـ Client-Server', 'The client-server model'), [
        p(
          "الويب كله مبني على فكرة بسيطة جداً: فيه **client** بيطلب، و**server** بيرد. زي المطعم بالظبط: إنت (الـ client) بتطلب من الكاشير، والمطبخ (الـ server) بيجهز الأكل ويرجعهولك. المطبخ عمره ما بيجيلك الترابيزة من نفسه ويقولك \"خد كشري\" — لازم إنت اللي تطلب الأول. ده بالظبط HTTP: الـ client هو اللي دايماً بيبدأ (request) والـ server بيرد (response).",
          'The whole Web rests on one simple idea: a **client** asks and a **server** answers. Think of a restaurant: you (the client) order at the counter and the kitchen (the server) prepares the food and hands it back. The kitchen never walks to your table unprompted with a plate — you order first. That is exactly HTTP: the client always initiates (request) and the server replies (response).',
        ),
        diagram(t(`
          sequenceDiagram
            participant C as العميل - Browser
            participant S as السيرفر - Web Server
            C->>S: HTTP Request: GET /menu
            S-->>C: HTTP Response: 200 OK + HTML
            C->>S: GET /style.css
            S-->>C: 200 OK + CSS
        `, `
          sequenceDiagram
            participant C as Client - Browser
            participant S as Server - Web Server
            C->>S: HTTP Request: GET /menu
            S-->>C: HTTP Response: 200 OK + HTML
            C->>S: GET /style.css
            S-->>C: 200 OK + CSS
        `)),
        p(
          "خلي بالك إن \"client\" و\"server\" دول **أدوار** مش أنواع أجهزة. اللابتوب بتاعك ممكن يبقى server لو شغلت عليه `npx serve`، والسيرفر بتاع الـ backend بيبقى client لما يكلم API تانية زي Paymob أو Stripe.",
          'Note that "client" and "server" are **roles**, not kinds of hardware. Your laptop becomes a server when you run `npx serve` on it, and a backend server becomes a client when it calls another API such as a payment gateway.',
        ),
        h('الـ Request-Response بيبقى شكله إيه؟', 'What does a request/response look like?'),
        code('http', `
          GET /index.html HTTP/1.1
          Host: example.com
          Accept: text/html

          HTTP/1.1 200 OK
          Content-Type: text/html; charset=utf-8
          Content-Length: 1256

          <!DOCTYPE html><html>...</html>
        `, {
          notes: [
            [1, 'الـ request line: method + path + version.', 'Request line: method + path + protocol version.'],
            [2, 'الـ `Host` header إجباري في HTTP/1.1 عشان سيرفر واحد ممكن يستضيف مواقع كتير.', '`Host` is mandatory in HTTP/1.1 because one server can host many sites.'],
            [5, 'الـ status line في الـ response: version + status code + reason.', 'Response status line: version + status code + reason phrase.'],
            [9, 'الـ body: محتوى الصفحة نفسه بعد سطر فاضي.', 'The body — the actual page content — comes after a blank line.'],
          ],
        }),
      ]),
      sec('browser-vs-server', t('المتصفح vs الـ Web Server', 'Browser vs web server'), [
        p(
          "الـ **Browser** (Chrome, Firefox, Safari) هو برنامج client وظيفته: يبعت HTTP requests، يستقبل HTML/CSS/JS، ويحولهم لصفحة تتشاف وتتفاعل معاها. جواه محركات: rendering engine (Blink, Gecko, WebKit) و JavaScript engine (V8, SpiderMonkey, JavaScriptCore).",
          'A **browser** (Chrome, Firefox, Safari) is client software whose job is to send HTTP requests, receive HTML/CSS/JS and turn them into a visible, interactive page. Inside it are a rendering engine (Blink, Gecko, WebKit) and a JavaScript engine (V8, SpiderMonkey, JavaScriptCore).',
        ),
        p(
          "الـ **Web server** (Nginx, Apache, Caddy) هو برنامج بيسمع على port (عادة 80 لـ HTTP و443 لـ HTTPS)، يستقبل الـ requests، ويرجع ملفات static أو يحول الطلب لـ **application server** (Node.js, PHP-FPM, Laravel) اللي بيشغل كود ويكلم database.",
          'A **web server** (Nginx, Apache, Caddy) is software that listens on a port (usually 80 for HTTP, 443 for HTTPS), accepts requests, and either returns static files or forwards the request to an **application server** (Node.js, PHP-FPM, Laravel) that runs code and talks to a database.',
        ),
        diagram(`
          flowchart LR
            B["Browser"] -->|"HTTPS :443"| N["Web server: Nginx"]
            N -->|"static file"| F[("Disk: /var/www")]
            N -->|"reverse proxy"| A["App server: Node / PHP-FPM"]
            A --> D[("Database")]
        `),
        table(
          [t('الجانب', 'Aspect'), 'Browser', 'Web server'],
          [t('الدور', 'Role'), t('Client: بيطلب ويعرض', 'Client: requests and renders'), t('Server: بيستقبل ويرد', 'Server: receives and responds')],
          [t('أمثلة', 'Examples'), 'Chrome, Firefox, Safari', 'Nginx, Apache, Caddy, IIS'],
          [t('بيشتغل فين', 'Runs where'), t('جهاز المستخدم', 'User device'), t('جهاز في data center أو cloud', 'A machine in a data center or cloud')],
          [t('بيتعامل مع', 'Deals with'), 'DOM, CSSOM, JS, rendering', 'Ports, TLS, routing, static files, proxying'],
        ),
      ]),
      sec('frontend-backend', t('الـ Frontend والـ Backend', 'Frontend vs backend'), [
        p(
          "الـ **Frontend** هو كل حاجة بتشتغل في المتصفح عند المستخدم: HTML للهيكل، CSS للشكل، JavaScript للتفاعل. الـ **Backend** هو اللي بيشتغل على السيرفر: business logic، authentication، الكلام مع الـ database، والـ APIs. الاتنين بيتقابلوا عند **HTTP** — غالباً الـ frontend بيعمل `fetch` لـ API بترجع JSON.",
          'The **frontend** is everything that runs in the user\'s browser: HTML for structure, CSS for presentation, JavaScript for interaction. The **backend** runs on the server: business logic, authentication, database access and APIs. They meet at **HTTP** — typically the frontend calls a JSON API with `fetch`.',
        ),
        code('javascript', `
          // Frontend (runs in the browser)
          const res = await fetch('/api/orders/42');
          const order = await res.json();
          document.querySelector('#total').textContent = order.total + ' EGP';
        `, {
          notes: [
            [2, 'المتصفح بيبعت GET request للـ backend.', 'The browser sends a GET request to the backend.'],
            [3, 'الـ backend رجع JSON، بنحوله لـ object.', 'The backend returned JSON; we parse it into an object.'],
            [4, 'تحديث الـ DOM — دي شغلانة الـ frontend.', 'Updating the DOM is frontend work.'],
          ],
        }),
        table(
          [t('', ''), 'Frontend', 'Backend'],
          [t('بيشتغل فين', 'Where it runs'), t('المتصفح', 'Browser'), t('السيرفر', 'Server')],
          [t('اللغات', 'Languages'), 'HTML, CSS, JS/TS', 'JS/TS (Node), PHP, Python, Go, Java...'],
          [t('بيهتم بـ', 'Cares about'), t('UI، أداء الـ rendering، accessibility', 'UI, rendering performance, accessibility'), t('البيانات، الأمان، الـ scaling', 'Data, security, scaling')],
          [t('ينفع نثق فيه؟', 'Trusted?'), t('لأ — المستخدم يقدر يعدل أي حاجة', 'No — the user can modify anything'), t('أيوه — ده مكان الـ validation النهائي', 'Yes — the place for final validation')],
        ),
        mistake(
          "تعمل validation في الـ frontend بس وتفتكر كده خلاص. أي حد يقدر يفتح DevTools أو يستخدم curl ويبعت أي data. الـ validation في الـ frontend عشان تجربة المستخدم، وفي الـ backend عشان الأمان.",
          'Validating only in the frontend and calling it done. Anyone can open DevTools or use curl to send arbitrary data. Frontend validation is for user experience; backend validation is for security.',
        ),
        info(
          "الـ **Full-stack** developer هو اللي بيشتغل في الاتنين. وفيه أدوار في النص زي **BFF** (Backend for Frontend) وفريموركات زي Next.js بتشغل كود على السيرفر والمتصفح في نفس المشروع — هتشوفها في [[nextjs]].",
          'A **full-stack** developer works on both. There are also in-between roles such as a **BFF** (Backend for Frontend), and frameworks like Next.js run code on both server and browser in one project — see [[nextjs]].',
        ),
      ]),
      sec('how-websites-work', t('الموقع بيشتغل إزاي فعلياً؟', 'How a website actually works'), [
        ol(
          ['إنت بتكتب `https://shop.example.com/products` في المتصفح.', 'You type `https://shop.example.com/products` into the browser.'],
          ['المتصفح بيسأل الـ DNS: الدومين ده الـ IP بتاعه إيه؟ (هنشرحها في [[web-dns-ip-domains]])', 'The browser asks DNS for the domain\'s IP address (see [[web-dns-ip-domains]]).'],
          ['بيفتح connection (TCP + TLS) مع السيرفر ده.', 'It opens a connection (TCP + TLS) to that server.'],
          ['بيبعت HTTP request، والسيرفر يرجع HTML.', 'It sends an HTTP request; the server returns HTML.'],
          ['المتصفح يقرا الـ HTML ويكتشف إنه محتاج CSS و JS وصور، فيطلبهم.', 'The browser parses the HTML, discovers CSS, JS and images, and requests them.'],
          ['يبني الصفحة ويرسمها على الشاشة (هنشرحها في [[web-browser-rendering]]).', 'It builds and paints the page (see [[web-browser-rendering]]).'],
        ),
        tip(
          "افتح DevTools → تاب Network وحمل أي موقع. هتلاقي عشرات الـ requests: أول واحد هو الـ HTML (نوعه document) والباقي اتطلب بسببه.",
          'Open DevTools → Network and load any site. You will see dozens of requests: the first is the HTML (type "document") and the rest were triggered by it.',
        ),
        best(
          "فكر في كل feature بسؤال: \"الحتة دي بتشتغل فين — client ولا server؟ ومين يقدر يشوف الداتا دي؟\" ده هيحميك من أخطاء أمنية زي إنك تحط API secret في كود الـ frontend.",
          'For every feature ask: "Does this run on the client or the server, and who can see this data?" This prevents security mistakes such as shipping an API secret in frontend code.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي جملة صح؟', 'Which statement is correct?'),
        options: [
          t('الويب والإنترنت نفس الحاجة', 'The Web and the Internet are the same thing'),
          t('الويب خدمة شغالة فوق الإنترنت باستخدام HTTP', 'The Web is a service running on the Internet using HTTP'),
          t('الإيميل جزء من الويب', 'Email is part of the Web'),
          t('الإنترنت اتعمل بعد الويب', 'The Internet was created after the Web'),
        ],
        answer: 1,
        explanation: t('الإنترنت هو الشبكة (TCP/IP)، والويب واحدة من الخدمات اللي فوقها زي الإيميل والـ SSH.', 'The Internet is the TCP/IP network; the Web is one of the services on top of it, like email and SSH.'),
        difficulty: 'beginner',
      },
      {
        q: t('في HTTP مين اللي بيبدأ التواصل؟', 'In HTTP, who initiates communication?'),
        options: [t('السيرفر', 'The server'), t('الـ client', 'The client'), t('الـ DNS', 'DNS'), t('أي حد فيهم', 'Either side')],
        answer: 1,
        explanation: t('HTTP بروتوكول request/response: الـ client بيبعت request والسيرفر بيرد. (WebSockets و SSE حلول تانية للـ push).', 'HTTP is request/response: the client sends a request and the server replies. (WebSockets and SSE exist for server push.)'),
        difficulty: 'beginner',
      },
      {
        q: t('Nginx بيتصنف إيه؟', 'What is Nginx?'),
        options: [t('Browser', 'A browser'), t('Web server / reverse proxy', 'A web server / reverse proxy'), t('Database', 'A database'), t('JavaScript engine', 'A JavaScript engine')],
        answer: 1,
        explanation: t('Nginx بيخدم ملفات static وبيحول الطلبات للـ application server.', 'Nginx serves static files and proxies requests to application servers.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه لازم validation في الـ backend حتى لو عملناه في الـ frontend؟', 'Why is backend validation required even with frontend validation?'),
        options: [
          t('عشان الـ backend أسرع', 'Because the backend is faster'),
          t('عشان المستخدم يقدر يتخطى أي كود بيشتغل في المتصفح', 'Because the user can bypass any code running in the browser'),
          t('عشان HTML مبيدعمش validation', 'Because HTML does not support validation'),
          t('مش لازم', 'It is not required'),
        ],
        answer: 1,
        explanation: t('أي حاجة في المتصفح تحت سيطرة المستخدم، فالسيرفر هو خط الدفاع الحقيقي.', 'Everything in the browser is under user control, so the server is the real line of defense.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('حلل موقع بالـ DevTools', 'Dissect a site with DevTools'),
        difficulty: 'beginner',
        requirements: [
          t('افتح أي موقع إخباري وافتح تاب Network مع Disable cache.', 'Open any news site with DevTools Network open and "Disable cache" checked.'),
          t('حدد أول request (الـ document) واكتب الـ status code والـ Content-Type.', 'Identify the first request (the document) and note its status code and Content-Type.'),
          t('عد كام request لـ CSS وكام لـ JS وكام صورة.', 'Count how many requests are CSS, JS and images.'),
          t('حدد request واحد على الأقل لدومين تاني (third-party).', 'Find at least one request to a different domain (third-party).'),
        ],
        hints: [t('استخدم الفلاتر Doc / CSS / JS / Img فوق الجدول.', 'Use the Doc / CSS / JS / Img filters above the table.')],
        expected: t('جدول صغير فيه الأرقام دي، وملاحظة إن كل الملفات اتطلبت بعد ما المتصفح قرا الـ HTML.', 'A small table of counts and the observation that all assets were requested after the HTML was parsed.'),
        solution: {
          lang: 'text',
          code: `Document: GET / -> 200, Content-Type: text/html; charset=utf-8
CSS: 6 requests   JS: 23 requests   Images: 41 requests
Third-party: www.googletagmanager.com (analytics), fonts.gstatic.com (fonts)
Observation: the waterfall shows CSS/JS starting only after the HTML response began streaming.`,
        },
        explanation: t(
          'الهدف إنك تشوف بعينك إن الصفحة مش ملف واحد: الـ HTML هو نقطة البداية وكل resource تاني اتطلب في HTTP request منفصل.',
          'The goal is to see that a page is not a single file: the HTML is the entry point and every other resource is a separate HTTP request.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين الإنترنت والويب؟', 'What is the difference between the Internet and the Web?'),
        a: t(
          'الإنترنت هو البنية التحتية: شبكة عالمية بتنقل packets بـ TCP/IP. الويب نظام documents وresources مترابطة بتتعنون بـ URLs وتتنقل بـ HTTP وتتوصف بـ HTML. الويب واحد من تطبيقات كتير على الإنترنت زي الإيميل وSSH.',
          'The Internet is the infrastructure: a global network moving packets over TCP/IP. The Web is a system of linked resources addressed by URLs, transferred via HTTP and described with HTML. The Web is one of many applications on the Internet, alongside email and SSH.',
        ),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('اذكر بروتوكول شغال على الإنترنت ومش جزء من الويب.', 'Name a protocol that runs on the Internet but is not the Web.')],
        mistakes: [t('إنك تقول إنهم مرادفين.', 'Saying they are synonyms.')],
      },
      {
        q: t('اشرح نموذج الـ client-server. هل السيرفر ممكن يبقى client؟', 'Explain the client-server model. Can a server also be a client?'),
        a: t(
          'الـ client بيبدأ بـ request والسيرفر بيعالجه ويرد. الأدوار دي منطقية مش hardware: الـ backend بيبقى client لما يكلم database أو API خارجية. ده أساس الـ microservices اللي فيها كل service بتبقى client وserver في نفس الوقت.',
          'The client initiates a request; the server processes it and responds. These are logical roles, not hardware: a backend acts as a client when it calls a database or an external API. That is the basis of microservices, where each service is both client and server.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي السيرفر يبعت data للـ client من غير request؟', 'How can a server push data without a request?')],
        mistakes: [t('إنك تفتكر إن HTTP العادي بيسمح للسيرفر يبدأ الكلام.', 'Believing plain HTTP lets the server initiate.')],
      },
      {
        q: t('إيه الفرق بين web server و application server؟', 'What is the difference between a web server and an application server?'),
        a: t(
          'الـ web server (Nginx) شاطر في التعامل مع connections كتير، TLS، الملفات static، الـ compression والـ caching، وبيعمل reverse proxy. الـ application server (Node, PHP-FPM) بيشغل كود الـ business logic. غالباً بنحط الأول قدام التاني.',
          'A web server (Nginx) excels at handling many connections, TLS termination, static files, compression and caching, and acts as a reverse proxy. An application server (Node, PHP-FPM) executes business logic. Typically the former sits in front of the latter.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['web-dns-ip-domains', 'web-http-request-response', 'backend-basics', 'http'],
    realWorld: [
      t('كل تطبيق SPA (React/Angular) بيتكلم مع backend API عبر HTTP بنفس نموذج الـ client-server.', 'Every SPA (React/Angular) talks to a backend API over HTTP using this exact client-server model.'),
      t('في الـ production غالباً Nginx أو load balancer بيقف قدام سيرفرات Node/PHP.', 'In production, Nginx or a load balancer usually fronts Node/PHP servers.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 2
  {
    id: 'web-dns-ip-domains',
    title: t('الـ IP والدومينات والـ DNS', 'IP Addresses, Domain Names and DNS'),
    summary: t(
      'إزاي اسم زي example.com بيتحول لعنوان IP، وأنواع الـ DNS records، والـ caching والـ TTL.',
      'How a name like example.com becomes an IP address, the main DNS record types, and caching with TTLs.',
    ),
    difficulty: 'beginner',
    minutes: 16,
    prerequisites: ['web-internet-and-www'],
    objectives: [
      t('تفهم الـ IPv4 والـ IPv6 وليه محتاجين الاتنين', 'Understand IPv4 and IPv6 and why both exist'),
      t('تقرا اسم الدومين وتعرف أجزاؤه (TLD، domain، subdomain)', 'Read a domain name and identify its parts (TLD, domain, subdomain)'),
      t('تشرح الـ DNS resolution خطوة بخطوة', 'Explain DNS resolution step by step'),
      t('تعرف أنواع الـ records الأساسية وتستخدم dig/nslookup', 'Know the main record types and use dig/nslookup'),
    ],
    sections: [
      sec('ip', t('الـ IP Address', 'IP addresses'), [
        p(
          "كل جهاز على الإنترنت ليه عنوان رقمي اسمه **IP address** — زي رقم الشقة في العمارة. الـ routers بتستخدمه عشان توصل الـ packets للجهاز الصح. فيه نسختين:",
          'Every device on the Internet has a numeric **IP address** — like an apartment number in a building. Routers use it to deliver packets to the right machine. There are two versions:',
        ),
        table(
          [t('', ''), 'IPv4', 'IPv6'],
          [t('الطول', 'Size'), '32 bits', '128 bits'],
          [t('الشكل', 'Format'), '142.250.185.78', '2a00:1450:4006:80b::200e'],
          [t('عدد العناوين', 'Address space'), t('حوالي 4.3 مليار — خلصوا تقريباً', 'About 4.3 billion — essentially exhausted'), t('رقم ضخم جداً (2^128)', 'Astronomically large (2^128)')],
          [t('DNS record', 'DNS record'), 'A', 'AAAA'],
        ),
        p(
          "عشان عناوين IPv4 خلصت، أغلب البيوت في مصر بتستخدم **NAT**: الراوتر بتاعك واخد IP عام واحد من الـ ISP، وكل أجهزة البيت ليها IPs خاصة زي `192.168.1.5`. كمان فيه IPs محجوزة زي `127.0.0.1` (localhost = جهازك نفسه).",
          'Because IPv4 addresses ran out, most home networks use **NAT**: your router holds one public IP from the ISP and every device at home gets a private IP such as `192.168.1.5`. Some addresses are reserved, like `127.0.0.1` (localhost — your own machine).',
        ),
        info(
          "الـ IP لوحده بيوصلك للجهاز، لكن الـ **port** هو اللي بيحدد أنهي برنامج على الجهاز. `93.184.216.34:443` يعني الجهاز ده، البرنامج اللي سامع على 443 (HTTPS).",
          'The IP reaches the machine; the **port** selects which program on it. `93.184.216.34:443` means that machine, the program listening on 443 (HTTPS).',
        ),
      ]),
      sec('domains', t('أسماء الدومينات', 'Domain names'), [
        p(
          "محدش هيحفظ `142.250.185.78`، عشان كده عملنا **domain names**: أسماء سهلة للبني آدمين. الاسم بيتقرا من اليمين للشمال من الأعم للأخص:",
          'Nobody memorises `142.250.185.78`, so we use **domain names**: human-friendly aliases. A name is read right-to-left from most general to most specific:',
        ),
        code('text', `
          https://api.shop.example.com.eg:443/products?id=7#reviews
          └─┬─┘   └┬┘ └┬─┘ └──┬──┘ └┬┘└┬┘ └┬┘ └───┬───┘ └─┬─┘ └──┬──┘
          scheme  sub sub  domain  SLD TLD port  path    query  fragment
        `, {
          notes: [
            [1, 'الـ TLD هنا `.eg` (country code)، و`.com.eg` second-level تحت مصر.', 'The TLD here is `.eg` (country code); `.com.eg` is a second level under it.'],
            [1, 'الـ fragment (`#reviews`) مبيتبعتش للسيرفر خالص — المتصفح بس اللي بيستخدمه.', 'The fragment (`#reviews`) is never sent to the server — only the browser uses it.'],
          ],
        }),
        ul(
          ['**TLD** (Top-Level Domain): الجزء الأخير زي `.com` و `.org` و `.eg` و `.dev`.', '**TLD** (Top-Level Domain): `.com`, `.org`, `.eg`, `.dev`.'],
          ['**Registered domain**: اللي إنت بتشتريه من registrar زي Namecheap أو GoDaddy، مثلاً `example.com`.', '**Registered domain**: what you buy from a registrar such as Namecheap, e.g. `example.com`.'],
          ['**Subdomain**: إنت بتعمله ببلاش زي `api.example.com` أو `blog.example.com`.', '**Subdomain**: created freely by you, e.g. `api.example.com` or `blog.example.com`.'],
        ),
      ]),
      sec('dns-resolution', t('الـ DNS resolution خطوة بخطوة', 'DNS resolution step by step'), [
        p(
          "الـ **DNS** (Domain Name System) هو دليل التليفونات بتاع الإنترنت، بس مش موجود في مكان واحد — هو قاعدة بيانات موزعة ومتقسمة hierarchy. لما المتصفح يحتاج IP بتاع `www.example.com` بيحصل الآتي:",
          '**DNS** (Domain Name System) is the Internet\'s phone book, but it is not stored in one place — it is a distributed, hierarchical database. When the browser needs the IP of `www.example.com`:',
        ),
        ol(
          ['المتصفح يدور في الـ cache بتاعه، بعدين الـ OS cache (وملف `hosts`).', 'The browser checks its own cache, then the OS cache (and the `hosts` file).'],
          ['لو مش لاقي، الـ OS يسأل الـ **recursive resolver** (بتاع الـ ISP أو `1.1.1.1` أو `8.8.8.8`).', 'If missing, the OS asks a **recursive resolver** (your ISP\'s, `1.1.1.1` or `8.8.8.8`).'],
          ['الـ resolver لو مش عنده cache، يسأل **root server**: \"مين مسؤول عن `.com`؟\"', 'If uncached, the resolver asks a **root server**: "who handles `.com`?"'],
          ['الـ root يرد بعناوين **TLD servers** بتوع `.com`.', 'The root replies with the `.com` **TLD servers**.'],
          ['الـ TLD server يرد: \"اسأل الـ **authoritative nameserver** بتاع example.com\" (مثلاً Cloudflare).', 'The TLD server replies: "ask example.com\'s **authoritative nameserver**" (e.g. Cloudflare).'],
          ['الـ authoritative server يرد بالإجابة النهائية: A record = `93.184.216.34`.', 'The authoritative server returns the final answer: A record = `93.184.216.34`.'],
          ['الـ resolver يخزن الإجابة لمدة الـ **TTL** ويرجعها للـ OS والمتصفح.', 'The resolver caches the answer for its **TTL** and returns it to the OS and browser.'],
        ),
        diagram(t(`
          sequenceDiagram
            participant B as المتصفح/OS
            participant R as Recursive Resolver
            participant Root as Root Server
            participant TLD as TLD .com
            participant Auth as Authoritative NS
            B->>R: www.example.com ؟
            R->>Root: www.example.com ؟
            Root-->>R: اسأل سيرفرات .com
            R->>TLD: www.example.com ؟
            TLD-->>R: اسأل ns1.example-dns.com
            R->>Auth: www.example.com ؟
            Auth-->>R: A 93.184.216.34 TTL 3600
            R-->>B: 93.184.216.34 - متخزن في الكاش
        `, `
          sequenceDiagram
            participant B as Browser/OS
            participant R as Recursive Resolver
            participant Root as Root Server
            participant TLD as TLD .com
            participant Auth as Authoritative NS
            B->>R: www.example.com ?
            R->>Root: www.example.com ?
            Root-->>R: ask the .com servers
            R->>TLD: www.example.com ?
            TLD-->>R: ask ns1.example-dns.com
            R->>Auth: www.example.com ?
            Auth-->>R: A 93.184.216.34 TTL 3600
            R-->>B: 93.184.216.34 - cached
        `), t('الـ resolver بيعمل الشغل كله (recursive) والسيرفرات التانية بترد بإحالة (iterative)', 'The resolver does the legwork (recursive); the other servers answer with referrals (iterative)')),
        tip(
          "بسبب الـ caching، أغلب الـ lookups بتخلص في أقل من milliseconds من غير ما توصل للـ root أصلاً.",
          'Thanks to caching, most lookups finish in milliseconds without ever reaching a root server.',
        ),
      ]),
      sec('records', t('أنواع الـ DNS Records', 'DNS record types'), [
        table(
          ['Record', t('وظيفته', 'Purpose'), t('مثال', 'Example')],
          ['A', t('اسم → IPv4', 'Name → IPv4'), 'example.com → 93.184.216.34'],
          ['AAAA', t('اسم → IPv6', 'Name → IPv6'), 'example.com → 2606:2800:220:1::'],
          ['CNAME', t('اسم → اسم تاني (alias)', 'Name → another name (alias)'), 'www → example.netlify.app'],
          ['MX', t('سيرفرات الإيميل', 'Mail servers'), '10 mx1.google.com'],
          ['TXT', t('نص حر: تحقق ملكية، SPF، DKIM', 'Free text: ownership verification, SPF, DKIM'), '"v=spf1 include:_spf.google.com ~all"'],
          ['NS', t('مين الـ authoritative nameservers', 'Which servers are authoritative'), 'ns1.cloudflare.com'],
        ),
        code('bash', `
          dig example.com A +short
          dig www.github.com CNAME +short
          nslookup -type=MX gmail.com
          dig +trace example.com
        `, {
          notes: [
            [1, 'يرجع الـ IPv4 بس من غير تفاصيل.', 'Prints only the IPv4 address.'],
            [2, 'يوريك إن www ممكن يكون alias لاسم تاني.', 'Shows that www may be an alias for another name.'],
            [4, '`+trace` بيعمل الرحلة كلها من الـ root بنفسه — أحسن طريقة تتعلم بيها.', '`+trace` walks the whole chain from the root itself — the best way to learn.'],
          ],
          output: `93.184.216.34
github.com.`,
        }),
        mistake(
          "تعمل CNAME على الـ root domain (`example.com` نفسه). الـ standard بيمنع CNAME مع records تانية زي MX و NS على نفس الاسم. استخدم A/AAAA أو ميزة ALIAS/CNAME flattening عند الـ DNS provider.",
          'Putting a CNAME on the apex domain (`example.com` itself). The standard forbids a CNAME alongside other records such as MX and NS at the same name. Use A/AAAA or your provider\'s ALIAS / CNAME-flattening feature.',
        ),
        warn(
          "لما تغير DNS record، التغيير مش بيوصل للكل فوراً — الـ resolvers هتفضل شايلة القيمة القديمة لحد ما الـ TTL يخلص. قبل migration، قلل الـ TTL (مثلاً 300 ثانية) بيوم.",
          'When you change a DNS record, it does not propagate instantly — resolvers keep the old value until the TTL expires. Before a migration, lower the TTL (e.g. 300 seconds) a day in advance.',
        ),
        best(
          "استخدم DNS provider سريع وفيه anycast (Cloudflare, Route 53)، وفعل DNSSEC لو متاح، وماتنساش records زي SPF/DKIM/DMARC عشان إيميلات موقعك متروحش spam.",
          'Use a fast anycast DNS provider (Cloudflare, Route 53), enable DNSSEC where possible, and set SPF/DKIM/DMARC so your site\'s emails do not land in spam.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي record بيربط اسم بـ IPv6؟', 'Which record maps a name to an IPv6 address?'),
        options: [t('A', 'A'), t('AAAA', 'AAAA'), t('CNAME', 'CNAME'), t('MX', 'MX')],
        answer: 1,
        explanation: t('A للـ IPv4، و AAAA (أربع أضعاف الطول) للـ IPv6.', 'A is for IPv4; AAAA (four times the size) is for IPv6.'),
        difficulty: 'beginner',
      },
      {
        q: t('مين اللي بيدي الإجابة النهائية للـ IP؟', 'Who gives the final answer for the IP?'),
        options: [t('Root server', 'Root server'), t('TLD server', 'TLD server'), t('Authoritative nameserver', 'Authoritative nameserver'), t('المتصفح', 'The browser')],
        answer: 2,
        explanation: t('الـ root والـ TLD بيرجعوا إحالات بس؛ الـ authoritative هو صاحب الـ records الحقيقية.', 'Root and TLD servers only return referrals; the authoritative server owns the actual records.'),
        difficulty: 'beginner',
      },
      {
        q: t('غيرت A record وناس لسه بتوصل للسيرفر القديم. السبب الأرجح؟', 'You changed an A record but some users still hit the old server. Most likely cause?'),
        options: [t('الـ TTL لسه مخلصش في caches الـ resolvers', 'The TTL has not expired in resolver caches'), t('الـ DNS بيحتاج restart', 'DNS needs a restart'), t('HTTPS بيمنع التغيير', 'HTTPS blocks the change'), t('الـ CNAME أولى من الـ A', 'CNAME takes precedence over A')],
        answer: 0,
        explanation: t('كل resolver بيخزن الإجابة لمدة الـ TTL، فالتغيير بينتشر تدريجياً.', 'Each resolver caches the answer for the TTL, so changes propagate gradually.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي جزء من الـ URL مبيتبعتش للسيرفر؟', 'Which part of a URL is never sent to the server?'),
        options: [t('الـ path', 'The path'), t('الـ query string', 'The query string'), t('الـ fragment (#...)', 'The fragment (#...)'), t('الـ host', 'The host')],
        answer: 2,
        explanation: t('الـ fragment بيستخدمه المتصفح بس (scroll لعنصر، أو routing في SPAs قديمة).', 'The fragment is browser-only (scrolling to an element, or legacy hash routing in SPAs).'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('تتبع الـ DNS بنفسك', 'Trace DNS yourself'),
        difficulty: 'intermediate',
        requirements: [
          t('شغل `dig +trace` على دومين تختاره.', 'Run `dig +trace` against a domain of your choice.'),
          t('حدد الـ root server والـ TLD server والـ authoritative server من الـ output.', 'Identify the root, TLD and authoritative servers from the output.'),
          t('اعرف الـ TTL بتاع الـ A record وقوله بالدقائق.', 'Find the A record\'s TTL and express it in minutes.'),
          t('اعرف هل الـ www عبارة عن CNAME ولا A.', 'Determine whether www is a CNAME or an A record.'),
        ],
        hints: [t('الـ TTL هو الرقم اللي بعد اسم الدومين في كل سطر answer.', 'The TTL is the number after the name on each answer line.')],
        expected: t('4 مجموعات من الردود: root (.)، ثم TLD، ثم authoritative، ثم الإجابة النهائية.', 'Four groups of replies: root (.), then TLD, then authoritative, then the final answer.'),
        solution: {
          lang: 'bash',
          code: `$ dig +trace wikipedia.org
.            518400 IN NS a.root-servers.net.     # 1) root servers
org.         172800 IN NS a0.org.afilias-nst.info. # 2) TLD servers for .org
wikipedia.org. 86400 IN NS ns0.wikimedia.org.     # 3) authoritative NS
wikipedia.org. 600   IN A  185.15.59.224          # 4) final answer, TTL 600s = 10 min

$ dig www.wikipedia.org +short
dyna.wikimedia.org.   # www is a CNAME
185.15.59.224`,
        },
        explanation: t(
          'كل مرحلة بترجع NS records بتحيلك للمرحلة اللي بعدها لحد ما توصل للـ authoritative اللي عنده الـ A record والـ TTL بتاعه.',
          'Each stage returns NS records that refer you to the next one until you reach the authoritative server holding the A record and its TTL.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ DNS resolution بالتفصيل.', 'Walk through DNS resolution in detail.'),
        a: t(
          'Browser cache → OS cache/hosts → recursive resolver → (لو مفيش cache) root → TLD → authoritative → الإجابة ترجع وتتخزن حسب الـ TTL في كل مستوى. الـ resolver بيعمل queries iterative للسيرفرات، والـ client بيعمل query واحدة recursive للـ resolver.',
          'Browser cache → OS cache/hosts → recursive resolver → (if uncached) root → TLD → authoritative → the answer flows back and is cached at each layer per its TTL. The resolver performs iterative queries to servers, while the client makes a single recursive query to the resolver.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [
          t('إزاي الـ CDN بيستخدم الـ DNS عشان يوجهك لأقرب سيرفر؟', 'How do CDNs use DNS to route you to the nearest edge?'),
          t('إيه هو DNS over HTTPS؟', 'What is DNS over HTTPS?'),
        ],
        mistakes: [t('إنك تقول إن الـ root server بيعرف الـ IP بتاع كل موقع.', 'Claiming root servers know every site\'s IP.')],
      },
      {
        q: t('موقعك بيعمل migration لسيرفر جديد. إزاي تقلل الـ downtime من ناحية الـ DNS؟', 'You are migrating to a new server. How do you minimise DNS-related downtime?'),
        a: t(
          'قبل الـ migration بفترة أطول من الـ TTL الحالي، قلل الـ TTL لـ 60–300 ثانية. شغل السيرفر الجديد بالتوازي مع القديم. غير الـ A record. سيب القديم شغال لحد ما الـ traffic يخلص عليه، وبعدين رجع الـ TTL لقيمة أعلى.',
          'Well before the move (longer than the current TTL) lower the TTL to 60–300 s. Run the new server alongside the old one. Switch the A record. Keep the old server up until its traffic drains, then raise the TTL again.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['web-internet-and-www', 'web-url-to-page', 'infra'],
    realWorld: [
      t('ربط دومين بموقع على Vercel/Netlify بيتم بـ CNAME للـ www و A/ALIAS للـ apex.', 'Pointing a domain at Vercel/Netlify uses a CNAME for www and an A/ALIAS for the apex.'),
      t('CDNs زي Cloudflare بتستخدم DNS + anycast عشان توصل كل مستخدم لأقرب data center.', 'CDNs such as Cloudflare use DNS plus anycast to route users to the nearest data center.'),
    ],
  },
];
