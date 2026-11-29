import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ───────────────────────────── 1. Network models
  {
    id: 'http-network-models',
    title: t('نماذج الشبكات: OSI و TCP/IP', 'Network Models: OSI and TCP/IP'),
    summary: t(
      'الطبقات اللي الـ request بتعدي عليها من الـ browser لحد السلك، وإزاي كل طبقة بتغلف اللي فوقها.',
      'The layers a request passes through from the browser down to the wire, and how each layer wraps the one above it.',
    ),
    difficulty: 'beginner',
    minutes: 15,
    group: t('أساسيات الشبكات', 'Networking Fundamentals'),
    prerequisites: ['web'],
    objectives: [
      t('تفرق بين نموذج OSI ونموذج TCP/IP وتعرف الطبقات المهمة للـ web developer', 'Distinguish the OSI model from the TCP/IP model and know which layers matter to a web developer'),
      t('تفهم الـ encapsulation: إزاي الـ HTTP بيتحط جوه TCP جوه IP جوه Ethernet', 'Understand encapsulation: how HTTP sits inside TCP inside IP inside Ethernet'),
      t('تعرف الفرق بين الـ IP address والـ port والـ socket', 'Know the difference between an IP address, a port and a socket'),
      t('تستخدم `dig` و `traceroute` و `ss` عشان تشوف الطبقات دي بعينك', 'Use `dig`, `traceroute` and `ss` to observe these layers yourself'),
    ],
    sections: [
      sec('what', t('ليه محتاجين "طبقات" أصلاً؟', 'Why do we need layers at all?'), [
        p(
          "بص، لما تكتب `fetch('/api/users')` إنت مش بتفكر في كابلات ولا Wi-Fi ولا راوترات. ده لأن الشبكة متقسمة **طبقات (layers)**، كل طبقة ليها شغلانة واحدة وبتعتمد على اللي تحتها من غير ما تعرف تفاصيله. الـ HTTP مش فارق معاه إنت على Wi-Fi ولا 5G، والـ TCP مش فارق معاه إنت بتبعت HTML ولا JSON.",
          "When you write `fetch('/api/users')` you do not think about cables, Wi-Fi or routers. That is because networking is split into **layers**: each layer has one job and relies on the layer below without knowing its details. HTTP does not care whether you are on Wi-Fi or 5G, and TCP does not care whether you are sending HTML or JSON.",
        ),
        p(
          "فكر فيها زي شحن طرد: إنت بتكتب الجواب (HTTP)، بتحطه في ظرف عليه رقم الشقة (TCP port)، الظرف بيتحط في كرتونة عليها عنوان المدينة (IP)، والكرتونة بتركب عربية شحن بتمشي في شارع معين (Ethernet/Wi-Fi). كل مرحلة بتضيف ورقة عنوان خاصة بيها ومش بتفتح اللي جوه.",
          "Think of it like shipping a parcel: you write the letter (HTTP), put it in an envelope with an apartment number (TCP port), the envelope goes into a box with a city address (IP), and the box rides a truck on a specific road (Ethernet/Wi-Fi). Every stage adds its own label and never opens what is inside.",
        ),
        table(
          [t('طبقة OSI', 'OSI layer'), t('طبقة TCP/IP', 'TCP/IP layer'), t('أمثلة بروتوكولات', 'Example protocols'), t('وحدة البيانات', 'Data unit'), t('العنوان المستخدم', 'Addressing')],
          ['7 Application / 6 Presentation / 5 Session', 'Application', 'HTTP, DNS, TLS*, SMTP, WebSocket', t('رسالة (message)', 'Message'), t('URL / اسم الدومين', 'URL / domain name')],
          ['4 Transport', 'Transport', 'TCP, UDP, QUIC*', t('Segment (TCP) / Datagram (UDP)', 'Segment (TCP) / Datagram (UDP)'), 'Port (443, 5432)'],
          ['3 Network', 'Internet', 'IPv4, IPv6, ICMP', 'Packet', 'IP address'],
          ['2 Data Link / 1 Physical', 'Link', 'Ethernet, Wi-Fi (802.11), fiber', 'Frame / bits', 'MAC address'],
        ),
        info(
          "الـ TLS والـ QUIC مش بيقعدوا بالظبط في طبقة واحدة. الـ TLS بيشتغل فوق الـ TCP وتحت الـ HTTP، والـ QUIC عبارة عن transport مبني فوق UDP وجواه TLS. عشان كده النموذج ده تبسيط مفيد، مش قانون.",
          "TLS and QUIC do not sit neatly in one layer. TLS runs above TCP and below HTTP, and QUIC is a transport built on top of UDP with TLS inside it. The model is a useful simplification, not a law.",
        ),
      ]),
      sec('encapsulation', t('الـ Encapsulation: الطرد جوه الطرد', 'Encapsulation: a parcel inside a parcel'), [
        p(
          "كل طبقة بتاخد البيانات من اللي فوقها وتعتبرها **payload**، وتحط قدامها **header** بتاعها. في ناحية الاستقبال بيحصل العكس (decapsulation): كل طبقة بتشيل الـ header بتاعها وتسلم الباقي للي فوقها.",
          "Each layer takes the data from the layer above as its **payload** and prepends its own **header**. On the receiving side the reverse happens (decapsulation): each layer strips its header and hands the rest upward.",
        ),
        diagram(`
          flowchart TB
            A["HTTP message: GET /api/users + headers"] --> B["TCP segment: src port 51544, dst port 443, seq, ack + HTTP bytes"]
            B --> C["IP packet: src 192.168.1.10, dst 104.18.2.3, TTL + TCP segment"]
            C --> D["Ethernet frame: src MAC, dst MAC of router + IP packet + checksum"]
            D --> E["Bits on the wire / radio"]
        `, t('كل طبقة بتلف اللي فوقها بـ header خاص بيها', 'Each layer wraps the one above with its own header')),
        p(
          "حاجة مهمة: الـ MAC address بيتغير في كل hop (كل راوتر بيعمل frame جديد للخطوة الجاية)، لكن الـ IP المصدر والوجهة بيفضلوا ثابتين طول الرحلة (إلا لو فيه NAT). والـ ports والـ HTTP محدش في النص بيبص عليهم أصلاً — غير الـ firewalls والـ proxies.",
          "Important detail: the MAC address changes on every hop (each router builds a fresh frame for the next link), but the source and destination IPs stay the same for the whole journey (unless NAT rewrites them). Ports and HTTP are not inspected by intermediate routers at all — only by firewalls and proxies.",
        ),
        h('حجم كل header', 'Header overhead'),
        table(
          [t('Header', 'Header'), t('الحجم التقريبي', 'Typical size'), t('ملاحظة', 'Note')],
          ['Ethernet', '14 B + 4 B FCS', t('الـ MTU العادي 1500 byte للـ payload', 'Typical MTU is 1500 bytes of payload')],
          ['IPv4', '20 B', t('IPv6 ثابت 40 B', 'IPv6 is a fixed 40 B')],
          ['TCP', '20–60 B', t('الـ options زي timestamps بتزوده', 'Options such as timestamps increase it')],
          ['UDP', '8 B', t('بسيط جداً — عشان كده QUIC اختاره', 'Tiny — one reason QUIC chose it')],
        ),
      ]),
      sec('addresses-ports', t('IP و Port و Socket', 'IP, port and socket'), [
        p(
          "الـ **IP address** بيوصلك للجهاز، والـ **port** بيوصلك للبرنامج اللي على الجهاز. السيرفر بتاعك اللي بيسمع على `0.0.0.0:3000` معناه: أي interface على الجهاز، البورت 3000. الـ ports من 0 لـ 1023 اسمها well-known (80 لـ HTTP و 443 لـ HTTPS و 22 لـ SSH و 5432 لـ PostgreSQL مش منهم بس مشهور).",
          "An **IP address** gets you to the machine; a **port** gets you to the program on that machine. A server listening on `0.0.0.0:3000` means any network interface, port 3000. Ports 0–1023 are well-known ports (80 for HTTP, 443 for HTTPS, 22 for SSH; PostgreSQL's 5432 is outside that range but equally famous).",
        ),
        p(
          "الـ **socket** هو طرف الاتصال. كل TCP connection بيتعرف بـ **4-tuple**: `(source IP, source port, destination IP, destination port)`. ده اللي بيخلي سيرفر واحد على port 443 يخدم آلاف العملاء في نفس الوقت: كل عميل عنده source port مختلف (ephemeral port بيختاره الـ OS، غالباً بين 32768 و 60999 على Linux).",
          "A **socket** is one endpoint of a connection. Every TCP connection is identified by a **4-tuple**: `(source IP, source port, destination IP, destination port)`. This is how one server on port 443 serves thousands of clients at once: each client uses a different source port (an ephemeral port chosen by the OS, usually 32768–60999 on Linux).",
        ),
        code('bash', `
          # Which processes are listening, and which connections are open?
          ss -tlnp                 # t=TCP l=listening n=numeric p=process
          ss -tn state established '( dport = :443 )'
        `, {
          notes: [
            [2, 'بيعرض كل البرامج اللي بتسمع على TCP ports.', 'Lists every program listening on a TCP port.'],
            [3, 'بيعرض الـ connections المفتوحة لأي سيرفر على 443 — كل سطر 4-tuple.', 'Shows open connections to any server on 443 — each line is a 4-tuple.'],
          ],
          output: `
            State   Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
            LISTEN  0      511          0.0.0.0:3000       0.0.0.0:*     users:(("node",pid=4121,fd=19))
            LISTEN  0      128          0.0.0.0:22         0.0.0.0:*     users:(("sshd",pid=812,fd=3))

            Recv-Q Send-Q   Local Address:Port    Peer Address:Port
            0      0       192.168.1.10:51544    104.18.2.3:443
            0      0       192.168.1.10:51552    142.250.74.36:443
          `,
        }),
        mistake(
          "سيرفر الـ dev بتاعك شغال على `127.0.0.1:3000` وبتحاول تفتحه من موبايلك على نفس الشبكة ومش راضي. السبب إن `127.0.0.1` (loopback) معناه الجهاز نفسه بس. لازم يسمع على `0.0.0.0` (مثلاً `vite --host`).",
          "Your dev server runs on `127.0.0.1:3000` and your phone on the same Wi-Fi cannot reach it. `127.0.0.1` (loopback) means this machine only. Bind to `0.0.0.0` instead (e.g. `vite --host`).",
        ),
      ]),
      sec('url-journey', t('رحلة الـ URL عبر الطبقات', 'A URL\'s journey through the layers'), [
        p(
          "زي ما شفنا في موديول [[web]]، لما تكتب `https://shop.example.com/cart` بيحصل الآتي بالترتيب — ولاحظ كل خطوة في أنهي طبقة:",
          "As covered in the [[web]] module, typing `https://shop.example.com/cart` triggers these steps in order — note which layer each step belongs to:",
        ),
        ol(
          ['**DNS (Application over UDP/53 أو DoH)**: الاسم بيتحول لـ IP.', '**DNS (application layer over UDP/53 or DoH)**: the name resolves to an IP.'],
          ['**TCP handshake (Transport)**: SYN / SYN-ACK / ACK — round trip كاملة قبل أي بيانات. التفاصيل في [[http-tcp-udp-handshake]].', '**TCP handshake (transport)**: SYN / SYN-ACK / ACK — one full round trip before any data. Details in [[http-tcp-udp-handshake]].'],
          ['**TLS handshake**: الاتفاق على مفاتيح التشفير والتأكد من الـ certificate — [[http-tls-certificates]].', '**TLS handshake**: agreeing on encryption keys and verifying the certificate — [[http-tls-certificates]].'],
          ['**HTTP request/response (Application)**: أخيراً `GET /cart` — [[http-message-anatomy]].', '**HTTP request/response (application)**: finally `GET /cart` — [[http-message-anatomy]].'],
        ),
        code('bash', `
          dig +short shop.example.com A        # Step 1: DNS
          traceroute -n 104.18.2.3             # Network layer: every router hop
          curl -sv -o /dev/null https://example.com 2>&1 | grep -E "^\\*|^>|^<" | head -12
        `, {
          notes: [
            [1, 'بيسأل الـ DNS resolver عن الـ A record (IPv4).', 'Asks the DNS resolver for the A record (IPv4).'],
            [2, 'كل سطر راوتر في السكة؛ بيستخدم TTL متزايد عشان كل راوتر يرد بـ ICMP "time exceeded".', 'Each line is a router on the path; it works by sending increasing TTLs so each router replies with ICMP "time exceeded".'],
            [3, 'الـ `*` سطور معلومات الاتصال (TCP/TLS)، `>` اللي اتبعت، `<` اللي رجع.', '`*` lines are connection info (TCP/TLS), `>` is what was sent, `<` is what came back.'],
          ],
          output: `
            104.18.2.3
             1  192.168.1.1   1.8 ms
             2  41.33.0.1     6.2 ms
             3  * * *
             4  104.18.2.3   14.9 ms
            *   Trying 93.184.215.14:443...
            * Connected to example.com (93.184.215.14) port 443
            * SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384
            > GET / HTTP/2
            > Host: example.com
            < HTTP/2 200
          `,
        }),
        tip(
          "النجوم `* * *` في traceroute مش معناها إن في مشكلة؛ ساعات الراوترات بتتجاهل ICMP عشان الأمان. المهم إن الـ packet بتوصل في الآخر.",
          "Asterisks `* * *` in traceroute do not necessarily mean a problem; many routers drop ICMP for security. What matters is that packets eventually reach the destination.",
        ),
      ]),
      sec('why-it-matters', t('ليه ده يهمك كـ web developer؟', 'Why this matters to a web developer'), [
        ul(
          ['**الـ latency بتيجي من الطبقات التحتانية**: كل handshake = round trip. ده اللي خلى HTTP/2 و HTTP/3 يتعملوا ([[http-versions]]).', '**Latency comes from lower layers**: each handshake is a round trip. That is what motivated HTTP/2 and HTTP/3 ([[http-versions]]).'],
          ['**الـ debugging**: "connection refused" (مفيش حد بيسمع على البورت — Transport) غير "timeout" (الـ packets مش واصلة — Network/firewall) غير 502 (الـ proxy وصل بس الـ upstream وقع — Application).', '**Debugging**: "connection refused" (nobody listening on the port — transport) is different from a "timeout" (packets not arriving — network/firewall), which differs from a 502 (the proxy connected but the upstream failed — application).'],
          ['**الـ load balancers**: L4 load balancer بيوزع على أساس IP/port بس، L7 بيقرأ الـ HTTP (path, headers, cookies). ده موضوع [[http-proxies-debugging]].', '**Load balancers**: an L4 balancer routes by IP/port only, an L7 balancer reads HTTP (path, headers, cookies). See [[http-proxies-debugging]].'],
          ['**الـ MTU**: لو response كبير، بيتقسم على packets كتير؛ ضياع packet واحدة بيأخر الباقي في TCP.', '**MTU**: a large response is split across many packets; losing one packet stalls the rest in TCP.'],
        ),
        table(
          [t('رسالة الخطأ', 'Error message'), t('الطبقة غالباً', 'Likely layer'), t('أول حاجة تتأكد منها', 'First thing to check')],
          ['ENOTFOUND / NXDOMAIN', 'DNS (Application)', t('اسم الدومين صح؟ `dig` بيرجع حاجة؟', 'Is the domain right? Does `dig` return anything?')],
          ['ECONNREFUSED', 'Transport', t('السيرفر شغال وبيسمع على البورت ده؟ `ss -tlnp`', 'Is the server running and listening on that port? `ss -tlnp`')],
          ['ETIMEDOUT', 'Network', t('firewall أو security group قافل البورت', 'A firewall or security group is blocking the port')],
          ['CERT_HAS_EXPIRED', 'TLS', t('تاريخ الـ certificate والـ chain', 'Certificate dates and chain')],
          ['502 / 504', 'Application (proxy)', t('الـ upstream وراء الـ reverse proxy', 'The upstream behind the reverse proxy')],
        ),
        best(
          "لما حاجة تقع، امشي من تحت لفوق: DNS → TCP connect → TLS → HTTP status → body. كل خطوة بتستبعد طبقة كاملة من الشك.",
          "When something breaks, go bottom-up: DNS → TCP connect → TLS → HTTP status → body. Each step rules out an entire layer.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الـ TCP port بيتحدد في أنهي طبقة في نموذج TCP/IP؟', 'In the TCP/IP model, which layer defines the TCP port?'),
        options: [t('Link', 'Link'), t('Internet', 'Internet'), t('Transport', 'Transport'), t('Application', 'Application')],
        answer: 2,
        explanation: t('الـ ports جزء من header الـ TCP/UDP، يعني طبقة الـ Transport.', 'Ports are part of the TCP/UDP header, i.e. the transport layer.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه اللي بيتغير في كل hop والـ packet ماشية على الإنترنت؟', 'What changes on every hop as a packet crosses the internet?'),
        options: [t('الـ destination IP', 'The destination IP'), t('الـ MAC addresses في الـ frame', 'The MAC addresses in the frame'), t('الـ HTTP headers', 'The HTTP headers'), t('الـ destination port', 'The destination port')],
        answer: 1,
        explanation: t('كل راوتر بيعمل frame جديد بـ MAC الخطوة الجاية؛ الـ IPs ثابتة (من غير NAT).', 'Each router builds a new frame with the next hop\'s MAC; IPs stay constant (absent NAT).'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي سيرفر واحد على port 443 بيفرق بين 1000 عميل؟', 'How does one server on port 443 tell 1,000 clients apart?'),
        options: [t('بالـ 4-tuple: IP وport المصدر والوجهة', 'By the 4-tuple: source and destination IP and port'), t('بالـ cookies', 'By cookies'), t('كل عميل بياخد port مختلف على السيرفر', 'Each client gets a different server port'), t('بالـ MAC address', 'By MAC address')],
        answer: 0,
        explanation: t('الـ OS بيميز كل connection بالـ 4-tuple؛ الـ source port بيختلف لكل اتصال.', 'The OS identifies each connection by its 4-tuple; the source port differs per connection.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`ECONNREFUSED` غالباً معناه إيه؟', 'What does `ECONNREFUSED` usually mean?'),
        options: [t('الدومين مش موجود', 'The domain does not exist'), t('الـ certificate منتهي', 'The certificate expired'), t('الجهاز وصل بس مفيش برنامج بيسمع على البورت', 'The host was reached but nothing listens on that port'), t('السيرفر رجع 500', 'The server returned 500')],
        answer: 2,
        explanation: t('الـ OS على السيرفر رد بـ RST لأن مفيش socket بيسمع.', 'The server OS replied with RST because no socket is listening.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('شرّح request حقيقي', 'Dissect a real request'),
        difficulty: 'beginner',
        requirements: [
          t('استخدم `dig` عشان تجيب IP دومين تختاره', 'Use `dig` to get the IP of a domain of your choice'),
          t('استخدم `curl -v` وحدد السطور اللي بتخص TCP و TLS و HTTP', 'Use `curl -v` and identify the lines belonging to TCP, TLS and HTTP'),
          t('أثناء ما الـ connection مفتوح، اعرض الـ 4-tuple بـ `ss`', 'While the connection is open, display its 4-tuple with `ss`'),
        ],
        hints: [t('استخدم `curl --limit-rate 1k` على ملف كبير عشان الاتصال يفضل مفتوح.', 'Use `curl --limit-rate 1k` on a large file to keep the connection open.')],
        expected: t('سطر `Connected to` (TCP)، سطر `SSL connection using` (TLS)، سطور `>` و `<` (HTTP)، وسطر في `ss` فيه port محلي عالي و 443.', 'A `Connected to` line (TCP), an `SSL connection using` line (TLS), `>` and `<` lines (HTTP), and an `ss` row with a high local port and 443.'),
        solution: {
          lang: 'bash',
          code: `dig +short example.com A
curl -v -o /dev/null https://example.com 2>&1 | grep -E "Connected|SSL connection|^> GET|^< HTTP"
# terminal 2, while a slow download runs:
curl --limit-rate 1k -o /dev/null https://speed.hetzner.de/100MB.bin &
ss -tn state established '( dport = :443 )'`,
        },
        explanation: t(
          'كل أداة بتوريك طبقة: `dig` الـ DNS، سطر Connected الـ TCP، سطر SSL الـ TLS، و `>`/`<` الـ HTTP. الـ `ss` بيثبت إن الاتصال متعرف بالـ 4-tuple.',
          'Each tool exposes a layer: `dig` for DNS, the Connected line for TCP, the SSL line for TLS, and `>`/`<` for HTTP. `ss` proves the connection is identified by its 4-tuple.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ encapsulation لما browser يبعت HTTPS request.', 'Explain encapsulation when a browser sends an HTTPS request.'),
        a: t(
          'الـ HTTP message بيتشفر جوه TLS records، اللي بيتحطوا في TCP segments (فيها ports و sequence numbers)، اللي بيتحطوا في IP packets (فيها IPs و TTL)، اللي بيتحطوا في Ethernet/Wi-Fi frames (فيها MACs). كل طبقة بتشيل الـ header بتاعها عند الاستقبال.',
          'The HTTP message is encrypted into TLS records, carried in TCP segments (ports, sequence numbers), inside IP packets (IPs, TTL), inside Ethernet/Wi-Fi frames (MACs). On receipt each layer strips its own header.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه اللي بيشوفه راوتر في النص؟', 'What can a router in the middle see?'), t('فين الـ SNI في الصورة دي؟', 'Where does SNI fit in this picture?')],
        mistakes: [t('القول إن الراوترات بتقرا الـ URL', 'Claiming routers read the URL'), t('خلط الـ port بالـ IP', 'Confusing ports with IPs')],
      },
      {
        q: t('إيه الفرق بين L4 و L7 load balancer؟', 'What is the difference between an L4 and an L7 load balancer?'),
        a: t(
          'الـ L4 بيوزع على أساس IP/port ومش بيفك الـ TLS — أسرع بس أعمى عن المحتوى. الـ L7 بيعمل TLS termination ويقرأ الـ HTTP فيقدر يوجه حسب الـ path أو الـ header أو الـ cookie، ويعمل caching و compression، بتكلفة CPU أعلى.',
          'L4 routes by IP/port and does not terminate TLS — fast but blind to content. L7 terminates TLS and parses HTTP, so it can route by path, header or cookie and can cache or compress, at a higher CPU cost.',
        ),
        level: 'mid',
        kind: 'system-design',
        followUps: [t('إمتى تختار L4؟', 'When would you choose L4?')],
        mistakes: [t('نسيان إن L7 لازم يفك التشفير', 'Forgetting L7 must decrypt traffic')],
      },
    ],
    related: ['http-tcp-udp-handshake', 'http-tls-certificates', 'web', 'http-proxies-debugging'],
    realWorld: [
      t('تشخيص إن الـ API مش بيرد: DNS ولا firewall ولا السيرفر واقع', 'Diagnosing an unreachable API: DNS, firewall, or a crashed server'),
      t('ضبط security groups في AWS بالـ ports الصح', 'Configuring AWS security groups with the right ports'),
      t('اختيار L4 (NLB) أو L7 (ALB) load balancer', 'Choosing an L4 (NLB) or L7 (ALB) load balancer'),
    ],
  },

  // ───────────────────────────── 2. TCP vs UDP + handshake
  {
    id: 'http-tcp-udp-handshake',
    title: t('TCP و UDP والـ 3-Way Handshake', 'TCP vs UDP and the 3-Way Handshake'),
    summary: t(
      'إزاي TCP بيضمن وصول البيانات بالترتيب، وتمن ده في الـ latency، وإمتى UDP أحسن.',
      'How TCP guarantees ordered delivery, what that costs in latency, and when UDP is the better choice.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: t('أساسيات الشبكات', 'Networking Fundamentals'),
    prerequisites: ['http-network-models'],
    objectives: [
      t('تقارن TCP و UDP من حيث الـ reliability والـ ordering والـ overhead', 'Compare TCP and UDP on reliability, ordering and overhead'),
      t('ترسم الـ 3-way handshake والـ teardown بالـ sequence numbers', 'Draw the 3-way handshake and teardown with sequence numbers'),
      t('تحسب تكلفة الـ handshakes بالـ RTT وتفهم الـ slow start', 'Compute handshake cost in RTTs and understand slow start'),
      t('تشرح الـ head-of-line blocking على مستوى TCP', 'Explain head-of-line blocking at the TCP level'),
    ],
    sections: [
      sec('compare', t('TCP vs UDP', 'TCP vs UDP'), [
        p(
          "الـ IP لوحده \"best effort\": الـ packets ممكن تضيع، تتكرر، أو توصل بترتيب غلط. الـ **TCP** بيبني فوقه stream موثوق ومرتب: كل byte ليه sequence number، والمستقبل بيرد بـ ACK، واللي يضيع بيتبعت تاني. الـ **UDP** بيدي البرنامج الـ datagram زي ما هي من غير أي ضمانات — ومن غير أي تأخير.",
          "IP on its own is \"best effort\": packets may be lost, duplicated or reordered. **TCP** builds a reliable, ordered byte stream on top: every byte has a sequence number, the receiver acknowledges with ACKs, and lost data is retransmitted. **UDP** hands datagrams to the application as-is, with no guarantees — and no delay.",
        ),
        p(
          "تشبيه: TCP زي مكالمة تليفون — لازم الطرف التاني يرد الأول (\"ألو؟ أيوه سامعك\")، وبعدين الكلام ماشي بالترتيب ولو حاجة اتقطعت بتقول \"معلش عيد\". UDP زي إنك ترمي جوابات في صندوق البوستة: أسرع بس مش متأكد وصلت ولا لأ ولا بأي ترتيب.",
          "Analogy: TCP is a phone call — the other side must answer first (\"hello? yes I hear you\"), then speech flows in order and you ask \"sorry, say that again\" when something drops. UDP is dropping letters in a mailbox: faster, but you do not know whether or in what order they arrive.",
        ),
        table(
          [t('الخاصية', 'Property'), 'TCP', 'UDP'],
          [t('الاتصال', 'Connection'), t('connection-oriented (handshake)', 'Connection-oriented (handshake)'), t('connectionless', 'Connectionless')],
          [t('الاعتمادية', 'Reliability'), t('ACKs + إعادة إرسال', 'ACKs + retransmission'), t('مفيش', 'None')],
          [t('الترتيب', 'Ordering'), t('مضمون (byte stream)', 'Guaranteed (byte stream)'), t('مش مضمون (رسائل منفصلة)', 'Not guaranteed (discrete messages)')],
          [t('التحكم في السرعة', 'Flow / congestion control'), t('أيوه (receive window, cwnd)', 'Yes (receive window, cwnd)'), t('لأ — البرنامج مسؤول', 'No — the application is responsible')],
          [t('حجم الـ header', 'Header size'), '20–60 B', '8 B'],
          [t('أمثلة', 'Examples'), 'HTTP/1.1, HTTP/2, SSH, PostgreSQL, SMTP', 'DNS, VoIP, games, video calls, QUIC (HTTP/3)'],
        ),
      ]),
      sec('handshake', t('الـ 3-Way Handshake خطوة بخطوة', 'The 3-way handshake step by step'), [
        p(
          "قبل ما أي byte من الـ HTTP يتبعت، الطرفين لازم يتفقوا على **Initial Sequence Numbers (ISN)** — أرقام عشوائية عشان محدش يقدر يخمنها ويحقن packets مزيفة، وعشان packets قديمة من اتصال سابق ماتتلخبطش مع الجديد.",
          "Before a single HTTP byte is sent, both sides must agree on **Initial Sequence Numbers (ISNs)** — random values so attackers cannot guess them and inject forged segments, and so stale segments from an old connection are not confused with the new one.",
        ),
        diagram(`
          sequenceDiagram
            participant C as Client
            participant S as Server
            Note over C,S: Server is in LISTEN state
            C->>S: SYN seq=1000
            Note right of C: SYN_SENT
            S->>C: SYN-ACK seq=5000 ack=1001
            Note left of S: SYN_RECEIVED
            C->>S: ACK seq=1001 ack=5001
            Note over C,S: ESTABLISHED - data can flow
            C->>S: GET /index.html seq=1001 len=78
            S->>C: ACK ack=1079 + HTTP 200 data
        `, t('الـ SYN بيستهلك sequence number واحد، عشان كده الـ ack = seq + 1', 'A SYN consumes one sequence number, hence ack = seq + 1')),
        ol(
          ['**SYN**: العميل بيقول "عايز أفتح اتصال، رقمي بيبدأ من 1000". وبيبعت options زي MSS و window scale.', '**SYN**: the client says "I want to connect; my sequence starts at 1000", plus options such as MSS and window scale.'],
          ['**SYN-ACK**: السيرفر بيقول "استلمت لحد 1000، ابعتلي 1001 بعد كده، ورقمي أنا 5000".', '**SYN-ACK**: the server says "got everything up to 1000, send 1001 next; my sequence starts at 5000".'],
          ['**ACK**: العميل بيأكد استلام رقم السيرفر. من هنا الاتصال ESTABLISHED. (العميل ممكن يحط بيانات مع الـ ACK ده.)', '**ACK**: the client acknowledges the server\'s number. The connection is now ESTABLISHED. (The client may piggyback data on this ACK.)'],
        ),
        code('bash', `
          sudo tcpdump -i any -nn 'tcp port 443 and host 93.184.215.14' -c 3
        `, {
          notes: [[1, 'بيلقط أول 3 packets: هي بالظبط الـ handshake. `-nn` بيمنع تحويل الـ IPs والـ ports لأسماء.', 'Captures the first 3 packets: exactly the handshake. `-nn` disables name/port resolution.']],
          output: `
            10:02:11.101 IP 192.168.1.10.51544 > 93.184.215.14.443: Flags [S], seq 1840512, win 64240, options [mss 1460,sackOK,TS,wscale 7], length 0
            10:02:11.148 IP 93.184.215.14.443 > 192.168.1.10.51544: Flags [S.], seq 309871, ack 1840513, win 65535, options [mss 1400,sackOK,wscale 9], length 0
            10:02:11.148 IP 192.168.1.10.51544 > 93.184.215.14.443: Flags [.], ack 309872, win 502, length 0
          `,
        }),
        info(
          "في tcpdump: `[S]` = SYN، `[S.]` = SYN+ACK، `[.]` = ACK، `[P.]` = PUSH+ACK (بيانات)، `[F.]` = FIN، `[R]` = RST. لاحظ إن الفرق في الوقت بين أول سطرين (47ms) هو الـ RTT تقريباً.",
          "In tcpdump: `[S]` = SYN, `[S.]` = SYN+ACK, `[.]` = ACK, `[P.]` = PUSH+ACK (data), `[F.]` = FIN, `[R]` = RST. The time gap between the first two lines (47 ms) is roughly the RTT.",
        ),
      ]),
      sec('teardown', t('قفل الاتصال و TIME_WAIT', 'Closing the connection and TIME_WAIT'), [
        p(
          "القفل بيحصل في الاتجاهين كل واحد لوحده (TCP full-duplex): الطرف اللي بيقفل الأول بيبعت `FIN`، التاني يرد `ACK`، ولما يخلص هو كمان يبعت `FIN` والأول يرد `ACK`. الطرف اللي بدأ القفل بيدخل حالة **TIME_WAIT** لمدة 2×MSL (على Linux 60 ثانية) عشان لو آخر ACK ضاع يقدر يرد تاني، وعشان packets متأخرة ماتدخلش في اتصال جديد بنفس الـ 4-tuple.",
          "Closing happens independently in each direction (TCP is full-duplex): the side closing first sends `FIN`, the peer replies `ACK`, and when it is done it sends its own `FIN`, acknowledged by the first side. The side that initiated the close enters **TIME_WAIT** for 2×MSL (60 seconds on Linux) so it can re-acknowledge if the last ACK is lost and so delayed segments do not leak into a new connection with the same 4-tuple.",
        ),
        p(
          "الـ `RST` بقى قفل فوري وعنيف: \"الاتصال ده مش موجود\" — بيحصل لما تكلم port مفيش حد بيسمع عليه (ECONNREFUSED) أو لما البرنامج يقع والـ socket فيه بيانات مقريتش.",
          "`RST` is an immediate, abortive close: \"this connection does not exist\" — sent when you contact a port nobody listens on (ECONNREFUSED) or when a process dies with unread data in the socket.",
        ),
        mistake(
          "سكريبت بيعمل آلاف الـ requests لسيرفر وكل مرة بيفتح connection جديد. النتيجة: آلاف الـ sockets في TIME_WAIT وبتخلص الـ ephemeral ports وتظهر أخطاء `EADDRNOTAVAIL`. الحل: connection reuse (keep-alive agent أو pool).",
          "A script fires thousands of requests, opening a new connection each time. Result: thousands of sockets in TIME_WAIT, ephemeral ports run out, and `EADDRNOTAVAIL` errors appear. Fix: reuse connections (a keep-alive agent or pool).",
        ),
        code('javascript', `
          // Node.js 19+ enables keep-alive on the global agent by default.
          // For explicit control (e.g. calling an internal API at high volume):
          import { Agent, request } from 'undici';

          const agent = new Agent({ keepAliveTimeout: 10_000, connections: 50 });

          for (let i = 0; i < 1000; i++) {
            const res = await request('http://inventory.internal/items/' + i, { dispatcher: agent });
            await res.body.json();
          }
        `, {
          notes: [
            [5, 'pool فيه 50 connection بالكتير، كل واحد بيفضل مفتوح 10 ثواني بعد آخر استخدام.', 'A pool of at most 50 connections, each kept open 10 s after last use.'],
            [9, 'لازم تقرا الـ body للآخر عشان الـ connection يرجع للـ pool.', 'You must consume the body so the connection returns to the pool.'],
          ],
        }),
      ]),
      sec('latency', t('تمن الـ handshake: حسبة الـ RTT', 'The cost of handshakes: RTT math'), [
        p(
          "الـ **RTT (Round-Trip Time)** هو الوقت اللي packet تروح وتيجي فيه. من القاهرة لسيرفر في فرانكفورت تقريباً 60–80ms، ولأمريكا 150ms+. سرعة الضوء في الفايبر حوالي 200,000 كم/ث، فمفيش bandwidth في الدنيا هيقلل الـ RTT — الحل الوحيد إنك تقلل عدد الـ round trips أو تقرب السيرفر (CDN).",
          "**RTT (Round-Trip Time)** is the time for a packet to go and come back. Cairo to Frankfurt is roughly 60–80 ms; to the US 150 ms+. Light in fiber travels about 200,000 km/s, so no amount of bandwidth reduces RTT — the only fixes are fewer round trips or a closer server (CDN).",
        ),
        table(
          [t('الخطوة', 'Step'), t('round trips', 'Round trips'), t('بـ RTT = 100ms', 'At RTT = 100 ms')],
          ['DNS (uncached)', '1', '100 ms'],
          ['TCP handshake', '1', '100 ms'],
          ['TLS 1.3 handshake', '1', '100 ms'],
          [t('HTTP request → أول byte', 'HTTP request → first byte'), '1', '100 ms + server time'],
          [t('الإجمالي قبل أول byte', 'Total before first byte'), '4', t('~400 ms + وقت السيرفر', '~400 ms + server time')],
        ),
        h('الـ Slow Start', 'Slow start'),
        p(
          "حتى بعد الـ handshake، TCP مش بيبعت بأقصى سرعة فوراً. بيبدأ بـ **congestion window (cwnd)** صغير — 10 segments (~14KB) في الأنظمة الحديثة (RFC 6928) — وبيضاعفه مع كل round trip ناجح. يعني ملف 100KB على اتصال جديد محتاج حوالي 3–4 round trips مش واحد. عشان كده بنقول خلي الـ critical HTML/CSS أول 14KB.",
          "Even after the handshake, TCP does not send at full speed. It starts with a small **congestion window (cwnd)** — 10 segments (~14 KB) on modern systems (RFC 6928) — and doubles it every successful round trip. A 100 KB file on a fresh connection needs about 3–4 round trips, not one. Hence the advice to fit critical HTML/CSS in the first ~14 KB.",
        ),
        diagram(`
          xychart-beta
            title "TCP slow start: cwnd per round trip (KB)"
            x-axis ["RTT 1", "RTT 2", "RTT 3", "RTT 4", "RTT 5"]
            y-axis "KB" 0 --> 240
            bar [14, 28, 56, 112, 224]
        `, t('الـ cwnd بيتضاعف لحد ما يحصل loss أو يوصل للـ threshold', 'cwnd doubles until loss occurs or the threshold is reached')),
        best(
          "عشان كده الـ connection reuse (keep-alive، HTTP/2) مهم جداً: الاتصال الدافي عنده cwnd كبير بالفعل ومش محتاج handshake.",
          "This is why connection reuse (keep-alive, HTTP/2) matters so much: a warm connection already has a large cwnd and needs no handshake.",
        ),
      ]),
      sec('hol', t('الـ Head-of-Line Blocking في TCP', 'Head-of-line blocking in TCP'), [
        p(
          "الـ TCP بيوعد إن البيانات توصل للبرنامج **بالترتيب**. لو segment رقم 3 ضاع و 4 و 5 و 6 وصلوا، الـ kernel بيحتفظ بيهم ومش بيسلمهم للبرنامج لحد ما 3 يتبعت تاني (على الأقل RTT إضافي). ده اسمه head-of-line blocking. مع HTTP/2 الموضوع أسوأ: كل الـ streams على connection واحد، فـ packet واحدة ضايعة بتوقف **كل** الـ requests — وده بالظبط اللي HTTP/3 حله بالـ QUIC فوق UDP ([[http-versions]]).",
          "TCP promises **in-order** delivery to the application. If segment 3 is lost while 4, 5 and 6 arrive, the kernel buffers them and withholds them from the application until 3 is retransmitted (at least one extra RTT). This is head-of-line blocking. With HTTP/2 it is worse: all streams share one connection, so a single lost packet stalls **every** request — exactly what HTTP/3 solves by running QUIC over UDP ([[http-versions]]).",
        ),
        diagram(`
          flowchart LR
            S1["seg 1 OK"] --> S2["seg 2 OK"] --> S3["seg 3 LOST"] --> S4["seg 4 buffered"] --> S5["seg 5 buffered"]
            S3 -. "retransmit after ~1 RTT" .-> APP["App receives 3,4,5 together"]
        `),
        h('إمتى تختار UDP؟', 'When to choose UDP'),
        ul(
          ['البيانات القديمة ملهاش لازمة: مكان اللاعب في game أو frame صوت في مكالمة — أحسن تتجاهله من إنك تستناه.', 'Stale data is worthless: a player position in a game or an audio frame in a call — better to skip it than wait.'],
          ['request/response صغير جداً زي DNS: handshake كامل هيضاعف الوقت.', 'Tiny request/response such as DNS: a full handshake would double the time.'],
          ['عايز تبني بروتوكولك الخاص بالـ reliability اللي تناسبك — زي QUIC.', 'You want your own reliability semantics on top — like QUIC.'],
        ),
        warn(
          "UDP مش معناه \"أسرع دايماً\". لو محتاج reliability وهتبنيها بنفسك غالباً هتعمل TCP أوحش. استخدم بروتوكول جاهز (QUIC، WebRTC) بدل ما تخترع.",
          "UDP is not automatically \"faster\". If you need reliability and build it yourself you will most likely produce a worse TCP. Use an existing protocol (QUIC, WebRTC) instead of reinventing it.",
        ),
        tip(
          "الـ Nagle's algorithm بيجمع الكتابات الصغيرة في segment واحد عشان يقلل الـ overhead، بس ممكن يأخر الرسائل الصغيرة التفاعلية. Node بيقفله افتراضياً للـ HTTP (`socket.setNoDelay(true)`)، ولو بتكتب بروتوكول real-time على `net` خليك فاكر الإعداد ده.",
          "Nagle's algorithm coalesces small writes into one segment to reduce overhead, but it can delay small interactive messages. Node's HTTP server disables it (`socket.setNoDelay(true)`); if you write a real-time protocol on raw `net` sockets, remember this setting.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('في الـ SYN-ACK، لو الـ SYN بتاع العميل كان seq=7000، الـ ack هيبقى كام؟', 'In the SYN-ACK, if the client SYN had seq=7000, what is the ack number?'),
        options: [t('7000', '7000'), t('7001', '7001'), t('0', '0'), t('رقم عشوائي', 'A random number')],
        answer: 1,
        explanation: t('الـ SYN بيستهلك رقم واحد؛ الـ ack هو الرقم الجاي المتوقع: 7001.', 'A SYN consumes one sequence number; ack is the next expected number: 7001.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه زيادة الـ bandwidth مش بتقلل وقت الـ handshake؟', 'Why does more bandwidth not shorten the handshake?'),
        options: [t('لأن الـ handshake محدود بالـ RTT (المسافة وسرعة الضوء) مش بالـ bandwidth', 'Because the handshake is bounded by RTT (distance, speed of light), not bandwidth'), t('لأن TCP بيتجاهل الـ bandwidth', 'Because TCP ignores bandwidth'), t('لأن الـ handshake مشفر', 'Because the handshake is encrypted'), t('بتقلله فعلاً', 'It actually does')],
        answer: 0,
        explanation: t('الـ handshake packets صغيرة جداً؛ الوقت كله انتظار رحلة الذهاب والعودة.', 'Handshake packets are tiny; the time is all spent waiting for the round trip.'),
        difficulty: 'beginner',
      },
      {
        q: t('مين بيدخل حالة TIME_WAIT؟', 'Which side enters TIME_WAIT?'),
        options: [t('السيرفر دايماً', 'Always the server'), t('العميل دايماً', 'Always the client'), t('الطرف اللي بدأ القفل (بعت أول FIN)', 'The side that initiated the close (sent the first FIN)'), t('الاتنين', 'Both')],
        answer: 2,
        explanation: t('الـ active closer هو اللي بيستنى 2×MSL.', 'The active closer is the one waiting 2×MSL.'),
        difficulty: 'advanced',
      },
      {
        q: t('أنهي بروتوكول مبني فوق UDP؟', 'Which protocol is built on UDP?'),
        options: [t('HTTP/2', 'HTTP/2'), t('SSH', 'SSH'), t('QUIC', 'QUIC'), t('SMTP', 'SMTP')],
        answer: 2,
        explanation: t('الـ QUIC (أساس HTTP/3) بيعمل الـ reliability بنفسه فوق UDP.', 'QUIC (the basis of HTTP/3) implements reliability itself over UDP.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('احسب الـ TTFB على اتصال جديد', 'Compute TTFB on a cold connection'),
        difficulty: 'intermediate',
        requirements: [
          t('افترض RTT = 120ms، DNS مش cached، TLS 1.3، والسيرفر بياخد 30ms', 'Assume RTT = 120 ms, uncached DNS, TLS 1.3, and 30 ms server processing'),
          t('احسب الوقت لحد أول byte، وبعدين لنفس الطلب على connection معمول له reuse', 'Compute time to first byte, then for the same request on a reused connection'),
          t('تحقق عملياً بـ `curl -w`', 'Verify empirically with `curl -w`'),
        ],
        hints: [t('على الـ connection المعاد استخدامه مفيش DNS ولا TCP ولا TLS.', 'A reused connection has no DNS, TCP or TLS cost.')],
        expected: t('بارد: 4×120 + 30 = 510ms. دافي: 120 + 30 = 150ms.', 'Cold: 4×120 + 30 = 510 ms. Warm: 120 + 30 = 150 ms.'),
        solution: {
          lang: 'bash',
          code: `curl -o /dev/null -s -w "dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer}\\n" https://example.com
# Two URLs in one curl invocation reuse the connection:
curl -o /dev/null -o /dev/null -s -w "ttfb=%{time_starttransfer}\\n" https://example.com/ https://example.com/`,
        },
        explanation: t(
          'الـ round trips هي اللي بتحكم. الـ reuse بيوفر 3 من 4 round trips — وده السبب إن keep-alive و HTTP/2 بيفرقوا جداً على الموبايل.',
          'Round trips dominate. Reuse saves 3 of 4 round trips — which is why keep-alive and HTTP/2 matter so much on mobile networks.',
        ),
      },
    ],
    interview: [
      {
        q: t('ليه الـ TCP handshake تلات خطوات مش اتنين؟', 'Why is the TCP handshake three steps rather than two?'),
        a: t(
          'كل طرف لازم يبعت الـ ISN بتاعه **ويتأكد إن التاني استلمه**. الـ SYN بيبعت رقم العميل، الـ SYN-ACK بيأكده ويبعت رقم السيرفر، والـ ACK الأخير بيأكد رقم السيرفر. باتنين بس، السيرفر مش هيعرف إن العميل استلم رقمه، وكمان SYN قديم متأخر ممكن يفتح اتصال وهمي.',
          'Each side must send its ISN **and confirm the other received it**. SYN carries the client ISN, SYN-ACK acknowledges it and carries the server ISN, and the final ACK acknowledges the server ISN. With two steps the server would not know the client received its number, and a delayed old SYN could open a phantom connection.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه هو SYN flood وإزاي SYN cookies بتحميك؟', 'What is a SYN flood and how do SYN cookies help?')],
        mistakes: [t('القول إن الخطوة التالتة "للتأكيد بس" من غير ذكر الـ sequence numbers', 'Saying the third step is "just a confirmation" without mentioning sequence numbers')],
      },
      {
        q: t('API بيرجع responses بطيئة بشكل متقطع وعشوائي على شبكة موبايل. إزاي تفكر فيها من ناحية الـ transport؟', 'An API is intermittently slow on mobile networks. How do you reason about it at the transport layer?'),
        a: t(
          'شبكات الموبايل فيها packet loss و RTT عالي. مع TCP، أي loss بيعمل HOL blocking وبيقلل الـ cwnd للنص. أبص على: هل فيه connection reuse؟ هل HTTP/2 بيخلي loss واحد يوقف كل الـ streams؟ تجربة HTTP/3 (QUIC) اللي loss recovery بتاعه per-stream ومعاه connection migration لما الموبايل يغير الشبكة. وأقلل حجم الـ responses وأقرب السيرفر بـ CDN.',
          'Mobile networks have loss and high RTT. With TCP, any loss causes HOL blocking and halves cwnd. I would check: is there connection reuse? Is HTTP/2 letting one loss stall every stream? Try HTTP/3 (QUIC), whose loss recovery is per-stream and which supports connection migration when the device switches networks. Also shrink responses and move the server closer via a CDN.',
        ),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('إزاي تقيس الـ retransmissions على السيرفر؟', 'How would you measure retransmissions on the server?')],
      },
    ],
    related: ['http-network-models', 'http-tls-certificates', 'http-versions', 'node'],
    realWorld: [
      t('ضبط connection pools في HTTP clients بين الـ microservices', 'Tuning HTTP client connection pools between microservices'),
      t('تشخيص نفاد الـ ephemeral ports بسبب TIME_WAIT', 'Diagnosing ephemeral port exhaustion caused by TIME_WAIT'),
      t('اختيار UDP/WebRTC لتطبيقات الصوت والفيديو', 'Choosing UDP/WebRTC for voice and video apps'),
    ],
  },

  // ───────────────────────────── 3. TLS & certificates
  {
    id: 'http-tls-certificates',
    title: t('الـ TLS Handshake والـ Certificates', 'TLS Handshake and Certificates'),
    summary: t(
      'إزاي HTTPS بيتفق على مفاتيح سرية فوق شبكة مكشوفة، وإزاي المتصفح بيتأكد إن السيرفر هو فعلاً اللي بيقول عليه.',
      'How HTTPS agrees on secret keys over an open network, and how the browser verifies the server is who it claims to be.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: t('أساسيات الشبكات', 'Networking Fundamentals'),
    prerequisites: ['http-tcp-udp-handshake'],
    objectives: [
      t('تعرف التلات ضمانات اللي TLS بيقدمها', 'Know the three guarantees TLS provides'),
      t('تشرح الـ TLS 1.3 handshake رسالة برسالة وليه بقى 1-RTT', 'Walk through the TLS 1.3 handshake message by message and why it is 1-RTT'),
      t('تفهم الـ chain of trust والـ X.509 والـ SNI', 'Understand the chain of trust, X.509 and SNI'),
      t('تشخص أخطاء الـ certificates بـ `openssl` و `curl`', 'Diagnose certificate errors with `openssl` and `curl`'),
    ],
    sections: [
      sec('what', t('الـ TLS بيحميك من إيه؟', 'What does TLS protect against?'), [
        p(
          "الـ HTTP العادي بيمشي نص صريح: أي حد في النص — الـ Wi-Fi بتاع الكافيه، الـ ISP، راوتر مخترق — يقدر يقرا الـ password أو يغير الـ JavaScript اللي راجع. الـ **TLS (Transport Layer Security)** بيقعد بين TCP و HTTP ويدي تلات ضمانات:",
          "Plain HTTP travels as cleartext: anyone in the middle — the café Wi-Fi, the ISP, a compromised router — can read the password or modify the JavaScript coming back. **TLS (Transport Layer Security)** sits between TCP and HTTP and provides three guarantees:",
        ),
        table(
          [t('الضمان', 'Guarantee'), t('معناه', 'Meaning'), t('بيتحقق بإيه', 'Achieved with')],
          ['Confidentiality', t('محدش يقدر يقرا البيانات', 'Nobody can read the data'), t('تشفير متماثل (AES-GCM, ChaCha20)', 'Symmetric encryption (AES-GCM, ChaCha20)')],
          ['Integrity', t('محدش يقدر يغير بايت من غير ما يتكشف', 'No byte can be altered undetected'), t('AEAD authentication tag', 'AEAD authentication tag')],
          ['Authentication', t('إنت بتكلم bank.com الحقيقي مش منتحل', 'You are talking to the real bank.com, not an impostor'), t('X.509 certificate + توقيع رقمي', 'X.509 certificate + digital signature')],
        ),
        p(
          "الفكرة الذكية: التشفير المتماثل (symmetric) سريع جداً بس محتاج الطرفين يعرفوا نفس المفتاح. إزاي تتفق على مفتاح سري مع حد عمرك ما قابلته، والكل سامعكم؟ ده دور الـ **key exchange** (ECDHE) في الـ handshake. وإزاي تتأكد إن اللي بتتفق معاه مش نصاب؟ ده دور الـ **certificate**.",
          "The clever part: symmetric encryption is very fast but needs both sides to share a key. How do you agree on a secret with someone you have never met while everyone listens? That is the job of **key exchange** (ECDHE) in the handshake. And how do you know you are not agreeing with an impostor? That is the job of the **certificate**.",
        ),
      ]),
      sec('handshake-13', t('الـ TLS 1.3 Handshake', 'The TLS 1.3 handshake'), [
        p(
          "في TLS 1.3 العميل بيخمن الـ key exchange group (غالباً X25519) ويبعت الـ public key share بتاعه من أول رسالة. كده السيرفر يقدر يحسب المفتاح المشترك فوراً ويرد بكل حاجة مرة واحدة — **round trip واحد** بس.",
          "In TLS 1.3 the client guesses the key-exchange group (usually X25519) and sends its public key share in the very first message. The server can compute the shared secret immediately and answer everything at once — just **one round trip**.",
        ),
        diagram(`
          sequenceDiagram
            participant C as Browser
            participant S as Server
            C->>S: ClientHello - versions, cipher suites, key_share X25519, SNI=shop.example.com, ALPN h2
            Note right of S: compute shared secret via ECDHE
            S->>C: ServerHello - chosen suite, server key_share
            Note over C,S: everything below is encrypted with handshake keys
            S->>C: EncryptedExtensions - ALPN h2
            S->>C: Certificate - leaf + intermediates
            S->>C: CertificateVerify - signature over transcript
            S->>C: Finished - MAC over transcript
            Note left of C: verify chain, hostname, signature
            C->>S: Finished
            C->>S: GET /cart HTTP request (application data)
        `, t('TLS 1.3: 1-RTT. الـ HTTP request بيتبعت مع الـ Finished', 'TLS 1.3: 1-RTT. The HTTP request travels right after Finished')),
        ol(
          ['**ClientHello**: الإصدارات، الـ cipher suites، الـ key_share، الـ SNI (اسم السيرفر — عشان سيرفر واحد يستضيف دومينات كتير)، والـ ALPN (هنتكلم h2 ولا http/1.1).', '**ClientHello**: versions, cipher suites, key_share, SNI (the server name — so one IP can host many domains), and ALPN (speak h2 or http/1.1?).'],
          ['**ServerHello**: السيرفر بيختار ويبعت الـ key_share بتاعه. دلوقتي الطرفين حسبوا نفس السر عن طريق ECDHE من غير ما السر نفسه يتبعت.', '**ServerHello**: the server chooses and sends its key_share. Both sides now derive the same secret via ECDHE without ever transmitting it.'],
          ['**Certificate + CertificateVerify**: السيرفر بيبعت الـ certificate، وبيوقع على كل الرسايل اللي فاتت بالـ private key بتاعه — ده بيثبت إنه بيملك المفتاح فعلاً مش بس نسخة من الـ certificate (اللي هو public).', '**Certificate + CertificateVerify**: the server sends its certificate and signs the whole transcript with its private key — proving it actually holds the key, not just a copy of the (public) certificate.'],
          ['**Finished**: MAC على الـ transcript كله عشان لو حد غير أي رسالة (مثلاً حذف cipher قوي) يتكشف.', '**Finished**: a MAC over the full transcript so any tampering (e.g. stripping a strong cipher) is detected.'],
        ),
        info(
          "**Forward secrecy**: مفاتيح الـ ECDHE مؤقتة (ephemeral) وبتتمسح بعد الـ session. لو الـ private key بتاع السيرفر اتسرق بعد سنة، المهاجم مايقدرش يفك traffic قديم كان مسجله. TLS 1.3 شال الـ RSA key exchange القديم اللي ماكانش فيه الميزة دي.",
          "**Forward secrecy**: ECDHE keys are ephemeral and discarded after the session. If the server's private key is stolen a year later, an attacker still cannot decrypt traffic recorded earlier. TLS 1.3 removed the old RSA key exchange, which lacked this property.",
        ),
        h('الـ 0-RTT Resumption', '0-RTT resumption'),
        p(
          "لو العميل كلم السيرفر قبل كده، معاه **PSK (pre-shared key)** من الـ session القديمة ويقدر يبعت بيانات (early data) مع الـ ClientHello نفسه — 0 round trips. بس خلي بالك: الـ early data ممكن مهاجم يسجلها ويعيد إرسالها (**replay attack**)، عشان كده لازم تتقصر على requests آمنة و idempotent زي GET. Cloudflare مثلاً بتضيف header `Early-Data: 1` عشان الـ backend يقدر يرفض الحاجات الخطيرة بـ `425 Too Early`.",
          "If the client talked to the server before, it holds a **PSK (pre-shared key)** from the earlier session and can send data (early data) inside the ClientHello itself — 0 round trips. Beware: early data can be captured and replayed by an attacker (**replay attack**), so it must be limited to safe, idempotent requests such as GET. Cloudflare, for example, adds an `Early-Data: 1` header so the backend can reject risky requests with `425 Too Early`.",
        ),
        table(
          [t('الخاصية', 'Property'), 'TLS 1.2', 'TLS 1.3'],
          [t('Round trips للـ handshake الكامل', 'Full handshake round trips'), '2-RTT', '1-RTT (0-RTT on resumption)'],
          [t('Key exchange', 'Key exchange'), t('RSA أو (EC)DHE', 'RSA or (EC)DHE'), t('(EC)DHE بس — forward secrecy إجباري', '(EC)DHE only — forward secrecy mandatory')],
          [t('الـ certificate مشفر؟', 'Certificate encrypted?'), t('لأ — بيتبعت plaintext', 'No — sent in plaintext'), t('أيوه', 'Yes')],
          [t('الـ ciphers', 'Ciphers'), t('عشرات، منها ضعيف (CBC, RC4)', 'Dozens, some weak (CBC, RC4)'), t('5 بس كلها AEAD', 'Only 5, all AEAD')],
        ),
      ]),
      sec('certificates', t('الـ Certificates وسلسلة الثقة', 'Certificates and the chain of trust'), [
        p(
          "الـ **X.509 certificate** مستند فيه: اسم الدومين (في الـ Subject Alternative Name)، الـ public key، تاريخ البداية والنهاية، ومين أصدره — وكل ده متوقع من **Certificate Authority (CA)**. المتصفح مش بيثق في السيرفر، بيثق في الـ CA اللي وقعتله. والـ CAs الـ root موجودين مسبقاً في الـ trust store بتاع الـ OS أو المتصفح.",
          "An **X.509 certificate** is a document containing the domain name (in the Subject Alternative Name), the public key, validity dates, and the issuer — all signed by a **Certificate Authority (CA)**. The browser does not trust the server; it trusts the CA that signed for it. Root CAs ship pre-installed in the OS or browser trust store.",
        ),
        diagram(`
          flowchart BT
            L["Leaf: shop.example.com - signed by R11"] --> I["Intermediate: Let's Encrypt R11 - signed by ISRG Root X1"]
            I --> R["Root: ISRG Root X1 - self-signed, in browser trust store"]
        `, t('المتصفح بيمشي من الـ leaf لفوق لحد ما يوصل root بيثق فيه', 'The browser walks from the leaf upward until it reaches a trusted root')),
        p(
          "الـ root keys بتتحفظ offline في خزن، والتوقيع اليومي بيتعمل بالـ intermediate. عشان كده **السيرفر لازم يبعت الـ leaf + الـ intermediates** (الـ fullchain). لو نسيت الـ intermediate، Chrome على الديسكتوب ممكن يشتغل (لأنه بيعمل caching أو بيجيبه بـ AIA)، بس curl و Android و Node هيرفضوا — وده bug كلاسيكي \"شغال عندي\".",
          "Root keys are kept offline in vaults; daily signing uses intermediates. Therefore **the server must send the leaf plus intermediates** (the fullchain). If you forget the intermediate, desktop Chrome may still work (it caches or fetches via AIA), but curl, Android and Node will reject it — a classic \"works on my machine\" bug.",
        ),
        ul(
          ['**DV / OV / EV**: الـ Domain Validation (زي Let\'s Encrypt) بيثبت إنك متحكم في الدومين بس — وده كفاية تقنياً. الـ EV ماعادش بيظهر حاجة مميزة في المتصفحات.', '**DV / OV / EV**: Domain Validation (e.g. Let\'s Encrypt) proves only control of the domain — technically sufficient. EV no longer shows anything special in browsers.'],
          ['**ACME**: البروتوكول اللي Let\'s Encrypt بيستخدمه للإصدار والتجديد الأوتوماتيك (HTTP-01 أو DNS-01 challenge). أدوات: certbot، Caddy (أوتوماتيك)، cert-manager في Kubernetes.', '**ACME**: the protocol Let\'s Encrypt uses for automated issuance and renewal (HTTP-01 or DNS-01 challenges). Tools: certbot, Caddy (automatic), cert-manager on Kubernetes.'],
          ['**Wildcard** `*.example.com` بيغطي مستوى واحد بس (`a.example.com` مش `a.b.example.com`) ومحتاج DNS-01.', '**Wildcard** `*.example.com` covers one level only (`a.example.com`, not `a.b.example.com`) and requires DNS-01.'],
        ),
        version(
          "مدة صلاحية الـ certificates بتقصر: الحد الأقصى بقى 398 يوم من 2020، والـ CA/Browser Forum وافق في 2025 على تقليلها تدريجياً لـ 47 يوم بحلول 2029. Let's Encrypt بيصدر 90 يوم وبيقدم certificates أقصر. الرسالة: **التجديد لازم يكون أوتوماتيك**.",
          "Certificate lifetimes keep shrinking: the maximum has been 398 days since 2020, and in 2025 the CA/Browser Forum approved a gradual reduction to 47 days by 2029. Let's Encrypt issues 90-day certificates and offers shorter ones. The message: **renewal must be automated**.",
        ),
      ]),
      sec('debug', t('التشخيص بـ openssl و curl', 'Debugging with openssl and curl'), [
        code('bash', `
          openssl s_client -connect shop.example.com:443 -servername shop.example.com </dev/null 2>/dev/null \\
            | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
        `, {
          notes: [
            [1, '`-servername` بيبعت الـ SNI؛ من غيره ممكن السيرفر يرجع certificate الدومين الافتراضي.', '`-servername` sends SNI; without it the server may return its default certificate.'],
            [2, 'بيطبع مين الـ subject ومين أصدره وتواريخ الصلاحية والـ SANs.', 'Prints the subject, issuer, validity dates and SANs.'],
          ],
          output: `
            subject=CN = shop.example.com
            issuer=C = US, O = Let's Encrypt, CN = R11
            notBefore=Oct  1 08:12:44 2026 GMT
            notAfter=Dec 30 08:12:43 2026 GMT
            X509v3 Subject Alternative Name:
                DNS:shop.example.com, DNS:www.shop.example.com
          `,
        }),
        code('bash', `
          curl -vI https://expired.badssl.com 2>&1 | grep -E "SSL|certificate|expire"
        `, {
          output: `
            * SSL certificate problem: certificate has expired
            curl: (60) SSL certificate problem: certificate has expired
          `,
        }),
        table(
          [t('الخطأ', 'Error'), t('السبب', 'Cause'), t('الحل', 'Fix')],
          ['NET::ERR_CERT_DATE_INVALID / certificate has expired', t('التجديد الأوتوماتيك وقف', 'Automated renewal stopped'), t('شغل certbot renew وراقب الصلاحية', 'Run certbot renew and monitor expiry')],
          ['ERR_CERT_COMMON_NAME_INVALID', t('الدومين مش في الـ SAN', 'Hostname not in the SAN list'), t('أصدر certificate يشمل الاسم (www وغيره)', 'Reissue covering the name (www etc.)')],
          ['unable to get local issuer certificate', t('الـ intermediate مش متبعت', 'Intermediate not served'), t('استخدم fullchain.pem مش cert.pem', 'Serve fullchain.pem, not cert.pem')],
          ['self signed certificate', t('certificate مش من CA موثوق', 'Not issued by a trusted CA'), t('في الـ dev استخدم mkcert بدل تعطيل التحقق', 'In dev use mkcert instead of disabling verification')],
        ),
        mistake(
          "`NODE_TLS_REJECT_UNAUTHORIZED=0` أو `rejectUnauthorized: false` عشان \"تمشي الدنيا\". كده إنت قفلت الـ authentication خالص وأي MITM يقدر يقرا كل حاجة. لو بتكلم سيرفر داخلي بـ CA خاص، ضيف الـ CA بـ `NODE_EXTRA_CA_CERTS=/path/ca.pem`.",
          "`NODE_TLS_REJECT_UNAUTHORIZED=0` or `rejectUnauthorized: false` to \"make it work\". This disables authentication entirely and any MITM can read everything. For an internal server with a private CA, add the CA via `NODE_EXTRA_CA_CERTS=/path/ca.pem`.",
        ),
      ]),
      sec('hsts', t('HSTS وتشغيل HTTPS صح', 'HSTS and running HTTPS properly'), [
        p(
          "حتى لو عندك HTTPS، أول زيارة لـ `http://bank.com` بتكون plaintext قبل الـ redirect — ومهاجم يقدر يعمل **SSL stripping** ويفضل يكلمك HTTP. الـ **HSTS** header بيقول للمتصفح: \"الدومين ده HTTPS بس، للمدة دي\" فالمتصفح بيحول أي `http://` لـ `https://` داخلياً قبل ما يبعت أي حاجة.",
          "Even with HTTPS, the first visit to `http://bank.com` is plaintext before the redirect — and an attacker can perform **SSL stripping**, keeping you on HTTP. The **HSTS** header tells the browser \"this domain is HTTPS-only for this long\", so the browser rewrites any `http://` to `https://` internally before sending anything.",
        ),
        code('http', `
          HTTP/2 200
          strict-transport-security: max-age=63072000; includeSubDomains; preload
          content-type: text/html; charset=utf-8
        `, {
          notes: [[2, 'سنتين؛ يشمل كل الـ subdomains؛ و `preload` معناه إنك موافق تدخل في القائمة المدمجة في المتصفحات (hstspreload.org).', 'Two years; covers all subdomains; `preload` signals consent to be baked into browsers\' built-in list (hstspreload.org).']],
        }),
        code('nginx', `
          server {
            listen 443 ssl;
            http2 on;
            server_name shop.example.com;
            ssl_certificate     /etc/letsencrypt/live/shop.example.com/fullchain.pem;
            ssl_certificate_key /etc/letsencrypt/live/shop.example.com/privkey.pem;
            ssl_protocols TLSv1.2 TLSv1.3;
            add_header Strict-Transport-Security "max-age=63072000; includeSubDomains" always;
          }
          server {
            listen 80;
            server_name shop.example.com;
            return 301 https://$host$request_uri;
          }
        `, {
          notes: [
            [5, 'fullchain مش cert — عشان الـ intermediate يتبعت.', 'fullchain, not cert — so intermediates are sent.'],
            [7, 'اقفل TLS 1.0/1.1 (deprecated رسمياً RFC 8996).', 'Disable TLS 1.0/1.1 (formally deprecated by RFC 8996).'],
            [13, 'أي HTTP بيتحول لـ HTTPS بـ 301.', 'Any HTTP request is redirected to HTTPS with 301.'],
          ],
        }),
        warn(
          "ماتحطش `includeSubDomains; preload` غير لما تتأكد إن **كل** الـ subdomains (حتى الداخلية زي `old-admin.example.com`) شغالة HTTPS. الـ preload صعب جداً تتراجع عنه.",
          "Do not add `includeSubDomains; preload` until **every** subdomain (including internal ones like `old-admin.example.com`) serves HTTPS. Preload is very hard to undo.",
        ),
        best(
          "أتمت التجديد، راقب تاريخ الانتهاء (alert قبلها بـ 14 يوم)، اقفل الإصدارات القديمة، فعّل HSTS، واختبر بـ SSL Labs. في الـ dev استخدم `mkcert` عشان HTTPS محلي حقيقي.",
          "Automate renewal, monitor expiry (alert 14 days ahead), disable old versions, enable HSTS, and test with SSL Labs. In dev, use `mkcert` for real local HTTPS.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه TLS 1.3 بيحتاج round trip واحد بس؟', 'Why does TLS 1.3 need only one round trip?'),
        options: [t('لأنه مش بيتحقق من الـ certificate', 'It skips certificate verification'), t('لأن العميل بيبعت الـ key_share في الـ ClientHello', 'The client sends its key_share in the ClientHello'), t('لأنه بيستخدم UDP', 'It uses UDP'), t('لأنه بيعيد استخدام الـ TCP handshake', 'It reuses the TCP handshake')],
        answer: 1,
        explanation: t('بتخمين الـ group وإرسال الـ public share من الأول، السيرفر يقدر يحسب المفتاح ويرد في نفس الرحلة.', 'By guessing the group and sending its public share upfront, the server can derive keys and reply in the same flight.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ CertificateVerify بيثبت إيه؟', 'What does CertificateVerify prove?'),
        options: [t('إن الـ certificate مش منتهي', 'That the certificate has not expired'), t('إن السيرفر بيملك الـ private key المقابل للـ certificate', 'That the server holds the private key matching the certificate'), t('إن العميل موثوق', 'That the client is trusted'), t('إن الـ CA موثوق', 'That the CA is trusted')],
        answer: 1,
        explanation: t('الـ certificate نفسه public وأي حد يقدر ينسخه؛ التوقيع على الـ transcript هو اللي بيثبت الملكية.', 'The certificate is public and anyone can copy it; the transcript signature proves possession.'),
        difficulty: 'intermediate',
      },
      {
        q: t('السيرفر شغال في Chrome بس curl بيقول "unable to get local issuer certificate". السبب الأرجح؟', 'A site works in Chrome but curl says "unable to get local issuer certificate". Most likely cause?'),
        options: [t('الـ certificate منتهي', 'Expired certificate'), t('الـ intermediate certificate مش متبعت', 'Intermediate certificate not served'), t('HSTS مش مفعل', 'HSTS not enabled'), t('السيرفر بيستخدم TLS 1.3', 'Server uses TLS 1.3')],
        answer: 1,
        explanation: t('Chrome ممكن يكمل الـ chain من الـ cache أو AIA؛ curl لأ.', 'Chrome may complete the chain from cache or AIA; curl does not.'),
        difficulty: 'advanced',
      },
      {
        q: t('ليه الـ 0-RTT early data لازم يتقصر على requests idempotent؟', 'Why must 0-RTT early data be limited to idempotent requests?'),
        options: [t('لأنه مش مشفر', 'It is unencrypted'), t('لأنه ممكن يتعاد إرساله (replay)', 'It can be replayed'), t('لأنه أبطأ', 'It is slower'), t('لأن الـ certificate مش بيتبعت', 'The certificate is not sent')],
        answer: 1,
        explanation: t('مهاجم يقدر يسجل الـ early data ويبعتها تاني؛ POST لدفع فلوس هيتنفذ مرتين.', 'An attacker can capture and resend early data; a payment POST would execute twice.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('افحص HTTPS لموقع حقيقي', 'Audit a real site\'s HTTPS'),
        difficulty: 'intermediate',
        requirements: [
          t('اطبع الـ issuer وتاريخ الانتهاء والـ SANs لدومين', 'Print the issuer, expiry and SANs of a domain'),
          t('اعرف إصدار TLS والـ cipher والـ ALPN المتفق عليه', 'Find the negotiated TLS version, cipher and ALPN'),
          t('اتأكد من وجود HSTS وقيمته', 'Check whether HSTS is present and its value'),
          t('اكتب سكريبت يحسب كام يوم فاضل على الانتهاء', 'Write a script computing days until expiry'),
        ],
        hints: [t('`openssl x509 -enddate` و `date -d`.', '`openssl x509 -enddate` and `date -d`.'), t('`curl -sI` وابحث عن strict-transport-security.', '`curl -sI` and grep for strict-transport-security.')],
        expected: t('سكريبت بيطبع مثلاً: `shop.example.com expires in 41 days`.', 'A script printing e.g. `shop.example.com expires in 41 days`.'),
        solution: {
          lang: 'bash',
          code: `#!/usr/bin/env bash
host=\${1:-example.com}
end=$(openssl s_client -connect "$host:443" -servername "$host" </dev/null 2>/dev/null \\
  | openssl x509 -noout -enddate | cut -d= -f2)
days=$(( ( $(date -d "$end" +%s) - $(date +%s) ) / 86400 ))
echo "$host expires in $days days"

curl -sv -o /dev/null "https://$host" 2>&1 | grep -E "SSL connection using|ALPN: server accepted"
curl -sI "https://$host" | grep -i strict-transport-security || echo "no HSTS"`,
        },
        explanation: t(
          'ده أساس أي monitoring للـ certificates: لو `days` أقل من 14 ابعت alert. السطر التاني بيوريك TLSv1.3 والـ cipher والـ ALPN (h2).',
          'This is the core of certificate monitoring: alert when `days` drops below 14. The second line shows TLSv1.3, the cipher and ALPN (h2).',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح إيه اللي بيحصل في TLS handshake لحد أول HTTP request.', 'Explain what happens in a TLS handshake up to the first HTTP request.'),
        a: t(
          'بعد الـ TCP handshake: ClientHello (versions، ciphers، key_share، SNI، ALPN) → ServerHello مع key_share → الطرفين يشتقوا نفس المفاتيح بـ ECDHE → السيرفر يبعت Certificate مشفر و CertificateVerify (توقيع على الـ transcript) و Finished → العميل يتحقق من الـ chain للـ root في الـ trust store، الاسم في الـ SAN، الصلاحية، والتوقيع → يبعت Finished ويبعت الـ HTTP request. في 1.3 ده RTT واحد.',
          'After the TCP handshake: ClientHello (versions, ciphers, key_share, SNI, ALPN) → ServerHello with its key_share → both derive keys via ECDHE → server sends encrypted Certificate, CertificateVerify (transcript signature) and Finished → client validates the chain to a trusted root, hostname against SAN, validity, and signature → sends Finished and the HTTP request. In 1.3 that is one RTT.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه هو الـ forward secrecy؟', 'What is forward secrecy?'), t('إزاي الـ SNI بيتسرب وإيه هو ECH؟', 'How does SNI leak and what is ECH?')],
        mistakes: [t('القول إن البيانات بتتشفر بالـ RSA public key بتاع السيرفر', 'Saying data is encrypted with the server RSA public key'), t('نسيان التحقق من الـ hostname', 'Forgetting hostname verification')],
      },
      {
        q: t('موقعك وقع الساعة 3 الفجر بخطأ certificate expired رغم إن certbot متسطب. إيه الخطوات؟', 'Your site went down at 3 AM with a certificate-expired error even though certbot is installed. What do you do?'),
        a: t(
          'فوراً: `certbot renew --force-renewal` وreload للـ nginx. بعدين أدور على السبب: الـ timer/cron شغال؟ الـ HTTP-01 challenge بيفشل بسبب redirect أو firewall على port 80؟ الـ nginx اتعمله reload بعد التجديد (deploy hook)؟ وأضيف monitoring خارجي على تاريخ الانتهاء بـ alert قبلها بأسبوعين.',
          'Immediately: `certbot renew --force-renewal` and reload nginx. Then root-cause: is the timer/cron running? Is the HTTP-01 challenge failing due to a redirect or firewall on port 80? Was nginx reloaded after renewal (deploy hook)? Finally add external expiry monitoring alerting two weeks ahead.',
        ),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('إمتى تستخدم DNS-01 بدل HTTP-01؟', 'When would you use DNS-01 instead of HTTP-01?')],
      },
    ],
    related: ['http-tcp-udp-handshake', 'http-versions', 'security', 'backend-basics-http-essentials'],
    realWorld: [
      t('إعداد Let\'s Encrypt على nginx أو Caddy', 'Setting up Let\'s Encrypt on nginx or Caddy'),
      t('TLS termination على load balancer أو CDN', 'TLS termination at a load balancer or CDN'),
      t('mTLS بين الـ microservices (service mesh)', 'mTLS between microservices (service mesh)'),
    ],
  },
];
