import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ───────────────────────────── 4. HTTP versions
  {
    id: 'http-versions',
    title: t('HTTP/1.1 و HTTP/2 و HTTP/3 (QUIC)', 'HTTP/1.1 vs HTTP/2 vs HTTP/3 (QUIC)'),
    summary: t(
      'إزاي الـ HTTP اتطور من text على connection لكل request لحد streams متعددة فوق QUIC، وإيه اللي اتحل في كل خطوة.',
      'How HTTP evolved from text over one-request-at-a-time connections to multiplexed streams over QUIC, and what each step fixed.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: t('بروتوكول HTTP', 'The HTTP Protocol'),
    prerequisites: ['http-tcp-udp-handshake', 'http-tls-certificates'],
    objectives: [
      t('تشرح الـ persistent connections والـ keep-alive في HTTP/1.1 وحدودها', 'Explain persistent connections and keep-alive in HTTP/1.1 and their limits'),
      t('تفهم الـ binary framing والـ multiplexing والـ HPACK في HTTP/2', 'Understand binary framing, multiplexing and HPACK in HTTP/2'),
      t('تعرف ليه HTTP/3 اتبنى على QUIC فوق UDP وإيه اللي بيكسبه', 'Know why HTTP/3 is built on QUIC over UDP and what it gains'),
      t('تعرف تتأكد أنهي version شغالة فعلاً من DevTools و curl', 'Verify which version is actually in use with DevTools and curl'),
    ],
    sections: [
      sec('http1', t('HTTP/1.0 و HTTP/1.1: نص وconnection واحد', 'HTTP/1.0 and HTTP/1.1: text and one connection'), [
        p(
          "في HTTP/1.0 كل request كان بيفتح TCP connection جديد ويقفله بعد الـ response. يعني كل صورة في الصفحة = handshake كامل. الـ HTTP/1.1 (1997) خلى الـ connections **persistent** افتراضياً: الـ connection بيفضل مفتوح ويتعاد استخدامه لـ requests كتير، إلا لو حد بعت `Connection: close`.",
          "In HTTP/1.0 each request opened a new TCP connection and closed it after the response, so every image on a page cost a full handshake. HTTP/1.1 (1997) made connections **persistent** by default: the connection stays open and is reused for many requests unless someone sends `Connection: close`.",
        ),
        p(
          "المشكلة إن على الـ connection الواحد في HTTP/1.1 الـ responses لازم ترجع **بالترتيب**: request واحد بطيء بيوقف اللي وراه (application-level head-of-line blocking). الـ pipelining كان المفروض يحل ده بس الـ browsers قفلته عشان proxies كتير كانت بتبوظه. عشان كده الـ browsers بتفتح لحد **6 connections لكل origin**، والناس اخترعت hacks زي domain sharding و image sprites و bundling لملف واحد كبير.",
          "The problem is that on a single HTTP/1.1 connection responses must come back **in order**: one slow request blocks everything behind it (application-level head-of-line blocking). Pipelining was supposed to fix this but browsers disabled it because many proxies broke it. So browsers open up to **6 connections per origin**, and developers invented hacks such as domain sharding, image sprites and concatenating everything into one huge bundle.",
        ),
        code('http', `
          GET /menu.json HTTP/1.1
          Host: api.talabat-clone.com
          Accept: application/json
          Connection: keep-alive

          HTTP/1.1 200 OK
          Content-Type: application/json
          Content-Length: 1834
          Keep-Alive: timeout=5, max=100
        `, {
          notes: [
            [2, 'الـ `Host` إجباري في HTTP/1.1 — هو اللي بيخلي سيرفر واحد يستضيف دومينات كتير (virtual hosting).', '`Host` is mandatory in HTTP/1.1 — it lets one server host many domains (virtual hosting).'],
            [4, 'في 1.1 الـ keep-alive هو الافتراضي أصلاً؛ الهيدر ده موجود للتوافق.', 'In 1.1 keep-alive is already the default; this header exists for compatibility.'],
            [9, 'السيرفر هيقفل الـ connection لو فضل idle 5 ثواني أو بعد 100 request.', 'The server will close the connection after 5 idle seconds or 100 requests.'],
          ],
        }),
      ]),
      sec('http2', t('HTTP/2: binary frames و multiplexing', 'HTTP/2: binary frames and multiplexing'), [
        p(
          "الـ HTTP/2 (2015) مغيرش الـ semantics — لسه فيه methods و headers و status codes — لكن غير **طريقة الإرسال على السلك**. الرسالة بقت **binary frames** (HEADERS frame و DATA frame)، وكل request/response ليه **stream id**. الـ frames بتاعة streams مختلفة بتتداخل على **connection واحد** وتتجمع تاني في الناحية التانية. ده اسمه **multiplexing**: مئات الـ requests في نفس الوقت على connection واحد من غير ما حد يستنى حد.",
          "HTTP/2 (2015) did not change the semantics — methods, headers and status codes remain — but it changed **how messages travel on the wire**. Messages become **binary frames** (HEADERS frames and DATA frames), and each request/response pair gets a **stream id**. Frames from different streams interleave on **one connection** and are reassembled on the other side. This is **multiplexing**: hundreds of concurrent requests on one connection with no one waiting in line.",
        ),
        diagram(`
          flowchart LR
            subgraph H1["HTTP/1.1: 6 connections, one request at a time each"]
              C1["conn 1: app.js then logo.png"]
              C2["conn 2: style.css then font.woff2"]
              C3["conn 3..6: waiting"]
            end
            subgraph H2["HTTP/2: one connection, interleaved frames"]
              S["TCP+TLS connection"] --> F1["stream 1 HEADERS"]
              S --> F3["stream 3 DATA"]
              S --> F5["stream 5 DATA"]
              S --> F1b["stream 1 DATA"]
            end
        `, t('في HTTP/2 الـ frames من streams مختلفة بتتداخل على connection واحد', 'In HTTP/2 frames from different streams interleave on one connection')),
        ul(
          ['**HPACK**: ضغط الـ headers. الـ headers المكررة (زي `cookie` و `user-agent`) بتتبعت مرة وبعد كده index في جدول — ده بيوفر كتير لأن الـ headers ممكن تبقى 1-2 KB في كل request.', '**HPACK**: header compression. Repeated headers (such as `cookie` and `user-agent`) are sent once and then referenced by index in a table — a big win since headers can be 1–2 KB per request.'],
          ['**Pseudo-headers**: السطر الأول بقى headers خاصة: `:method` و `:path` و `:scheme` و `:authority` (بدل `Host`) و `:status`.', '**Pseudo-headers**: the start line became special headers: `:method`, `:path`, `:scheme`, `:authority` (replacing `Host`) and `:status`.'],
          ['**Flow control و priorities** لكل stream.', '**Per-stream flow control and priorities.**'],
          ['**Server Push** كان موجود بس اتشال من Chrome (2022) لأنه نادراً ما كان مفيد — البديل `103 Early Hints`.', '**Server Push** existed but was removed from Chrome (2022) because it rarely helped — the replacement is `103 Early Hints`.'],
        ),
        warn(
          "الـ hacks بتاعة HTTP/1.1 (domain sharding بالذات) بتضر مع HTTP/2: كل domain جديد = connection جديد = handshake و HPACK table جديدة. مع HTTP/2 خلي الـ assets على origin واحد.",
          "HTTP/1.1 hacks (domain sharding in particular) hurt under HTTP/2: every extra domain means a new connection, a new handshake and a fresh HPACK table. With HTTP/2, keep assets on one origin.",
        ),
      ]),
      sec('http3', t('HTTP/3: QUIC فوق UDP', 'HTTP/3: QUIC over UDP'), [
        p(
          "زي ما شفنا في [[http-tcp-udp-handshake]]، الـ HTTP/2 حل الـ head-of-line blocking على مستوى HTTP بس لسه موجود على مستوى **TCP**: packet واحدة ضاعت = كل الـ streams واقفة لحد ما تتبعت تاني. الحل كان إنهم يسيبوا TCP خالص ويبنوا transport جديد اسمه **QUIC** فوق UDP، والـ HTTP/3 هو HTTP فوق QUIC.",
          "As we saw in [[http-tcp-udp-handshake]], HTTP/2 solved head-of-line blocking at the HTTP level but it still exists at the **TCP** level: one lost packet stalls every stream until it is retransmitted. The fix was to leave TCP entirely and build a new transport called **QUIC** on top of UDP; HTTP/3 is HTTP over QUIC.",
        ),
        ul(
          ['**Streams مستقلة في الـ transport نفسه**: packet ضايعة بتأثر على الـ stream بتاعها بس.', '**Independent streams in the transport itself**: a lost packet only affects its own stream.'],
          ['**TLS 1.3 مدمج**: الـ transport handshake والـ crypto handshake في round trip واحدة (1-RTT)، ومع resumption ممكن **0-RTT**.', '**TLS 1.3 built in**: the transport and crypto handshakes happen in one round trip (1-RTT), and with resumption even **0-RTT**.'],
          ['**Connection migration**: الـ connection بيتعرف بـ connection ID مش بالـ 4-tuple، فلما الموبايل يقلب من Wi-Fi لـ 4G الـ connection يكمل.', '**Connection migration**: connections are identified by a connection ID rather than the 4-tuple, so switching from Wi-Fi to 4G keeps the connection alive.'],
          ['**QPACK** بدل HPACK عشان يشتغل مع streams ممكن توصل بأي ترتيب.', '**QPACK** replaces HPACK so it works with streams that may arrive in any order.'],
        ),
        p(
          "الـ browser مش بيعرف من الأول إن السيرفر بيدعم HTTP/3. السيرفر بيقوله عن طريق header `Alt-Svc: h3=\":443\"; ma=86400` (أو DNS record من نوع HTTPS)، فالـ request الأول بيروح HTTP/2 والجاية بتجرب HTTP/3. ولو UDP مقفول في شبكة شركة مثلاً، بيرجع لـ HTTP/2 تلقائياً.",
          "The browser does not know up front that a server supports HTTP/3. The server advertises it with `Alt-Svc: h3=\":443\"; ma=86400` (or a DNS HTTPS record), so the first request goes over HTTP/2 and later ones try HTTP/3. If UDP is blocked, for example on a corporate network, it falls back to HTTP/2 automatically.",
        ),
      ]),
      sec('comparison', t('مقارنة شاملة', 'Side-by-side comparison'), [
        table(
          [t('الخاصية', 'Feature'), 'HTTP/1.1', 'HTTP/2', 'HTTP/3'],
          [t('الـ Transport', 'Transport'), 'TCP', 'TCP', 'QUIC (UDP)'],
          [t('شكل الرسالة', 'Wire format'), t('نص', 'Text'), 'Binary frames', 'Binary frames'],
          [t('Requests متوازية', 'Concurrency'), t('واحد لكل connection، ~6 connections', 'One per connection, ~6 connections'), t('Multiplexing على connection واحد', 'Multiplexed on one connection'), t('Multiplexing بـ streams مستقلة', 'Multiplexed, independent streams')],
          ['Head-of-line blocking', t('على مستوى HTTP و TCP', 'At HTTP and TCP level'), t('على مستوى TCP بس', 'TCP level only'), t('مفيش (per-stream)', 'None (per stream)')],
          [t('ضغط الـ headers', 'Header compression'), t('لأ', 'No'), 'HPACK', 'QPACK'],
          [t('التشفير', 'Encryption'), t('اختياري', 'Optional'), t('عملياً إجباري (browsers)', 'Effectively required (browsers)'), t('إجباري (TLS 1.3)', 'Mandatory (TLS 1.3)')],
          [t('Handshake جديد', 'New connection setup'), 'TCP + TLS = 2–3 RTT', 'TCP + TLS 1.3 = 2 RTT', '1 RTT (0-RTT resumed)'],
        ),
        info(
          "الـ semantics واحدة في الـ 3 versions (RFC 9110). يعني الكود بتاعك في Express أو Laravel مش بيتغير؛ الـ reverse proxy (Nginx، Cloudflare) هو اللي بيتكلم HTTP/2 أو 3 مع الـ browser، وغالباً بيكلم الـ app بتاعك HTTP/1.1 جوه الشبكة.",
          "The semantics are identical across all three versions (RFC 9110). Your Express or Laravel code does not change; the reverse proxy (Nginx, Cloudflare) speaks HTTP/2 or 3 to the browser and usually speaks HTTP/1.1 to your app inside the network.",
        ),
      ]),
      sec('verify', t('اتأكد بنفسك', 'Verify it yourself'), [
        code('bash', `
          curl -sI --http1.1 https://www.cloudflare.com | head -1
          curl -sI --http2   https://www.cloudflare.com | head -1
          curl -sI https://www.cloudflare.com | grep -i alt-svc
          curl -sI --http3-only https://www.cloudflare.com | head -1   # needs curl built with HTTP/3
        `, {
          notes: [
            [3, 'الـ `Alt-Svc` بيعلن إن السيرفر بيدعم h3.', '`Alt-Svc` advertises h3 support.'],
            [4, 'مش كل نسخ curl مبنية بدعم HTTP/3؛ اعمل `curl -V` وشوف `HTTP3` في الـ features.', 'Not every curl build supports HTTP/3; run `curl -V` and look for `HTTP3` in features.'],
          ],
          output: `
            HTTP/1.1 200 OK
            HTTP/2 200
            alt-svc: h3=":443"; ma=86400
            HTTP/3 200
          `,
        }),
        tip(
          "في Chrome DevTools → Network، كليك يمين على عناوين الأعمدة وفعّل **Protocol**. هتشوف `h2` أو `h3` أو `http/1.1` جنب كل request.",
          "In Chrome DevTools → Network, right-click the column headers and enable **Protocol**. You will see `h2`, `h3` or `http/1.1` next to each request.",
        ),
        mistake(
          "إنك تفتكر إن HTTP/2 معناه تبطل bundling خالص. الـ multiplexing قلل تكلفة الملفات الكتير، لكن 500 ES module صغير لسه أبطأ من chunks معقولة بسبب الـ overhead والـ compression الأضعف. الحل الوسط: code splitting بالـ routes.",
          "Assuming HTTP/2 means you should stop bundling entirely. Multiplexing reduced the cost of many files, but 500 tiny ES modules are still slower than sensible chunks because of per-request overhead and weaker compression. The middle ground is route-based code splitting.",
        ),
        best(
          "فعّل HTTP/2 و HTTP/3 على الـ edge (CDN أو reverse proxy)، استخدم origin واحد للـ assets، واعتمد على connection reuse بدل ما تفتح connections جديدة.",
          "Enable HTTP/2 and HTTP/3 at the edge (CDN or reverse proxy), serve assets from one origin, and rely on connection reuse instead of opening new connections.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه المشكلة اللي HTTP/2 حلها ومحلهاش HTTP/1.1 keep-alive؟', 'What problem did HTTP/2 solve that HTTP/1.1 keep-alive did not?'),
        options: [
          t('إعادة استخدام الـ TCP connection', 'Reusing the TCP connection'),
          t('إرسال requests كتير في نفس الوقت على connection واحد من غير ما يستنوا بعض', 'Sending many concurrent requests on one connection without waiting on each other'),
          t('التشفير', 'Encryption'),
          t('الـ head-of-line blocking على مستوى TCP', 'TCP-level head-of-line blocking'),
        ],
        answer: 1,
        explanation: t('الـ keep-alive بيعيد استخدام الـ connection بس request ورا التاني. الـ multiplexing هو الإضافة الأساسية في HTTP/2. الـ TCP HOL اتحل في HTTP/3.', 'Keep-alive reuses the connection but strictly one request after another. Multiplexing is HTTP/2\'s key addition. TCP-level HOL blocking was solved by HTTP/3.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ browser بيعرف إزاي إن السيرفر بيدعم HTTP/3؟', 'How does a browser learn that a server supports HTTP/3?'),
        options: [t('من الـ URL scheme `h3://`', 'From an `h3://` URL scheme'), t('من header `Alt-Svc` أو DNS HTTPS record', 'From the `Alt-Svc` header or a DNS HTTPS record'), t('من الـ certificate', 'From the certificate'), t('بيجرب UDP الأول دايماً', 'It always tries UDP first')],
        answer: 1,
        explanation: t('مفيش scheme جديد؛ السيرفر بيعلن عن h3 والـ browser بيجربه في الـ requests الجاية.', 'There is no new scheme; the server advertises h3 and the browser tries it on subsequent requests.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه domain sharding بيضر مع HTTP/2؟', 'Why does domain sharding hurt under HTTP/2?'),
        options: [t('عشان HTTP/2 مش بيدعم subdomains', 'HTTP/2 does not support subdomains'), t('عشان كل domain بيفتح connection و handshake و HPACK table جديدة ويضيع ميزة الـ multiplexing', 'Each domain needs its own connection, handshake and HPACK table, defeating multiplexing'), t('عشان الـ cookies بتتمسح', 'Cookies get deleted'), t('مش بيضر', 'It does not hurt')],
        answer: 1,
        explanation: t('الـ HTTP/2 معمول عشان connection واحد يشيل كل حاجة.', 'HTTP/2 is designed for one connection carrying everything.'),
        difficulty: 'advanced',
      },
      {
        q: t('في HTTP/2 الـ `Host` header اتبدل بإيه؟', 'In HTTP/2, what replaces the `Host` header?'),
        options: [t(':path', ':path'), t(':authority', ':authority'), t('Origin', 'Origin'), t(':scheme', ':scheme')],
        answer: 1,
        explanation: t('الـ `:authority` pseudo-header بيشيل الـ host والـ port.', 'The `:authority` pseudo-header carries host and port.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('قارن الـ protocols على موقع حقيقي', 'Compare protocols on a real site'),
        difficulty: 'intermediate',
        requirements: [
          t('استخدم `curl -w` عشان تقيس `time_connect` و `time_appconnect` و `time_starttransfer` على `--http1.1` و `--http2`', 'Use `curl -w` to measure `time_connect`, `time_appconnect` and `time_starttransfer` with `--http1.1` and `--http2`'),
          t('افتح نفس الموقع في DevTools وعد كام connection اتفتح (عمود Connection ID)', 'Open the same site in DevTools and count the connections opened (Connection ID column)'),
        ],
        hints: [t('`-w "%{http_version} %{time_connect} %{time_appconnect} %{time_starttransfer}\\n"`', '`-w "%{http_version} %{time_connect} %{time_appconnect} %{time_starttransfer}\\n"`')],
        expected: t('أرقام الـ handshake متقاربة، لكن في الـ browser هتلاقي HTTP/2 بيستخدم connection واحد لكل origin.', 'Handshake numbers are similar, but in the browser HTTP/2 uses a single connection per origin.'),
        solution: {
          lang: 'bash',
          code: `for v in --http1.1 --http2; do
  curl -so /dev/null $v -w "%{http_version} connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer}\\n" https://www.wikipedia.org
done`,
        },
        explanation: t('الـ handshake واحد في الحالتين (TCP+TLS)؛ الفرق بيظهر لما فيه requests كتير متوازية في نفس الصفحة.', 'The handshake is the same (TCP+TLS); the difference appears when a page issues many concurrent requests.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين HTTP/1.1 و HTTP/2 و HTTP/3.', 'Explain the differences between HTTP/1.1, HTTP/2 and HTTP/3.'),
        a: t(
          'الـ semantics واحدة. HTTP/1.1 نص، connection persistent بس request واحد في المرة، فالـ browsers بتفتح ~6 connections. HTTP/2 binary framing و multiplexing لـ streams كتير على connection واحد و HPACK، بس لسه فوق TCP فـ packet loss بيوقف كل الـ streams. HTTP/3 فوق QUIC/UDP: streams مستقلة، TLS 1.3 مدمج (1-RTT أو 0-RTT)، و connection migration.',
          'Semantics are identical. HTTP/1.1 is text with persistent connections but one request at a time, so browsers open ~6 connections. HTTP/2 adds binary framing, multiplexing many streams over one connection, and HPACK — but it still runs on TCP, so packet loss stalls all streams. HTTP/3 runs on QUIC over UDP: independent streams, built-in TLS 1.3 (1-RTT or 0-RTT), and connection migration.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه QUIC اتبنى على UDP بدل ما يعدلوا TCP؟', 'Why was QUIC built on UDP instead of modifying TCP?')],
        mistakes: [t('إنك تقول HTTP/3 "مش reliable" عشان UDP — QUIC بيعمل الـ reliability بنفسه.', 'Saying HTTP/3 is "unreliable" because of UDP — QUIC implements reliability itself.')],
      },
      {
        q: t('ليه اتعملت QUIC فوق UDP بدل تحسين TCP؟', 'Why was QUIC built on UDP rather than improving TCP?'),
        a: t(
          'الـ TCP متنفذ في الـ kernel وفي ملايين الـ middleboxes (routers و firewalls و NATs) اللي بتفترض شكله؛ أي تغيير بياخد عشرات السنين عشان ينتشر (ossification). الـ UDP بيعدي في كل حتة تقريباً، فبناء الـ transport في user space فوقه خلى التطوير والنشر أسرع، والتشفير الكامل للـ headers منع الـ middleboxes إنها تعتمد على تفاصيله.',
          'TCP lives in OS kernels and in millions of middleboxes (routers, firewalls, NATs) that assume its shape; any change takes decades to deploy (protocol ossification). UDP passes almost everywhere, so building the transport in user space on top of it allows fast iteration and deployment, and encrypting nearly all of QUIC\'s headers stops middleboxes from depending on its internals.',
        ),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['http-tcp-udp-handshake', 'http-tls-certificates', 'http-message-anatomy', 'http-proxies-debugging'],
    realWorld: [
      t('الـ CDNs زي Cloudflare و Fastly بتقدم HTTP/3 للـ browsers وبتكلم الـ origin بتاعك HTTP/1.1 أو HTTP/2.', 'CDNs such as Cloudflare and Fastly serve HTTP/3 to browsers while talking HTTP/1.1 or HTTP/2 to your origin.'),
      t('الـ gRPC مبني على HTTP/2 streams عشان كده محتاج HTTP/2 end-to-end.', 'gRPC is built on HTTP/2 streams, which is why it needs HTTP/2 end to end.'),
      t('تطبيقات الموبايل بتستفيد من connection migration في HTTP/3 لما المستخدم يتنقل بين الشبكات.', 'Mobile apps benefit from HTTP/3 connection migration as users move between networks.'),
    ],
  },

  // ───────────────────────────── 5. Message anatomy
  {
    id: 'http-message-anatomy',
    title: t('تشريح الـ Request والـ Response', 'Anatomy of a Request and Response'),
    summary: t(
      'كل جزء في رسالة HTTP: الـ start line والـ method والـ URL والـ headers والـ body والـ status code — ومعنى كل واحد بالظبط.',
      'Every part of an HTTP message — start line, method, URL, headers, body, status code — and exactly what each one means.',
    ),
    difficulty: 'beginner',
    minutes: 17,
    group: t('بروتوكول HTTP', 'The HTTP Protocol'),
    prerequisites: ['http-network-models'],
    objectives: [
      t('تقرا request و response خام سطر بسطر', 'Read a raw request and response line by line'),
      t('تفهم خصائص الـ methods: safe و idempotent و cacheable', 'Understand method properties: safe, idempotent and cacheable'),
      t('تختار الـ status code الصح من كل عيلة', 'Choose the right status code from each family'),
      t('تعرف إزاي الـ body بيتحدد طوله (Content-Length مقابل chunked)', 'Know how body length is determined (Content-Length vs chunked)'),
    ],
    sections: [
      sec('structure', t('الشكل العام لأي رسالة', 'The general shape of every message'), [
        p(
          "أي رسالة HTTP (request أو response) ليها نفس الهيكل: **start line**، بعدها **headers** (كل واحد `Name: value`)، بعدها **سطر فاضي** (`\\r\\n`)، وبعدها **body** اختياري. السطر الفاضي ده مهم جداً: هو اللي بيقول للـ parser إن الـ headers خلصت.",
          "Every HTTP message (request or response) has the same shape: a **start line**, then **headers** (each `Name: value`), then an **empty line** (`\\r\\n`), then an optional **body**. That empty line matters: it tells the parser the headers are over.",
        ),
        code('http', `
          POST /api/orders?source=web HTTP/1.1
          Host: api.koshary-express.com
          Content-Type: application/json
          Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
          Accept: application/json
          Content-Length: 52

          {"items":[{"id":"koshary-large","qty":2}],"tip":10}
        `, {
          title: t('Request', 'Request'),
          notes: [
            [1, 'الـ request line: method + request target (path + query) + version.', 'Request line: method + request target (path + query) + version.'],
            ['2-6', 'الـ headers: metadata عن الرسالة. أسماءها case-insensitive.', 'Headers: metadata about the message. Names are case-insensitive.'],
            [7, 'السطر الفاضي اللي بيفصل الـ headers عن الـ body.', 'The empty line separating headers from the body.'],
            [8, 'الـ body — طوله بالظبط 52 byte زي ما الـ `Content-Length` قال.', 'The body — exactly 52 bytes, as `Content-Length` declared.'],
          ],
        }),
        code('http', `
          HTTP/1.1 201 Created
          Content-Type: application/json; charset=utf-8
          Location: /api/orders/9812
          Cache-Control: no-store
          Content-Length: 61

          {"id":9812,"status":"pending","total":130,"currency":"EGP"}
        `, {
          title: t('Response', 'Response'),
          notes: [
            [1, 'الـ status line: version + status code + reason phrase (الـ reason مالهوش أي معنى برمجي).', 'Status line: version + status code + reason phrase (the phrase has no programmatic meaning).'],
            [3, 'مع `201` بنرجع `Location` بالـ URL بتاع الـ resource الجديد.', 'With `201` we return `Location` pointing to the new resource.'],
          ],
        }),
        diagram(t(`
          flowchart TB
            A["Start line: method + target + version / version + status"] --> B["Headers: Name: value"]
            B --> C["سطر فاضي CRLF"]
            C --> D["Body اختياري: JSON, HTML, bytes"]
        `, `
          flowchart TB
            A["Start line: method + target + version / version + status"] --> B["Headers: Name: value"]
            B --> C["Empty line CRLF"]
            C --> D["Optional body: JSON, HTML, bytes"]
        `)),
      ]),
      sec('url', t('الـ URL جوه الـ request', 'The URL inside the request'), [
        p(
          "الـ URL الكامل `https://api.shop.com:443/products/42?color=red#reviews` بيتفصص كده: الـ scheme (`https`) والـ host والـ port بيحددوا **فين** هنتصل (ومش بيتبعتوا في الـ request line — الـ host بيروح في `Host`)، والـ path + query هما الـ request target. أما الـ fragment (`#reviews`) **عمره ما بيتبعت للسيرفر** — ده للـ browser بس.",
          "The full URL `https://api.shop.com:443/products/42?color=red#reviews` breaks down as follows: scheme (`https`), host and port decide **where** we connect (they are not in the request line — the host goes in `Host`), and the path + query form the request target. The fragment (`#reviews`) is **never sent to the server** — it is browser-only.",
        ),
        mistake(
          "إنك تحط بيانات حساسة (token أو password) في الـ query string. الـ URLs بتتسجل في access logs الـ proxies والسيرفرات وفي الـ browser history وفي `Referer`. استخدم header أو body.",
          "Putting sensitive data (tokens, passwords) in the query string. URLs are recorded in proxy and server access logs, browser history and the `Referer` header. Use a header or the body.",
        ),
      ]),
      sec('methods', t('الـ Methods وخصائصها', 'Methods and their properties'), [
        p(
          "الـ method بتقول **نية** الـ request. فيه 3 خصائص لازم تحفظها: **Safe** = مش بيغير حاجة على السيرفر (قراءة بس). **Idempotent** = تنفيذه مرة أو 10 مرات نفس النتيجة على الـ state (ده اللي بيخلي الـ retry آمن). **Cacheable** = الـ response ينفع يتخزن.",
          "The method states the request's **intent**. Memorize three properties: **Safe** = does not change server state (read only). **Idempotent** = running it once or ten times leaves the same state (this is what makes retries safe). **Cacheable** = the response may be stored.",
        ),
        table(
          ['Method', t('الاستخدام', 'Use'), 'Safe', 'Idempotent', t('Body في الـ request', 'Request body')],
          ['GET', t('جيب resource', 'Read a resource'), '✓', '✓', t('لأ (مالوش معنى)', 'No (no defined meaning)')],
          ['HEAD', t('زي GET من غير body — للـ headers بس', 'Like GET without the body — headers only'), '✓', '✓', t('لأ', 'No')],
          ['POST', t('اعمل resource / نفذ action', 'Create a resource / run an action'), '✗', '✗', t('أيوه', 'Yes')],
          ['PUT', t('استبدل الـ resource كله', 'Replace the whole resource'), '✗', '✓', t('أيوه', 'Yes')],
          ['PATCH', t('عدل جزء', 'Partially update'), '✗', t('مش مضمون', 'Not guaranteed'), t('أيوه', 'Yes')],
          ['DELETE', t('امسح', 'Delete'), '✗', '✓', t('نادراً', 'Rarely')],
          ['OPTIONS', t('إيه المسموح؟ (بيستخدم في CORS preflight)', 'What is allowed? (used for CORS preflight)'), '✓', '✓', t('لأ', 'No')],
        ),
        info(
          "الـ DELETE idempotent يعني الـ **state** النهائي واحد، مش الـ response. أول DELETE يرجع `204`، التاني ممكن يرجع `404` — وده تمام.",
          "DELETE being idempotent means the final **state** is the same, not the response. The first DELETE returns `204`, the second may return `404` — and that is fine.",
        ),
        mistake(
          "عمل `GET /api/orders/9812/cancel` عشان تلغي أوردر. الـ crawlers والـ prefetch في الـ browsers والـ link previews بتعمل GET تلقائياً — والأوردر هيتلغي لوحده. أي تغيير في الـ state = POST/PATCH/DELETE.",
          "Using `GET /api/orders/9812/cancel` to cancel an order. Crawlers, browser prefetching and chat link previews issue GETs automatically — the order will cancel itself. Any state change belongs in POST/PATCH/DELETE.",
        ),
      ]),
      sec('status-codes', t('الـ Status codes', 'Status codes'), [
        table(
          [t('العيلة', 'Family'), t('المعنى', 'Meaning'), t('الأهم', 'Most important')],
          ['1xx', t('معلومة مؤقتة', 'Informational'), '`101 Switching Protocols` (WebSocket), `103 Early Hints`'],
          ['2xx', t('نجح', 'Success'), '`200 OK`, `201 Created`, `202 Accepted`, `204 No Content`, `206 Partial Content`'],
          ['3xx', t('روح حتة تانية', 'Redirection'), '`301`/`308` permanent, `302`/`307` temporary, `303 See Other`, `304 Not Modified`'],
          ['4xx', t('غلطة العميل', 'Client error'), '`400`, `401`, `403`, `404`, `405`, `409 Conflict`, `412`, `415`, `422`, `429 Too Many Requests`'],
          ['5xx', t('غلطة السيرفر', 'Server error'), '`500`, `502 Bad Gateway`, `503 Service Unavailable`, `504 Gateway Timeout`'],
        ),
        ul(
          ['**401 مقابل 403**: الـ `401` = "مش عارف إنت مين" (مفيش أو token غلط) ولازم يرجع معاه `WWW-Authenticate`. الـ `403` = "عارفك، بس مش مسموحلك".', '**401 vs 403**: `401` = "I do not know who you are" (missing or invalid credentials) and must include `WWW-Authenticate`. `403` = "I know you, but you are not allowed".'],
          ['**301/302 مقابل 308/307**: الـ 307 و 308 بيضمنوا إن الـ method والـ body ميتغيروش (POST يفضل POST). الـ 301/302 تاريخياً الـ browsers كانت بتحولهم لـ GET.', '**301/302 vs 308/307**: 307 and 308 guarantee that the method and body are preserved (POST stays POST). Historically browsers turned 301/302 into GET.'],
          ['**502 مقابل 504**: الاتنين من الـ proxy. الـ 502 = الـ upstream رد بحاجة بايظة أو قفل الاتصال. الـ 504 = الـ upstream مردش في الوقت.', '**502 vs 504**: both come from a proxy. 502 = the upstream returned garbage or dropped the connection. 504 = the upstream did not answer in time.'],
          ['**400 مقابل 422**: الـ 400 = الرسالة نفسها بايظة (JSON مش valid). الـ 422 = الشكل سليم بس البيانات مش منطقية (الإيميل فاضي).', '**400 vs 422**: 400 = the message itself is malformed (invalid JSON). 422 = well-formed but semantically invalid (email is empty).'],
        ),
      ]),
      sec('body-length', t('الـ Body: طوله وشكله', 'The body: length and framing'), [
        p(
          "الـ receiver لازم يعرف الـ body بيخلص فين. في HTTP/1.1 فيه طريقتين: `Content-Length: N` لو الحجم معروف مسبقاً، أو `Transfer-Encoding: chunked` لو السيرفر بيبعت وهو لسه بيولد البيانات (streaming) — كل chunk قبله حجمه بالـ hex، وchunk حجمه `0` معناه خلاص. في HTTP/2 و 3 مفيش chunked أصلاً؛ الـ DATA frames بتعمل نفس الوظيفة.",
          "The receiver must know where the body ends. HTTP/1.1 has two ways: `Content-Length: N` when the size is known up front, or `Transfer-Encoding: chunked` when the server streams data as it generates it — each chunk is prefixed by its size in hex, and a chunk of size `0` ends the body. HTTP/2 and 3 have no chunked encoding; DATA frames do that job.",
        ),
        code('http', `
          HTTP/1.1 200 OK
          Content-Type: text/plain
          Transfer-Encoding: chunked

          7
          Order #
          4
          9812
          0

        `, {
          notes: [[5, '`7` بالـ hex = 7 bytes جاية.', '`7` in hex = 7 bytes follow.'], [9, 'الـ chunk الأخير حجمه صفر.', 'The final zero-size chunk.']],
        }),
        warn(
          "لو الـ `Content-Length` والـ `Transfer-Encoding` الاتنين موجودين ومختلف الـ proxy والـ backend في فهمهم، ده بيعمل ثغرة اسمها **HTTP request smuggling**. السيرفرات الحديثة بترفض الرسائل الملتبسة دي.",
          "When `Content-Length` and `Transfer-Encoding` both appear and a proxy and backend interpret them differently, you get **HTTP request smuggling**. Modern servers reject such ambiguous messages.",
        ),
        best(
          "رجّع status code دقيق، `Content-Type` صح دايماً، و `Location` مع `201`. ولو الـ response كبير ومتولد تدريجياً (CSV export مثلاً) استخدم streaming بدل ما تحمله كله في الـ memory.",
          "Return precise status codes, always a correct `Content-Type`, and `Location` with `201`. For large, progressively generated responses (e.g. a CSV export), stream them instead of buffering everything in memory.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي جزء من الـ URL عمره ما بيوصل للسيرفر؟', 'Which part of a URL never reaches the server?'),
        options: [t('الـ query string', 'The query string'), t('الـ path', 'The path'), t('الـ fragment (#...)', 'The fragment (#...)'), t('الـ host', 'The host')],
        answer: 2,
        explanation: t('الـ fragment بيستخدمه الـ browser بس.', 'The fragment is used only by the browser.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي method idempotent لكن مش safe؟', 'Which method is idempotent but not safe?'),
        options: [t('GET', 'GET'), t('POST', 'POST'), t('PUT', 'PUT'), t('OPTIONS', 'OPTIONS')],
        answer: 2,
        explanation: t('الـ PUT بيغير الـ state (مش safe)، لكن تكراره بنفس الـ body بيدي نفس النتيجة.', 'PUT changes state (not safe), but repeating it with the same body yields the same state.'),
        difficulty: 'intermediate',
      },
      {
        q: t('المستخدم logged in بس بيحاول يفتح صفحة admin. الـ status الصح؟', 'A logged-in user tries to open an admin page. Correct status?'),
        options: [t('401', '401'), t('403', '403'), t('404', '404'), t('400', '400')],
        answer: 1,
        explanation: t('هو authenticated بس مش authorized.', 'They are authenticated but not authorized.'),
        difficulty: 'beginner',
      },
      {
        q: t('عايز redirect مؤقت وتضمن إن الـ POST يفضل POST:', 'You need a temporary redirect that keeps POST as POST:'),
        options: [t('301', '301'), t('302', '302'), t('307', '307'), t('303', '303')],
        answer: 2,
        explanation: t('الـ 307 temporary وبيحافظ على الـ method والـ body.', '307 is temporary and preserves method and body.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('ابعت request يدوي بـ netcat', 'Send a hand-written request with netcat'),
        difficulty: 'beginner',
        requirements: [
          t('شغّل سيرفر local (مثلاً `npx http-server -p 8080`) وابعتله GET بإيدك بـ `nc`', 'Run a local server (e.g. `npx http-server -p 8080`) and send it a GET by hand with `nc`'),
          t('جرب تشيل الـ `Host` header وشوف الرد', 'Try omitting the `Host` header and observe the response'),
        ],
        hints: [t('استخدم `printf` عشان تبعت `\\r\\n` صح.', 'Use `printf` to send proper `\\r\\n` line endings.')],
        expected: t('Response كامل بالـ headers؛ ومن غير Host أغلب السيرفرات بترد 400.', 'A full response with headers; without Host most servers answer 400.'),
        solution: {
          lang: 'bash',
          code: `printf 'GET / HTTP/1.1\\r\\nHost: localhost\\r\\nConnection: close\\r\\n\\r\\n' | nc localhost 8080
printf 'GET / HTTP/1.1\\r\\nConnection: close\\r\\n\\r\\n' | nc localhost 8080   # expect 400 Bad Request`,
        },
        explanation: t('الـ HTTP/1.1 مجرد نص؛ الـ `Host` إجباري حسب الـ spec.', 'HTTP/1.1 is just text; `Host` is mandatory per the spec.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين PUT و PATCH و POST؟', 'What is the difference between PUT, PATCH and POST?'),
        a: t(
          'الـ POST بيعمل resource جديد أو ينفذ action ومش idempotent (طلبين = أوردرين). الـ PUT بيستبدل الـ representation كله على URL معروف وهو idempotent. الـ PATCH بيعدل جزء ومش مضمون إنه idempotent (مثلاً `{"op":"increment"}`). عشان كده الـ retries الأوتوماتيك آمنة مع PUT/DELETE ومش آمنة مع POST إلا بـ Idempotency-Key.',
          'POST creates a new resource or runs an action and is not idempotent (two requests = two orders). PUT replaces the full representation at a known URL and is idempotent. PATCH partially updates and is not guaranteed idempotent (e.g. `{"op":"increment"}`). That is why automatic retries are safe with PUT/DELETE but not with POST unless you use an Idempotency-Key.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تخلي POST آمن للـ retry؟', 'How do you make a POST safe to retry?')],
      },
      {
        q: t('العميل بيقول إنه بياخد 502 أحياناً. تفكر في إيه؟', 'A client reports occasional 502s. What do you consider?'),
        a: t(
          'الـ 502 جاي من proxy/load balancer مش من الـ app. أبص على: الـ app بيقع أو بيعمل restart (deploy)؟ الـ keep-alive timeout بتاع الـ app أقل من بتاع الـ load balancer فالـ app بيقفل connection الـ LB لسه بيستخدمه (مشكلة مشهورة مع Node و AWS ALB — خلي timeout الـ app أكبر)؟ الـ response headers كبيرة زيادة عن buffer الـ proxy؟ أراجع logs الـ proxy مع الـ upstream.',
          '502 comes from a proxy/load balancer, not the app. I would check: is the app crashing or restarting (deploys)? Is the app\'s keep-alive timeout shorter than the load balancer\'s, so the app closes a connection the LB is still reusing (a classic Node + AWS ALB issue — make the app timeout longer)? Are response headers exceeding the proxy buffer? I would correlate proxy logs with upstream logs.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['http-headers-cookies', 'http-versions', 'backend-basics-http-essentials', 'api-design'],
    realWorld: [
      t('أي API بتصممه بيعتمد على اختيار الـ method والـ status صح — الـ clients والـ proxies والـ caches بيتصرفوا على أساسهم.', 'Every API you design depends on choosing methods and statuses correctly — clients, proxies and caches act on them.'),
      t('بوابات الدفع زي Stripe بتدعم `Idempotency-Key` header عشان تخلي POST آمن للـ retry.', 'Payment gateways like Stripe support an `Idempotency-Key` header to make POST safe to retry.'),
    ],
  },

  // ───────────────────────────── 6. Headers & cookies
  {
    id: 'http-headers-cookies',
    title: t('أهم الـ Headers والـ Cookies', 'Essential Headers and Cookies'),
    summary: t(
      'الـ headers اللي هتقابلها كل يوم (Content-Type و Authorization و Accept و User-Agent و Set-Cookie) وكل attribute في الـ cookies وإزاي يحميك.',
      'The headers you meet daily (Content-Type, Authorization, Accept, User-Agent, Set-Cookie) and every cookie attribute and how it protects you.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: t('بروتوكول HTTP', 'The HTTP Protocol'),
    prerequisites: ['http-message-anatomy'],
    objectives: [
      t('تستخدم Content-Type و Accept و Authorization صح', 'Use Content-Type, Accept and Authorization correctly'),
      t('تفهم إزاي الـ cookie بيتعمل وبيتبعت والـ scope بتاعه (Domain و Path)', 'Understand how cookies are set, sent and scoped (Domain and Path)'),
      t('تختار HttpOnly و Secure و SameSite و Max-Age والـ prefixes صح', 'Choose HttpOnly, Secure, SameSite, Max-Age and prefixes correctly'),
      t('تعرف الفرق بين same-site و same-origin', 'Know the difference between same-site and same-origin'),
    ],
    sections: [
      sec('common-headers', t('الـ Headers الأساسية', 'Core headers'), [
        table(
          ['Header', t('الاتجاه', 'Direction'), t('الوظيفة', 'Purpose'), t('مثال', 'Example')],
          ['Content-Type', t('الاتنين', 'Both'), t('نوع الـ body اللي معايا', 'Media type of the body I carry'), '`application/json; charset=utf-8`'],
          ['Accept', 'Request', t('أنا عايز أنهي أنواع', 'Media types I want back'), '`application/json, text/html;q=0.8`'],
          ['Authorization', 'Request', t('بيانات إثبات الهوية', 'Credentials'), '`Bearer <token>` / `Basic dXNlcjpwYXNz`'],
          ['User-Agent', 'Request', t('مين العميل', 'Who the client is'), '`Mozilla/5.0 ... Chrome/131`'],
          ['Cache-Control', t('الاتنين', 'Both'), t('قواعد الـ caching', 'Caching rules'), '`public, max-age=3600`'],
          ['ETag', 'Response', t('بصمة نسخة الـ resource', 'Version fingerprint'), '`"a1b2c3"`'],
          ['Set-Cookie', 'Response', t('خزّن cookie', 'Store a cookie'), '`sid=abc; HttpOnly; Secure`'],
          ['Cookie', 'Request', t('الـ cookies المتخزنة', 'Stored cookies'), '`sid=abc; theme=dark`'],
          ['Location', 'Response', t('الـ URL للـ redirect أو الـ resource الجديد', 'Redirect target or new resource URL'), '`/api/orders/9812`'],
          ['Origin', 'Request', t('الـ origin اللي الطلب جاي منه (للـ CORS والـ CSRF)', 'Requesting origin (for CORS and CSRF)'), '`https://shop.com`'],
        ),
        p(
          "الفرق المهم: `Content-Type` بيوصف **اللي أنا باعته**، و `Accept` بيوصف **اللي أنا عايزه**. لو بعت JSON من غير `Content-Type: application/json`، Express `express.json()` مش هيقرا الـ body وهتلاقي `req.body` فاضي، و Laravel مش هيعتبر الـ request JSON.",
          "The key distinction: `Content-Type` describes **what I am sending**, while `Accept` describes **what I want back**. Send JSON without `Content-Type: application/json` and Express's `express.json()` will skip the body (empty `req.body`), and Laravel will not treat the request as JSON.",
        ),
        mistake(
          "إنك تعتمد على `User-Agent` عشان تقرر features أو security. الـ header ده العميل بيكتبه وممكن يزوره بسطر واحد، والـ browsers بقت بتقلل المعلومات اللي فيه (UA reduction). استخدم feature detection.",
          "Relying on `User-Agent` for features or security decisions. Clients write this header and can forge it in one line, and browsers now reduce the information it contains (UA reduction). Use feature detection.",
        ),
      ]),
      sec('authorization', t('الـ Authorization header', 'The Authorization header'), [
        p(
          "الشكل العام `Authorization: <scheme> <credentials>`. الأشهر `Basic` (username:password متعملهم base64 — **مش تشفير**، لازم HTTPS) و `Bearer` (token زي JWT أو opaque token). لو السيرفر رفض لازم يرد `401` ومعاه `WWW-Authenticate: Bearer` عشان العميل يعرف الـ scheme المطلوب.",
          "The general form is `Authorization: <scheme> <credentials>`. The most common are `Basic` (base64-encoded username:password — **not encryption**, HTTPS is required) and `Bearer` (a token such as a JWT or an opaque token). When the server rejects it, it must answer `401` with `WWW-Authenticate: Bearer` so the client knows which scheme is required.",
        ),
        code('bash', `
          echo -n 'ahmed:s3cret' | base64
          curl -H "Authorization: Bearer $TOKEN" https://api.example.com/me
        `, { output: 'YWhtZWQ6czNjcmV0' }),
        info(
          "إمتى token في header وإمتى cookie؟ الـ cookie بيتبعت أوتوماتيك من الـ browser (مريح، بس محتاج حماية CSRF). الـ header لازم الـ JavaScript يحطه (يعني الـ token متاح للـ JS = عرضة للـ XSS). التفاصيل في موديول [[backend-basics]] و [[security]].",
          "When to use a header token vs a cookie? Cookies are sent automatically by the browser (convenient, but they need CSRF protection). A header must be attached by JavaScript (so the token is readable by JS = exposed to XSS). More in the [[backend-basics]] and [[security]] modules.",
        ),
      ]),
      sec('cookies-basics', t('الـ Cookies: إزاي بتشتغل', 'Cookies: how they work'), [
        p(
          "الـ HTTP stateless: كل request مستقل. الـ cookie هو الحل: السيرفر يبعت `Set-Cookie`، والـ browser يخزنه ويبعته تاني في header `Cookie` مع كل request مطابق للـ domain والـ path. زي تذكرة الجراج: بتاخدها أول مرة وتوريها كل مرة تدخل.",
          "HTTP is stateless: each request stands alone. Cookies fix that: the server sends `Set-Cookie`, the browser stores it and sends it back in a `Cookie` header on every matching request (by domain and path). Like a parking ticket: you get it once and show it every time you enter.",
        ),
        code('http', `
          HTTP/1.1 200 OK
          Set-Cookie: __Host-sid=8f3a91c2; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400
          Set-Cookie: theme=dark; Path=/; Max-Age=31536000; SameSite=Lax

          GET /dashboard HTTP/1.1
          Host: shop.example.com
          Cookie: __Host-sid=8f3a91c2; theme=dark
        `, {
          notes: [
            [2, 'كل cookie في `Set-Cookie` منفصل — مينفعش تجمعهم في سطر واحد.', 'Each cookie needs its own `Set-Cookie` line — they cannot be combined.'],
            [7, 'الـ browser بيبعت الاسم والقيمة بس — الـ attributes مش بترجع للسيرفر.', 'The browser sends only name=value — attributes never come back to the server.'],
          ],
        }),
      ]),
      sec('cookie-attributes', t('كل Attribute بيعمل إيه', 'What each attribute does'), [
        table(
          ['Attribute', t('الوظيفة', 'Effect'), t('بيحمي من', 'Protects against')],
          ['HttpOnly', t('الـ JavaScript (`document.cookie`) مش هيشوفه', 'Hidden from JavaScript (`document.cookie`)'), t('سرقة الـ session بـ XSS', 'Session theft via XSS')],
          ['Secure', t('يتبعت على HTTPS بس', 'Sent over HTTPS only'), t('التجسس على شبكة مفتوحة', 'Sniffing on open networks')],
          ['SameSite=Strict', t('مش بيتبعت خالص في أي request جاي من site تاني', 'Never sent on any cross-site request'), 'CSRF'],
          ['SameSite=Lax', t('بيتبعت في top-level navigation بـ GET بس من sites تانية (الافتراضي في Chrome)', 'Sent cross-site only on top-level GET navigations (Chrome default)'), t('أغلب الـ CSRF', 'Most CSRF')],
          ['SameSite=None', t('بيتبعت دايماً — لازم معاه `Secure`', 'Always sent — requires `Secure`'), t('ولا حاجة (للـ embeds والـ third-party)', 'Nothing (for embeds and third parties)')],
          ['Max-Age / Expires', t('عمر الـ cookie؛ من غيرهم = session cookie يتمسح لما الـ browser يقفل', 'Lifetime; without them it is a session cookie'), '—'],
          ['Domain', t('لو حطيته = الـ subdomains كمان تاخده. لو سبته = الـ host بالظبط بس', 'If set, subdomains receive it too; if omitted, exact host only'), t('سيبه فاضي أأمن', 'Omitting is safer')],
          ['Path', t('بيتبعت للـ paths اللي تحت ده بس (مش security boundary)', 'Sent only under this path (not a security boundary)'), '—'],
        ),
        p(
          "الـ **prefixes** بتجبر الـ browser يتأكد من الـ attributes: `__Secure-` لازم يكون `Secure`. و `__Host-` لازم `Secure` و `Path=/` ومن غير `Domain` — يعني محدش من subdomain تاني يقدر يكتب فوقه. ده أقوى اختيار للـ session cookie.",
          "**Cookie prefixes** make the browser enforce attributes: `__Secure-` must be `Secure`. `__Host-` must be `Secure`, `Path=/` and have no `Domain` — so no other subdomain can overwrite it. This is the strongest choice for a session cookie.",
        ),
        h('Same-site مقابل same-origin', 'Same-site vs same-origin'),
        p(
          "الـ **origin** = scheme + host + port بالظبط. الـ **site** = scheme + الـ registrable domain (eTLD+1). يعني `app.shop.com` و `api.shop.com` **cross-origin** (محتاجين CORS) لكن **same-site** (الـ SameSite cookies بتتبعت بينهم). خلي بالك من ده لأنه بيلخبط ناس كتير.",
          "An **origin** = exact scheme + host + port. A **site** = scheme + registrable domain (eTLD+1). So `app.shop.com` and `api.shop.com` are **cross-origin** (need CORS) but **same-site** (SameSite cookies flow between them). This trips up many developers.",
        ),
        diagram(t(`
          flowchart LR
            A["https://app.shop.com"] -- "cross-origin بس same-site: الـ cookies بتتبعت، CORS مطلوب" --> B["https://api.shop.com"]
            A -- "cross-site: SameSite=Lax يمنع الـ POST" --> C["https://evil.com"]
        `, `
          flowchart LR
            A["https://app.shop.com"] -- "cross-origin but same-site: cookies sent, CORS required" --> B["https://api.shop.com"]
            A -- "cross-site: SameSite=Lax blocks POST" --> C["https://evil.com"]
        `)),
      ]),
      sec('cookies-in-code', t('الـ Cookies في Express و Laravel', 'Cookies in Express and Laravel'), [
        code('javascript', `
          // Express
          res.cookie('__Host-sid', sessionId, {
            httpOnly: true,
            secure: true,
            sameSite: 'lax',
            path: '/',
            maxAge: 24 * 60 * 60 * 1000, // milliseconds in Express
          });
          res.clearCookie('__Host-sid', { path: '/', secure: true });
        `, {
          notes: [
            [7, 'خلي بالك: `maxAge` في Express بالـ milliseconds، لكن `Max-Age` في الـ header بالثواني.', 'Careful: Express `maxAge` is in milliseconds, while the `Max-Age` header is in seconds.'],
            [9, 'عشان تمسح cookie لازم نفس الـ path والـ domain اللي اتعمل بيهم.', 'To delete a cookie you must use the same path and domain it was set with.'],
          ],
        }),
        code('php', `
          // Laravel: config/session.php controls the session cookie
          // 'secure' => env('SESSION_SECURE_COOKIE', true), 'http_only' => true, 'same_site' => 'lax'

          return response()->json($data)->cookie(
              'theme', 'dark', 60 * 24 * 365, // minutes in Laravel
              '/', null, true, false, false, 'lax'
          );
        `, {
          notes: [[5, 'في Laravel المدة بالدقائق. وLaravel بيعمل encrypt للـ cookies افتراضياً.', 'Laravel takes minutes. It also encrypts cookies by default.']],
        }),
        mistake(
          "حط الـ JWT في `localStorage` \"عشان أسهل\". أي XSS (حتى من third-party script) يقدر يقراه ويبعته لبره. الـ HttpOnly cookie مش بيتقري من JS خالص.",
          "Storing the JWT in `localStorage` \"because it is easier\". Any XSS (even from a third-party script) can read and exfiltrate it. An HttpOnly cookie is unreadable from JS.",
        ),
        best(
          "الـ session cookie: `__Host-` prefix + `HttpOnly` + `Secure` + `SameSite=Lax` (أو Strict للـ admin) + أقل عمر معقول. وخلي الـ cookies صغيرة لأنها بتتبعت مع **كل** request حتى الصور.",
          "Session cookie: `__Host-` prefix + `HttpOnly` + `Secure` + `SameSite=Lax` (or Strict for admin panels) + the shortest reasonable lifetime. Keep cookies small, because they are sent with **every** request, images included.",
        ),
        version(
          "الـ third-party cookies: Safari و Firefox بيمنعوها افتراضياً، و Chrome بيديها للمستخدم يقرر. ميزة **CHIPS** (`Partitioned` attribute) بتسمح بـ cookie لـ embed مقسوم حسب الـ top-level site.",
          "Third-party cookies: Safari and Firefox block them by default, and Chrome leaves the choice to the user. **CHIPS** (the `Partitioned` attribute) allows an embed's cookie partitioned per top-level site.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الـ attribute اللي بيمنع `document.cookie` يقرا الـ cookie؟', 'Which attribute stops `document.cookie` from reading a cookie?'),
        options: [t('Secure', 'Secure'), t('HttpOnly', 'HttpOnly'), t('SameSite=Strict', 'SameSite=Strict'), t('Path=/', 'Path=/')],
        answer: 1,
        explanation: t('الـ HttpOnly بيخفيه عن الـ JavaScript.', 'HttpOnly hides it from JavaScript.'),
        difficulty: 'beginner',
      },
      {
        q: t('`app.shop.com` بيعمل fetch لـ `api.shop.com`. ده:', '`app.shop.com` fetches `api.shop.com`. This is:'),
        options: [t('same-origin و same-site', 'Same-origin and same-site'), t('cross-origin و same-site', 'Cross-origin and same-site'), t('cross-origin و cross-site', 'Cross-origin and cross-site'), t('same-origin و cross-site', 'Same-origin and cross-site')],
        answer: 1,
        explanation: t('الـ host مختلف (cross-origin) بس الـ eTLD+1 واحد `shop.com` (same-site).', 'Different host (cross-origin), same eTLD+1 `shop.com` (same-site).'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `SameSite=None` لازم معاه `Secure`؟', 'Why must `SameSite=None` be paired with `Secure`?'),
        options: [t('ده شرط الـ browsers الحديثة؛ من غيره الـ cookie بيترفض', 'Modern browsers require it; otherwise the cookie is rejected'), t('عشان الأداء', 'For performance'), t('مش لازم', 'It is not required'), t('عشان HttpOnly', 'Because of HttpOnly')],
        answer: 0,
        explanation: t('الـ cookie اللي بيتبعت cross-site لازم يكون على HTTPS بس.', 'A cookie sent cross-site must be HTTPS-only.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه اللي بيضمنه الـ `__Host-` prefix؟', 'What does the `__Host-` prefix guarantee?'),
        options: [t('إن الـ cookie مشفر', 'The cookie is encrypted'), t('Secure و Path=/ ومفيش Domain — فمفيش subdomain يقدر يكتب فوقه', 'Secure, Path=/ and no Domain — no subdomain can overwrite it'), t('إنه HttpOnly', 'It is HttpOnly'), t('إنه بيعيش للأبد', 'It never expires')],
        answer: 1,
        explanation: t('الـ prefix مش بيفرض HttpOnly؛ لازم تحطه بنفسك.', 'The prefix does not imply HttpOnly; add it yourself.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('اعمل session cookie آمن في Express', 'Set a secure session cookie in Express'),
        difficulty: 'intermediate',
        requirements: [
          t('route `POST /login` يعمل cookie اسمه `__Host-sid` بكل الـ attributes الآمنة وعمره ساعتين', 'A `POST /login` route setting a `__Host-sid` cookie with all secure attributes and a 2-hour lifetime'),
          t('route `POST /logout` يمسحه', 'A `POST /logout` route that clears it'),
          t('اتأكد بـ `curl -i` إن الـ `Set-Cookie` header صح', 'Verify the `Set-Cookie` header with `curl -i`'),
        ],
        solution: {
          lang: 'javascript',
          code: `import express from 'express';
import crypto from 'node:crypto';

const app = express();
const opts = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' };

app.post('/login', (req, res) => {
  const sid = crypto.randomBytes(32).toString('base64url');
  // store sid -> userId in Redis/DB here
  res.cookie('__Host-sid', sid, { ...opts, maxAge: 2 * 60 * 60 * 1000 });
  res.status(204).end();
});

app.post('/logout', (req, res) => {
  res.clearCookie('__Host-sid', opts);
  res.status(204).end();
});

app.listen(3000);`,
        },
        explanation: t('الـ session id عشوائي بـ 256 bit، والـ attributes بتحميه من XSS والتجسس والـ CSRF. على localhost الـ browsers بتعتبره secure context فالـ `Secure` شغال.', 'The session id is 256 random bits, and the attributes guard against XSS, sniffing and CSRF. Browsers treat localhost as a secure context, so `Secure` still works locally.'),
      },
    ],
    interview: [
      {
        q: t('اشرح SameSite بقيمه التلاتة وعلاقته بالـ CSRF.', 'Explain SameSite\'s three values and how it relates to CSRF.'),
        a: t(
          'الـ CSRF = موقع تاني بيخلي الـ browser يبعت request للموقع بتاعك ومعاه الـ cookies. الـ `Strict` مش بيبعت الـ cookie في أي request جاي من site تاني (حتى لو ضغطت لينك، هتفتح logged out). الـ `Lax` (الافتراضي) بيبعته في الـ top-level GET navigation بس، فـ form POST من موقع تاني مش هيبقى معاه cookie. الـ `None` بيبعته دايماً ولازم `Secure`. الـ SameSite دفاع قوي بس مش كامل (مثلاً subdomain مخترق same-site)، فلسه CSRF tokens أو فحص الـ `Origin` مفيدين.',
          'CSRF = another site makes the browser send a request to yours with your cookies attached. `Strict` never sends the cookie on any cross-site request (even clicking a link lands you logged out). `Lax` (the default) sends it only on top-level GET navigations, so a cross-site form POST arrives without the cookie. `None` always sends it and requires `Secure`. SameSite is a strong but incomplete defense (e.g. a compromised same-site subdomain), so CSRF tokens or `Origin` checks still help.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('ليه الـ Lax بيسمح بالـ GET؟', 'Why does Lax allow GET?')],
      },
      {
        q: t('تخزن الـ token فين في SPA: localStorage ولا cookie؟', 'Where should a SPA store its token: localStorage or a cookie?'),
        a: t(
          'الأفضل غالباً HttpOnly + Secure + SameSite cookie: الـ JS ميقدرش يقراه فالـ XSS ميسرقوش (ممكن يستخدمه وهو على الصفحة بس مش ياخده). التكلفة إنك محتاج حماية CSRF وإن الـ API يكون same-site أو تظبط CORS بـ credentials. الـ localStorage أسهل مع APIs على domains مختلفة بس أي XSS = token مسروق. نمط شائع: BFF (backend-for-frontend) يمسك الـ tokens ويدي الـ browser session cookie بس.',
          'Usually an HttpOnly + Secure + SameSite cookie: JS cannot read it, so XSS cannot exfiltrate it (it can still act while on the page, but cannot steal it). The cost is that you need CSRF protection and a same-site API or CORS configured with credentials. localStorage is easier across domains, but any XSS means a stolen token. A common pattern is a BFF (backend-for-frontend) that holds tokens and gives the browser only a session cookie.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['http-message-anatomy', 'http-cors', 'http-caching', 'security', 'backend-basics'],
    realWorld: [
      t('الـ session في Laravel و express-session معتمدين على cookie فيه session id بس، والبيانات نفسها في Redis أو الـ DB.', 'Laravel sessions and express-session rely on a cookie holding only a session id, with data stored in Redis or the DB.'),
      t('بانرات الـ cookie consent موجودة بسبب الـ tracking cookies، مش الـ session cookies الضرورية.', 'Cookie consent banners exist because of tracking cookies, not strictly necessary session cookies.'),
    ],
  },
];
