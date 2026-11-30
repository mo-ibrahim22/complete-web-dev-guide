import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'case-studies-chat',
    title: t('تصميم تطبيق Chat لحظي (زي WhatsApp)', 'Designing a Real-Time Chat App (like WhatsApp)'),
    summary: t(
      'تصميم كامل لـ chat لحظي: WebSocket gateways لـ 10 مليون اتصال متزامن، ترتيب الرسايل، delivery receipts، الـ presence، الـ group chat، والـ offline sync.',
      'A complete real-time chat design: WebSocket gateways for 10M concurrent connections, message ordering, delivery receipts, presence, group chat and offline sync.',
    ),
    difficulty: 'advanced',
    minutes: 30,
    group: t('دراسات حالة', 'Case Studies'),
    prerequisites: ['case-studies-url-shortener', 'caching-messaging'],
    objectives: [
      t('تصمم طبقة WebSocket gateway stateful وتعرف تعمل لها scale', 'Design a stateful WebSocket gateway layer and know how to scale it'),
      t('تضمن ترتيب الرسايل جوه المحادثة باستخدام sequence لكل conversation', 'Guarantee per-conversation ordering using a per-conversation sequence'),
      t('تطبق at-least-once delivery مع idempotency على الـ client', 'Implement at-least-once delivery with client-side idempotency'),
      t('تختار database مناسبة لـ write-heavy time-series زي الرسايل', 'Pick a database suited to write-heavy time-series data such as messages'),
    ],
    sections: [
      sec('problem', t('المشكلة', 'The problem'), [
        p(
          "بص، الـ chat شكله سهل: واحد بيبعت رسالة والتاني بيستقبلها. بس لما يبقى عندك 50 مليون مستخدم يومياً، والرسالة لازم توصل في أقل من نص ثانية، ولازم تتعرض بنفس الترتيب على كل الأجهزة، ولازم متضيعش لو الموبايل فصل في الأسانسير — هنا بتبدأ الهندسة الحقيقية.",
          "Chat looks easy: one person sends a message and another receives it. But with 50M daily users, messages that must arrive in under half a second, identical ordering on every device, and zero loss when a phone drops connection in an elevator — that is where real engineering begins.",
        ),
        p(
          "المشكلة دي بتختبر حاجات مش موجودة في الـ request/response العادي: **connections طويلة العمر (stateful)**، **push من السيرفر للعميل**، **ترتيب**، و**ضمانات التوصيل**.",
          "This problem tests things that plain request/response systems do not: **long-lived stateful connections**, **server-to-client push**, **ordering**, and **delivery guarantees**.",
        ),
      ]),
      sec('functional', t('المتطلبات الوظيفية', 'Functional requirements'), [
        ul(
          ["محادثات 1:1 ومجموعات لحد 500 عضو.", "1:1 conversations and groups of up to 500 members."],
          ["إرسال واستقبال رسايل نصية لحظياً، والمرفقات (صور/فيديو) عن طريق [[case-studies-file-storage]].", "Send and receive text messages in real time; attachments (images/video) go through [[case-studies-file-storage]]."],
          ["حالات الرسالة: sent ✓، delivered ✓✓، read (أزرق).", "Message states: sent, delivered, read."],
          ["Presence: online / last seen، و typing indicator.", "Presence: online / last seen, and typing indicator."],
          ["Offline sync: لما الجهاز يرجع أونلاين ياخد كل اللي فاته بالترتيب.", "Offline sync: when a device reconnects it receives everything it missed, in order."],
          ["Multi-device: نفس الحساب على موبايل و web.", "Multi-device: the same account on phone and web."],
          ["Push notification لو التطبيق مقفول (عن طريق [[case-studies-notifications]]).", "Push notification when the app is closed (via [[case-studies-notifications]])."],
        ),
        info(
          "الـ end-to-end encryption (Signal protocol) موضوع مهم بس بنحطه في الـ future improvements عشان مايبلعش وقت الـ interview كله. قول للـ interviewer إنك واخد بالك منه.",
          "End-to-end encryption (Signal protocol) matters, but we park it under future improvements so it does not consume the whole interview. Tell the interviewer you are aware of it.",
        ),
      ]),
      sec('non-functional', t('المتطلبات غير الوظيفية', 'Non-functional requirements'), [
        table(
          [t('المتطلب', 'Requirement'), t('الرقم', 'Target'), t('ليه', 'Why')],
          ['DAU', '50M', t('افتراض لتطبيق إقليمي كبير', 'Assumption for a large regional app')],
          [t('اتصالات متزامنة في الذروة', 'Peak concurrent connections'), '10M', t('حوالي 20% من الـ DAU أونلاين في نفس اللحظة', 'About 20% of DAU online at the same moment')],
          [t('Latency من الطرف للطرف', 'End-to-end latency'), 'p99 < 500ms', t('أي تأخير أكتر من كده بيحسس الناس إن التطبيق تقيل', 'Anything slower feels sluggish')],
          [t('الترتيب', 'Ordering'), t('ترتيب كامل جوه كل محادثة', 'Total order within each conversation'), t('رسالة "أيوه" قبل السؤال = كارثة', 'An answer shown before its question is a disaster')],
          [t('Durability', 'Durability'), t('صفر فقد بعد الـ ack', 'Zero loss after ack'), t('لو السيرفر قال sent يبقى الرسالة اتحفظت', 'If the server says sent, the message is persisted')],
          ['Availability', '99.99%', t('الـ chat خدمة أساسية', 'Chat is a core utility')],
        ),
      ]),
      sec('estimation', t('حسابات الـ capacity', 'Capacity estimation'), [
        code('text', `
          Messages: 50M DAU * 40 msgs/day = 2B messages/day
          Write QPS: 2B / 86,400 ≈ 23,000 msg/s average, peak x3 ≈ 70,000 msg/s
          Fan-out:  avg 1.5 recipients (mostly 1:1, some groups) → ~35,000 deliveries/s average
          Message size: ~100B text + 150B metadata ≈ 250B
          Storage/day: 2B * 250B = 500 GB/day → x3 replication = 1.5 TB/day → ~550 TB/year
          Connections: 10M concurrent WebSockets
            one gateway box (c6i.2xlarge, tuned) holds ~100k idle sockets → ~100 boxes + 50% headroom = 150
          Heartbeats: 10M / 30s = 333k pings/s (cheap, handled in the gateway, never hit the DB)
        `),
        tip(
          "الرقم اللي بيحدد التصميم هنا مش الـ storage — هو **10 مليون connection مفتوحة**. ده معناه طبقة stateful لازم نعرف مين متوصل فين.",
          "The number that drives the design is not storage — it is **10M open connections**. That implies a stateful layer where we must know who is connected where.",
        ),
      ]),
      sec('architecture', t('الـ Architecture العامة', 'High-level architecture'), [
        diagram(`
          flowchart LR
            C1["Mobile client A"] -- "WebSocket" --> LB["L4 Load Balancer"]
            C2["Web client B"] -- "WebSocket" --> LB
            LB --> GW1["Chat Gateway 1"]
            LB --> GW2["Chat Gateway N"]
            GW1 --> MS["Message Service"]
            GW2 --> MS
            MS --> SEQ[("Redis - conversation seq counters")]
            MS --> DB[("Cassandra - messages")]
            MS --> K[["Kafka - topic per partition of conversation_id"]]
            K --> FO["Fan-out workers"]
            FO --> REG[("Redis - session registry user to gateway")]
            FO -- "gRPC deliver" --> GW1
            FO -- "gRPC deliver" --> GW2
            FO -- "user offline" --> NS["Notification Service"]
            GW1 --> PR["Presence Service"]
            PR --> PRR[("Redis - presence with TTL")]
            API["REST API - history, groups"] --> DB
            API --> PG[("Postgres - users, groups, members")]
        `, t('الـ gateways stateful (ماسكة الـ sockets)، وكل حاجة وراها stateless.', 'Gateways are stateful (they hold sockets); everything behind them is stateless.')),
      ]),
      sec('components', t('مسؤوليات كل component', 'Component responsibilities'), [
        table(
          [t('Component', 'Component'), t('المسؤولية', 'Responsibility'), t('ملاحظات', 'Notes')],
          ['Chat Gateway', t('يمسك الـ WebSocket، يعمل auth عند الـ handshake، heartbeats، يسجل الجلسة في الـ registry', 'Holds WebSockets, authenticates on handshake, heartbeats, registers the session'), t('مفيش business logic هنا خالص — عشان الـ deploy مايقطعش الناس كتير', 'No business logic — so deploys rarely need to drop users')],
          ['Message Service', t('validation، يدي الرسالة seq، يكتبها في Cassandra، ينشرها على Kafka، يرجع ack', 'Validates, assigns seq, writes to Cassandra, publishes to Kafka, returns ack'), t('stateless، idempotent على client_msg_id', 'Stateless, idempotent on client_msg_id')],
          ['Fan-out workers', t('يجيبوا أعضاء المحادثة ويوصلوا الرسالة لكل جهاز أونلاين', 'Resolve conversation members and deliver to every online device'), t('consumer group على Kafka', 'A Kafka consumer group')],
          ['Session registry', t('user_id → قايمة (device_id, gateway_id)', 'user_id → list of (device_id, gateway_id)'), t('Redis hash مع TTL بيتجدد مع الـ heartbeat', 'Redis hash with TTL refreshed by heartbeats')],
          ['Presence Service', t('online/last seen/typing', 'Online, last seen, typing'), t('ephemeral — مش بيتكتب في DB دايم', 'Ephemeral — never written to a durable DB')],
          ['Notification Service', t('push عن طريق APNs/FCM لما المستخدم offline', 'Push via APNs/FCM when the user is offline'), t('شوف [[case-studies-notifications]]', 'See [[case-studies-notifications]]')],
        ),
      ]),
      sec('schema', t('الـ Database schema', 'Database schema'), [
        diagram(`
          erDiagram
            USERS ||--o{ DEVICES : owns
            USERS ||--o{ MEMBERS : joins
            CONVERSATIONS ||--o{ MEMBERS : has
            CONVERSATIONS ||--o{ MESSAGES : contains
            MEMBERS {
              bigint conversation_id PK
              bigint user_id PK
              bigint last_read_seq
              bigint last_delivered_seq
              string role
            }
            MESSAGES {
              bigint conversation_id PK
              bigint seq PK
              uuid client_msg_id
              bigint sender_id
              text body
              timestamp created_at
            }
            CONVERSATIONS {
              bigint id PK
              string type
              bigint last_seq
            }
        `),
        code('sql', `
          -- Cassandra (CQL): partition = conversation, clustering = seq DESC
          CREATE TABLE messages (
            conversation_id bigint,
            bucket          int,          -- month number, keeps partitions < 100 MB
            seq             bigint,
            client_msg_id   uuid,
            sender_id       bigint,
            body            text,
            attachments     list<text>,
            created_at      timestamp,
            PRIMARY KEY ((conversation_id, bucket), seq)
          ) WITH CLUSTERING ORDER BY (seq DESC);

          -- Postgres: relational metadata
          CREATE TABLE conversation_members (
            conversation_id    bigint NOT NULL,
            user_id            bigint NOT NULL,
            role               text   NOT NULL DEFAULT 'member',
            last_read_seq      bigint NOT NULL DEFAULT 0,
            last_delivered_seq bigint NOT NULL DEFAULT 0,
            PRIMARY KEY (conversation_id, user_id)
          );
          CREATE INDEX ON conversation_members (user_id);
        `, {
          notes: [
            [4, "الـ bucket بيمنع إن جروب نشيط جداً يعمل partition عملاقة (wide partition).", "The bucket prevents a very active group from creating a giant (wide) partition."],
            [10, "الـ primary key ده معناه: كل رسايل المحادثة في الشهر ده متخزنة جنب بعض ومترتبة — قراية آخر 50 رسالة = disk seek واحد.", "This key means all messages of a conversation for that month are stored together and sorted — reading the last 50 is one disk seek."],
            [21, "الـ unread count = `conversations.last_seq - last_read_seq` من غير ما نعد رسايل.", "Unread count = `conversations.last_seq - last_read_seq` without counting messages."],
          ],
        }),
        p(
          "ليه Cassandra (أو ScyllaDB) للرسايل؟ الـ workload هو write-heavy (70k/s)، append-only، والقراية دايماً بـ partition key معروف (هات آخر N رسايل للمحادثة دي). ده بالظبط اللي الـ LSM-tree databases شاطرة فيه. Discord نفسها نقلت من Cassandra لـ ScyllaDB لنفس الـ pattern.",
          "Why Cassandra (or ScyllaDB) for messages? The workload is write-heavy (70k/s), append-only, and reads always use a known partition key (last N messages of this conversation). That is exactly what LSM-tree databases excel at. Discord moved from Cassandra to ScyllaDB for this very pattern.",
        ),
      ]),
      sec('api', t('تصميم الـ API', 'API design'), [
        p(
          "عندنا نوعين API: **WebSocket frames** للحاجات اللحظية، و**REST** للحاجات اللي مش لحظية (الـ history، إنشاء جروب).",
          "We have two API styles: **WebSocket frames** for real-time traffic and **REST** for non-real-time operations (history, creating groups).",
        ),
        code('http', `
          GET /ws?v=3 HTTP/1.1
          Host: chat.example.com
          Upgrade: websocket
          Connection: Upgrade
          Sec-WebSocket-Protocol: chat.v3, bearer.eyJhbGciOi...

          HTTP/1.1 101 Switching Protocols
          Upgrade: websocket
          Connection: Upgrade
        `),
        code('json', `
          // client → server
          { "type": "send", "clientMsgId": "9b2f6c1e-...", "conversationId": 7781, "body": "انت فين؟" }

          // server → client (ack to sender)
          { "type": "ack", "clientMsgId": "9b2f6c1e-...", "seq": 10452, "ts": "2026-11-29T18:03:11.402Z" }

          // server → client (delivery to recipients)
          { "type": "message", "conversationId": 7781, "seq": 10452, "senderId": 42, "body": "انت فين؟" }

          // client → server (receipts are cumulative: everything up to seq)
          { "type": "receipt", "conversationId": 7781, "kind": "read", "upToSeq": 10452 }
        `),
        code('http', `
          GET /api/v1/conversations/7781/messages?beforeSeq=10400&limit=50
          Authorization: Bearer eyJhbGciOi...

          HTTP/1.1 200 OK
          { "messages": [ { "seq": 10399, "senderId": 42, "body": "..." } ], "nextBeforeSeq": 10349 }

          GET /api/v1/sync?since=2026-11-29T17:00:00Z
          HTTP/1.1 200 OK
          { "conversations": [ { "id": 7781, "lastSeq": 10452, "lastReadSeq": 10390 } ] }
        `),
        tip(
          "الـ receipts **cumulative** (upToSeq) بدل receipt لكل رسالة. لو قريت 200 رسالة في جروب، ده frame واحد مش 200. ده بيقلل الـ traffic جداً.",
          "Receipts are **cumulative** (upToSeq) rather than per message. Reading 200 messages in a group sends one frame, not 200. That cuts traffic dramatically.",
        ),
      ]),
      sec('data-flow', t('مسار الرسالة', 'Message data flow'), [
        diagram(`
          sequenceDiagram
            participant A as Sender device
            participant G1 as Gateway 1
            participant M as Message Service
            participant R as Redis seq
            participant DB as Cassandra
            participant K as Kafka
            participant F as Fan-out worker
            participant G2 as Gateway 2
            participant B as Recipient device
            A->>G1: send clientMsgId
            G1->>M: gRPC SendMessage
            M->>R: INCR conv:7781:seq
            R-->>M: 10452
            M->>DB: INSERT message seq 10452
            M->>K: publish key conversation_id
            M-->>G1: ok seq 10452
            G1-->>A: ack - one tick
            K->>F: consume
            F->>F: lookup members and sessions
            F->>G2: deliver
            G2->>B: message frame
            B-->>G2: receipt delivered upToSeq 10452
            G2->>M: update last_delivered_seq
            M-->>A: delivered - two ticks via gateway 1
        `),
        ol(
          ["الـ client بيولد `clientMsgId` (UUID) قبل الإرسال ويعرض الرسالة فوراً بعلامة ساعة (optimistic UI).", "The client generates a `clientMsgId` (UUID) before sending and shows the message immediately with a clock icon (optimistic UI)."],
          ["الـ Message Service بيعمل `INCR` على counter المحادثة في Redis — ده اللي بيدي ترتيب كامل جوه المحادثة.", "The Message Service runs `INCR` on the conversation counter in Redis — this gives a total order within the conversation."],
          ["الكتابة في Cassandra لازم تخلص (QUORUM) **قبل** الـ ack. الـ ack = وعد إن الرسالة مش هتضيع.", "The Cassandra write must complete (QUORUM) **before** the ack. The ack is a promise the message will not be lost."],
          ["Kafka بالـ key = conversation_id عشان كل رسايل المحادثة تروح نفس الـ partition وتتعالج بالترتيب.", "Kafka is keyed by conversation_id so every message of a conversation lands in one partition and is processed in order."],
          ["الـ fan-out worker بيدور في الـ session registry؛ لو المستلم مش أونلاين يبعت push notification.", "The fan-out worker consults the session registry; if the recipient is offline it sends a push notification."],
        ),
      ]),
      sec('ordering-delivery', t('الترتيب وضمانات التوصيل', 'Ordering and delivery guarantees'), [
        h("ليه مش timestamp؟", "Why not timestamps?"),
        p(
          "الساعات على السيرفرات المختلفة بتختلف (clock skew) بـ milliseconds وأحياناً ثواني. رسالتين في نفس الجروب من شخصين ممكن يترتبوا غلط. الـ seq من counter واحد لكل محادثة بيحل ده، والـ client بيرتب بالـ seq مش بالوقت.",
          "Clocks on different servers drift (clock skew) by milliseconds and sometimes seconds. Two messages in the same group from two people could be mis-ordered. A single per-conversation seq counter fixes this, and the client sorts by seq, not by time.",
        ),
        h("At-least-once + dedupe", "At-least-once + dedupe"),
        p(
          "الشبكة ممكن تقطع بعد ما السيرفر حفظ الرسالة وقبل ما الـ ack يوصل. الـ client هيعيد الإرسال. عشان كده الـ Message Service بيشيك `clientMsgId` (في Redis لمدة 24 ساعة) ولو موجود يرجع نفس الـ seq القديم. يعني: **at-least-once delivery + idempotent processing = effectively-once**.",
          "The network may drop after the server persisted a message but before the ack arrives. The client will resend. So the Message Service checks `clientMsgId` (kept in Redis for 24h) and, if present, returns the original seq. That is **at-least-once delivery + idempotent processing = effectively-once**.",
        ),
        code('typescript', `
          async function sendMessage(cmd: SendCmd): Promise<Ack> {
            const dedupeKey = 'msg:dedupe:' + cmd.clientMsgId;
            const existing = await redis.get(dedupeKey);
            if (existing) return JSON.parse(existing);            // retry → same answer

            await assertMember(cmd.senderId, cmd.conversationId);   // authorization
            const seq = await redis.incr('conv:' + cmd.conversationId + ':seq');
            const msg = { ...cmd, seq, createdAt: new Date() };

            await cassandra.execute(INSERT_MSG, toRow(msg), { consistency: QUORUM });
            await kafka.send({ topic: 'messages', messages: [{ key: String(cmd.conversationId), value: JSON.stringify(msg) }] });

            const ack = { clientMsgId: cmd.clientMsgId, seq, ts: msg.createdAt };
            await redis.set(dedupeKey, JSON.stringify(ack), 'EX', 86_400);
            return ack;
          }
        `, {
          notes: [
            [3, "الـ retry بياخد نفس الرد — مفيش رسالة مكررة.", "A retry receives the same response — no duplicate message."],
            [7, "INCR atomic في Redis، فمفيش رسالتين ياخدوا نفس الـ seq.", "Redis INCR is atomic, so no two messages share a seq."],
            [10, "QUORUM = أغلبية الـ replicas (2 من 3) أكدت الكتابة قبل الـ ack.", "QUORUM = a majority of replicas (2 of 3) confirmed before we ack."],
          ],
        }),
        h("Gaps في الـ seq", "Gaps in seq"),
        p(
          "لو الـ INCR نجح والـ Cassandra write فشل، هيبقى فيه seq ضايع (gap). ده مقبول: الـ client لما يلاقي gap (عنده 10450 وجاله 10452) يستنى 2 ثانية، ولو 10451 ماجاش يطلبه بـ REST، ولو السيرفر قال مش موجود يتجاهله. **الـ gaps مسموحة، الـ reordering لأ.**",
          "If INCR succeeds but the Cassandra write fails, a seq is skipped (a gap). That is acceptable: when a client sees a gap (has 10450, receives 10452) it waits 2 seconds, then fetches 10451 via REST; if the server says it does not exist, it ignores it. **Gaps are allowed; reordering is not.**",
        ),
      ]),
      sec('auth', t('الـ Authentication', 'Authentication'), [
        ul(
          ["الـ login العادي بيدي access token قصير (15 دقيقة) و refresh token — التفاصيل في [[case-studies-auth-system]].", "Regular login issues a short access token (15 min) and a refresh token — details in [[case-studies-auth-system]]."],
          ["الـ JWT بيتبعت في الـ handshake (subprotocol header أو أول frame)، **مش في الـ query string** لأن الـ URLs بتتسجل في الـ logs.", "The JWT is sent during the handshake (subprotocol header or first frame), **not in the query string**, because URLs end up in logs."],
          ["الـ socket بيعيش ساعات أكتر من الـ token. الـ gateway بيحفظ `exp` ولما يقرب يبعت `{type:'reauth'}` والـ client يبعت token جديد على نفس الـ socket. لو ماعملش يقفل الـ socket بكود 4001.", "The socket outlives the token. The gateway stores `exp`; before expiry it sends `{type:'reauth'}` and the client sends a fresh token on the same socket. Otherwise it closes with code 4001."],
          ["Authorization على كل رسالة: هل الـ sender عضو في المحادثة؟ (cache لـ membership في Redis 5 دقائق، و invalidate لما حد يتشال من جروب).", "Authorization on every message: is the sender a member? (membership cached in Redis for 5 minutes, invalidated on removal)."],
        ),
        warn(
          "WebSocket مفيش عليه CORS زي الـ fetch. لازم تشيك الـ `Origin` header بنفسك في الـ handshake وإلا موقع شرير يقدر يفتح socket بالـ cookies بتاعة المستخدم (Cross-Site WebSocket Hijacking).",
          "WebSockets are not protected by CORS like fetch. You must check the `Origin` header yourself during the handshake, or a malicious site can open a socket using the user's cookies (Cross-Site WebSocket Hijacking).",
        ),
      ]),
      sec('caching', t('الـ Caching', 'Caching'), [
        table(
          [t('الداتا', 'Data'), t('فين', 'Where'), 'TTL', t('ليه', 'Why')],
          [t('آخر 50 رسالة لكل محادثة نشيطة', 'Last 50 messages per active conversation'), 'Redis list (LPUSH + LTRIM)', '1h', t('فتح المحادثة أكتر عملية قراية', 'Opening a conversation is the most common read')],
          [t('أعضاء الجروب', 'Group members'), 'Redis set', t('5 دقائق + invalidate', '5 min + invalidate'), t('الـ fan-out بيحتاجها لكل رسالة', 'Fan-out needs it for every message')],
          [t('الـ session registry', 'Session registry'), 'Redis hash', t('60 ثانية تتجدد', '60s, refreshed'), t('مين متوصل على أنهي gateway', 'Which gateway holds which user')],
          [t('الـ presence', 'Presence'), 'Redis key', '60s', t('لو الـ heartbeat وقف المستخدم يبقى offline أوتوماتيك', 'If heartbeats stop the user becomes offline automatically')],
        ),
        p(
          "الـ client نفسه cache مهم جداً: التطبيق بيخزن الرسايل في SQLite محلي. الـ server بيبعت بس اللي بعد آخر seq عند الجهاز. ده سبب إن WhatsApp بيفتح المحادثات فوراً حتى من غير نت.",
          "The client itself is a crucial cache: the app stores messages in local SQLite. The server only sends what comes after the device's last seq. That is why WhatsApp opens chats instantly even offline.",
        ),
      ]),
      sec('scalability', t('الـ Scalability', 'Scalability'), [
        ul(
          ["**Gateways**: horizontal. الـ L4 load balancer بيوزع الـ connections الجديدة على الأقل حمل. مفيش sticky sessions مطلوبة لأن الـ registry بيعرف مكان كل حد.", "**Gateways**: horizontal. The L4 load balancer spreads new connections to the least loaded box. No sticky sessions needed because the registry knows where everyone is."],
          ["**Kafka**: 256 partition بالـ key = conversation_id. الـ fan-out workers يزيدوا لحد عدد الـ partitions.", "**Kafka**: 256 partitions keyed by conversation_id. Fan-out workers scale up to the partition count."],
          ["**Cassandra**: بنزود nodes والـ consistent hashing بيوزع الـ partitions تلقائياً.", "**Cassandra**: add nodes and consistent hashing redistributes partitions automatically."],
          ["**Seq counters**: Redis Cluster مقسم بالـ conversation_id؛ 70k INCR/s حاجة بسيطة على 6 shards.", "**Seq counters**: Redis Cluster sharded by conversation_id; 70k INCR/s is easy on 6 shards."],
          ["**Multi-region**: كل مستخدم له home region. المحادثة ليها owner region (region أول واحد بدأها)؛ الرسايل بتتكتب هناك وتتعمل replication async للتانية.", "**Multi-region**: each user has a home region. A conversation has an owner region (its creator's); messages are written there and replicated asynchronously elsewhere."],
        ),
        h("Group chat الكبير", "Large group chats"),
        p(
          "جروب 500 عضو = كل رسالة تتحول لـ 500 delivery. لو فيه 100 رسالة في الدقيقة دي 50k delivery/دقيقة لجروب واحد. الحل: الـ fan-out worker بيجمع الأعضاء حسب الـ gateway ويبعت **batch واحد لكل gateway** بدل 500 call. ولجروبات أكبر (channels بآلاف) بنتحول لـ pull model: الـ client بيعمل subscribe على topic والـ gateway بيعمل broadcast محلي.",
          "A 500-member group turns each message into 500 deliveries. At 100 messages per minute that is 50k deliveries per minute for one group. The fix: the fan-out worker groups members by gateway and sends **one batch per gateway** instead of 500 calls. For much larger groups (channels with thousands) we switch to a pull model: clients subscribe to a topic and the gateway broadcasts locally.",
        ),
      ]),
      sec('performance', t('الـ Performance', 'Performance'), [
        ul(
          ["Gateway مكتوب بـ Go أو Elixir أو Node مع `uWebSockets.js` — كل socket idle بياخد ~10-20KB RAM. 100k socket ≈ 2GB.", "Gateways written in Go, Elixir or Node with `uWebSockets.js` — each idle socket costs ~10–20 KB RAM. 100k sockets ≈ 2 GB."],
          ["ضبط الـ kernel: `ulimit -n 1048576`، `net.ipv4.ip_local_port_range`، و `tcp_keepalive` — من غيرهم الـ box هيقف عند 65k.", "Kernel tuning: `ulimit -n 1048576`, `net.ipv4.ip_local_port_range`, and `tcp_keepalive` — without them a box stalls around 65k."],
          ["Binary protocol (Protobuf) بدل JSON بيوفر ~40% bandwidth على الموبايل.", "A binary protocol (Protobuf) instead of JSON saves ~40% bandwidth on mobile."],
          ["الـ typing indicator مش بيعدي على Kafka ولا DB — بيروح gateway → registry → gateway مباشرة، ومحدود بـ frame واحد كل 3 ثواني.", "Typing indicators skip Kafka and the DB — they go gateway → registry → gateway directly, throttled to one frame per 3 seconds."],
        ),
      ]),
      sec('bottlenecks', t('الـ Bottlenecks', 'Bottlenecks'), [
        table(
          [t('Bottleneck', 'Bottleneck'), t('العَرَض', 'Symptom'), t('الحل', 'Mitigation')],
          [t('Reconnect storm بعد deploy', 'Reconnect storm after a deploy'), t('مليون client بيعملوا reconnect في نفس الثانية', 'A million clients reconnect in the same second'), t('drain تدريجي + jittered exponential backoff على الـ client', 'Gradual drain + jittered exponential backoff on the client')],
          [t('جروب hot', 'Hot group'), t('partition واحدة في Kafka/Cassandra عليها ضغط', 'One Kafka/Cassandra partition overloaded'), t('batching لكل gateway، و bucket أصغر للجروبات النشيطة', 'Per-gateway batching, smaller buckets for busy groups')],
          [t('Presence fan-out', 'Presence fan-out'), t('كل online/offline بيتبعت لكل الأصدقاء', 'Every online/offline change goes to all contacts'), t('presence lazy: بس للمحادثات المفتوحة على الشاشة', 'Lazy presence: only for conversations open on screen')],
          [t('Session registry', 'Session registry'), t('333k heartbeat/s لو كلهم كتبوا في Redis', '333k heartbeats/s if all wrote to Redis'), t('الـ gateway يجدد الـ TTL كل 30 ثانية بـ pipeline لكل الـ users عنده', 'The gateway refreshes TTLs every 30s in one pipeline for all its users')],
        ),
      ]),
      sec('failures', t('سيناريوهات الفشل', 'Failure scenarios'), [
        ul(
          ["**Gateway وقع**: كل الـ clients عليه هيعملوا reconnect (مع backoff) على gateway تاني، ويبعتوا `sync since lastSeq`. مفيش رسايل بتضيع لأنها في Cassandra.", "**A gateway dies**: its clients reconnect (with backoff) to another gateway and send `sync since lastSeq`. Nothing is lost because messages are in Cassandra."],
          ["**الـ registry entry قديم**: الـ fan-out بعت لـ gateway المستخدم مش عليه. الـ gateway بيرد `NOT_HERE` فالـ worker يمسح الـ entry ويبعت push.", "**Stale registry entry**: fan-out targets a gateway the user left. The gateway replies `NOT_HERE`; the worker deletes the entry and sends a push."],
          ["**Kafka متأخر**: الرسايل متخزنة والـ ack اتبعت، بس الـ delivery متأخر. الـ clients لسه بيشوفوا رسايلهم كـ sent ✓ مش delivered — UX صادق.", "**Kafka lag**: messages are stored and acked but delivery is delayed. Senders still see sent, not delivered — honest UX."],
          ["**Redis seq shard وقع**: failover لـ replica؛ ممكن الـ replica متأخرة كام INCR فيتكرر seq. الحماية: Cassandra INSERT بـ `IF NOT EXISTS` (LWT) على الـ seq، أو نبدأ الـ counter بعد الـ failover من `max(seq)+1000`.", "**Redis seq shard fails**: failover to a replica that may lag a few INCRs, risking duplicate seqs. Protection: Cassandra `INSERT ... IF NOT EXISTS` (LWT) on seq, or restart the counter after failover at `max(seq)+1000`."],
        ),
        mistake(
          "إنك تعمل ack للـ sender قبل ما الرسالة تتكتب في الـ DB عشان تبان أسرع. لو السيرفر وقع بعدها، المستخدم شايف ✓ والرسالة مش موجودة في أي حتة.",
          "Acking the sender before the message is persisted to look faster. If the server crashes right after, the user sees a tick and the message exists nowhere.",
        ),
      ]),
      sec('tradeoffs', t('الـ Trade-offs', 'Trade-offs'), [
        table(
          [t('القرار', 'Decision'), t('اخترنا', 'Chosen'), t('البديل', 'Alternative'), t('ليه', 'Why')],
          [t('النقل', 'Transport'), 'WebSocket', 'Long polling / SSE', t('ثنائي الاتجاه وأقل overhead؛ SSE اتجاه واحد', 'Bidirectional, lower overhead; SSE is one-way')],
          [t('الترتيب', 'Ordering'), t('seq لكل محادثة', 'Per-conversation seq'), t('ترتيب global', 'Global order'), t('global order bottleneck ومش محتاجينه', 'Global order is a bottleneck and unnecessary')],
          [t('تخزين الرسايل', 'Message storage'), 'Cassandra/Scylla', 'Postgres', t('write-heavy و partition واضح؛ Postgres محتاج sharding يدوي', 'Write-heavy with a clear partition; Postgres needs manual sharding')],
          [t('Push vs pull للجروبات', 'Push vs pull for groups'), t('push لحد 500، pull للـ channels', 'Push up to 500, pull for channels'), t('push دايماً', 'Always push'), t('الـ push بينفجر مع الأعداد الكبيرة', 'Push explodes at large sizes')],
        ),
      ]),
      sec('future', t('تحسينات مستقبلية', 'Future improvements'), [
        ul(
          ["End-to-end encryption بالـ Signal protocol (السيرفر يشوف ciphertext بس) — ده بيغير الـ search والـ multi-device.", "End-to-end encryption via the Signal protocol (server sees only ciphertext) — this changes search and multi-device."],
          ["Message search: نسخة من الرسايل في Elasticsearch (لو مفيش E2EE).", "Message search: copy messages into Elasticsearch (when not E2EE)."],
          ["Voice/video calls عن طريق WebRTC و TURN servers.", "Voice/video calls via WebRTC and TURN servers."],
          ["Tiered storage: الرسايل الأقدم من سنة تتنقل لـ object storage أرخص.", "Tiered storage: messages older than a year move to cheaper object storage."],
        ),
      ]),
    ],
    quiz: [
      {
        q: t("ليه بنستخدم seq لكل محادثة بدل الـ timestamp للترتيب؟", "Why use a per-conversation seq instead of timestamps for ordering?"),
        options: [
          t("لأن الـ timestamp بياخد مساحة أكبر", "Timestamps use more storage"),
          t("لأن ساعات السيرفرات بتختلف (clock skew) فالترتيب ممكن يبقى غلط", "Server clocks drift (clock skew), so ordering can be wrong"),
          t("لأن Cassandra مابتدعمش timestamps", "Cassandra does not support timestamps"),
          t("عشان الرسايل تبقى encrypted", "To keep messages encrypted"),
        ],
        answer: 1,
        explanation: t("الـ seq من counter atomic واحد بيدي ترتيب كامل جوه المحادثة مهما اختلفت الساعات.", "A seq from a single atomic counter gives a total order within the conversation regardless of clock drift."),
        difficulty: 'intermediate',
      },
      {
        q: t("الـ client بعت رسالة، والشبكة قطعت قبل الـ ack. إيه اللي يمنع التكرار لما يعيد الإرسال؟", "The client sent a message and the network dropped before the ack. What prevents a duplicate on retry?"),
        options: [
          t("الـ TCP بيمنع التكرار", "TCP prevents duplicates"),
          t("الـ seq", "The seq"),
          t("الـ clientMsgId اللي السيرفر بيعمل عليه dedupe", "The clientMsgId the server dedupes on"),
          t("Kafka exactly-once", "Kafka exactly-once"),
        ],
        answer: 2,
        explanation: t("الـ TCP connection الجديدة مالهاش علاقة بالقديمة؛ الـ idempotency key اللي الـ client ولّده هو اللي بيخلي الـ retry آمن.", "A new TCP connection knows nothing of the old one; the client-generated idempotency key is what makes retries safe."),
        difficulty: 'intermediate',
      },
      {
        q: t("إمتى الـ fan-out worker يبعت push notification؟", "When does the fan-out worker send a push notification?"),
        options: [
          t("لكل رسالة", "For every message"),
          t("لما مايلاقيش session للمستخدم في الـ registry أو الـ gateway يرد NOT_HERE", "When no session exists in the registry or the gateway replies NOT_HERE"),
          t("لما الرسالة تتقرا", "When the message is read"),
          t("مرة كل ساعة", "Once per hour"),
        ],
        answer: 1,
        explanation: t("المستخدم الأونلاين بياخد الرسالة على الـ socket؛ الـ push للي مش متوصل بس.", "Online users receive the message over the socket; push is only for disconnected users."),
        difficulty: 'beginner',
      },
      {
        q: t("ليه الـ receipts بتبقى cumulative (upToSeq)؟", "Why are receipts cumulative (upToSeq)?"),
        options: [
          t("عشان تقلل عدد الـ frames والكتابات بشكل كبير", "To drastically reduce frames and writes"),
          t("عشان الـ security", "For security"),
          t("عشان WebSocket مابيدعمش رسايل صغيرة", "WebSockets cannot carry small messages"),
          t("مالهاش فايدة", "No benefit"),
        ],
        answer: 0,
        explanation: t("قراية 200 رسالة = تحديث واحد لـ last_read_seq بدل 200 كتابة.", "Reading 200 messages = one update to last_read_seq instead of 200 writes."),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Gap detection على الـ client', 'Client-side gap detection'),
        difficulty: 'advanced',
        requirements: [
          t("اكتب class بيستقبل رسايل بـ seq ويطلعها بالترتيب بس.", "Write a class that receives messages with seq and emits them strictly in order."),
          t("لو فيه gap، استنى 2 ثانية وبعدين نادي `fetchRange(from, to)`.", "If there is a gap, wait 2 seconds then call `fetchRange(from, to)`."),
          t("تجاهل الرسايل المكررة (seq أقل من أو يساوي آخر seq اتعرض).", "Ignore duplicates (seq less than or equal to the last emitted seq)."),
        ],
        hints: [t("استخدم Map للرسايل المستنية (buffer).", "Use a Map as a pending buffer.")],
        expected: t("استقبال 1,2,4,3 يطلع 1,2,3,4. استقبال 1,3 وبس يعمل fetchRange(2,2) بعد 2 ثانية.", "Receiving 1,2,4,3 emits 1,2,3,4. Receiving only 1,3 calls fetchRange(2,2) after 2 seconds."),
        solution: {
          lang: 'typescript',
          code: `type Msg = { seq: number; body: string };

class OrderedInbox {
  private pending = new Map<number, Msg>();
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private lastSeq: number,
    private emit: (m: Msg) => void,
    private fetchRange: (from: number, to: number) => Promise<Msg[]>,
  ) {}

  receive(m: Msg) {
    if (m.seq <= this.lastSeq || this.pending.has(m.seq)) return; // duplicate
    this.pending.set(m.seq, m);
    this.drain();
  }

  private drain() {
    while (this.pending.has(this.lastSeq + 1)) {
      const next = this.pending.get(this.lastSeq + 1)!;
      this.pending.delete(next.seq);
      this.lastSeq = next.seq;
      this.emit(next);
    }
    if (this.pending.size && !this.timer) {
      this.timer = setTimeout(() => this.fillGap(), 2000);
    } else if (!this.pending.size && this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private async fillGap() {
    this.timer = null;
    const minPending = Math.min(...this.pending.keys());
    const missing = await this.fetchRange(this.lastSeq + 1, minPending - 1);
    missing.forEach((m) => this.pending.set(m.seq, m));
    // gaps the server does not know about are skipped
    if (!this.pending.has(this.lastSeq + 1)) this.lastSeq = minPending - 1;
    this.drain();
  }
}`,
        },
        explanation: t(
          "الـ buffer بيحجز الرسايل اللي جت بدري. الـ timer بيدي فرصة للرسايل المتأخرة توصل لوحدها قبل ما نعمل REST call. لو السيرفر معندوش الـ seq (gap حقيقي من write فاشل) بنعديه — gaps مسموحة، reordering لأ.",
          "The buffer holds early messages. The timer gives late messages a chance to arrive on their own before a REST call. If the server lacks the seq (a real gap from a failed write) we skip it — gaps are allowed, reordering is not.",
        ),
      },
    ],
    interview: [
      {
        q: t("صمم WhatsApp. ركز على إزاي رسالة بتوصل من A لـ B.", "Design WhatsApp. Focus on how a message travels from A to B."),
        a: t(
          "A متوصل بـ WebSocket على gateway. بيبعت الرسالة مع clientMsgId. الـ Message Service بيشيك الـ dedupe، ياخد seq بـ INCR على counter المحادثة، يكتب في Cassandra بـ QUORUM، ينشر على Kafka بالـ key = conversation_id، ويرجع ack (✓). Fan-out worker بيقرا من Kafka، يجيب أعضاء المحادثة، يدور على sessions بتاعة B في Redis registry، ويبعت للـ gateway بتاعه بـ gRPC. B بيرد delivered receipt (✓✓) اللي بتتحدث في last_delivered_seq وتتبعت لـ A. لو B offline، push عن طريق FCM/APNs ولما يرجع يعمل sync من آخر seq عنده.",
          "A holds a WebSocket to a gateway and sends the message with a clientMsgId. The Message Service checks dedupe, takes a seq via INCR on the conversation counter, writes to Cassandra at QUORUM, publishes to Kafka keyed by conversation_id, and acks (one tick). A fan-out worker consumes, resolves members, looks up B's sessions in the Redis registry, and delivers to B's gateway via gRPC. B replies with a delivered receipt (two ticks), stored as last_delivered_seq and relayed to A. If B is offline, push via FCM/APNs; on reconnect B syncs from its last seq.",
        ),
        level: 'mid',
        kind: 'system-design',
        followUps: [
          t("إزاي تعرف B متوصل على أنهي gateway؟", "How do you know which gateway B is on?"),
          t("إيه اللي يحصل لو B عنده موبايل و web؟", "What if B has both a phone and a web session?"),
        ],
        mistakes: [
          t("استخدام HTTP polling كل ثانية — 10 مليون مستخدم × 1 req/s = 10M QPS على الفاضي.", "Using HTTP polling every second — 10M users × 1 req/s = 10M QPS of waste."),
          t("ترتيب بالـ timestamp.", "Ordering by timestamp."),
        ],
      },
      {
        q: t("عملت deploy للـ gateways، وفجأة الـ CPU في كل حتة 100% والـ auth service وقع. إيه اللي حصل؟", "You deployed the gateways and suddenly CPU is 100% everywhere and the auth service fell over. What happened?"),
        a: t(
          "Thundering herd: كل الـ clients على الـ gateways اللي اتقفلت عملوا reconnect في نفس اللحظة، وكل reconnect = JWT verify + registry write + sync query. الحل: (1) rolling deploy ببطء مع connection draining — الـ gateway يبعت `{type:'reconnect', after: random(0..60s)}` بدل ما يقفل فجأة. (2) exponential backoff مع full jitter على الـ client. (3) الـ JWT verify يكون local (public key) مش call للـ auth service. (4) الـ sync يبقى incremental بالـ seq.",
          "Thundering herd: every client on the stopped gateways reconnected at once, and each reconnect means JWT verification, a registry write and a sync query. Fixes: (1) slow rolling deploys with connection draining — the gateway sends `{type:'reconnect', after: random(0..60s)}` instead of closing abruptly. (2) Exponential backoff with full jitter on clients. (3) Verify JWTs locally (public key) rather than calling the auth service. (4) Incremental sync by seq.",
        ),
        level: 'advanced',
        kind: 'debugging',
        followUps: [t("إزاي تعمل deploy من غير ما تقطع حد خالص؟", "How could you deploy without disconnecting anyone?")],
        mistakes: [t("زيادة السيرفرات بس من غير ما تعالج السبب (التزامن).", "Only adding servers without addressing the synchronization cause.")],
      },
      {
        q: t("إزاي تعمل presence لـ 10 مليون مستخدم من غير ما تغرق الـ system؟", "How do you build presence for 10M users without drowning the system?"),
        a: t(
          "الـ presence ephemeral: key في Redis بـ TTL 60 ثانية بيتجدد مع الـ heartbeat؛ لو الـ TTL خلص يبقى offline و last_seen = آخر تجديد. المشكلة في الـ fan-out: لو كل تغيير بيتبعت لكل الـ contacts (متوسط 200) ده ملايين events. الحل: lazy presence — الـ client يعمل subscribe على presence بتاع المحادثات المفتوحة على الشاشة بس، ويسأل عن الباقي on-demand. وكمان debounce: مابنعلنش offline إلا بعد 30 ثانية عشان النت المتقطع.",
          "Presence is ephemeral: a Redis key with a 60s TTL refreshed by heartbeats; when it expires the user is offline and last_seen = the last refresh. The problem is fan-out: broadcasting every change to all contacts (avg 200) means millions of events. Fix: lazy presence — clients subscribe only to presence for conversations visible on screen and query the rest on demand. Plus debounce: only announce offline after 30s to absorb flaky networks.",
        ),
        level: 'advanced',
        kind: 'system-design',
        mistakes: [t("تخزين الـ presence في Postgres وتحديثه مع كل heartbeat.", "Storing presence in Postgres and updating it on every heartbeat.")],
      },
    ],
    related: ['case-studies-notifications', 'case-studies-auth-system', 'case-studies-file-storage', 'sd-interview-chat', 'sd-interview-notifications', 'caching-messaging', 'distributed', 'scalability'],
    realWorld: [
      t("WhatsApp بيستخدم Erlang على FreeBSD وكان شايل 2 مليون connection على سيرفر واحد.", "WhatsApp used Erlang on FreeBSD and famously held 2M connections on a single server."),
      t("Discord خزن تريليونات الرسايل في ScyllaDB بنفس الـ partition key (channel_id, bucket).", "Discord stores trillions of messages in ScyllaDB using the same (channel_id, bucket) partition key."),
      t("Slack بيستخدم gateway servers وبيعمل fan-out على channels بآلاف الأعضاء.", "Slack runs gateway servers and fans out to channels with thousands of members."),
      t("تطبيقات خدمة العملاء (live chat) في البنوك وشركات التوصيل بتستخدم نفس الـ architecture على حجم أصغر.", "Customer-support live chat in banks and delivery companies uses the same architecture at smaller scale."),
    ],
  },
];
export default lessons;
