import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'sd-interview-chat',
    title: t('تمرين: صمم تطبيق Chat زي WhatsApp', 'Practice: Design a Chat App like WhatsApp'),
    summary: t(
      'Walk-through كامل: WebSockets و connection gateway، الـ message ordering، الـ delivery receipts، الـ offline delivery، الـ group chat، الـ presence، وتخزين الرسايل.',
      'A full walk-through: WebSockets and a connection gateway, message ordering, delivery receipts, offline delivery, group chat, presence, and message storage.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    prerequisites: ['sd-interview-framework', 'sd-interview-estimation'],
    objectives: [
      t('تصمم طبقة real-time بـ WebSockets تتحمل ملايين الـ connections', 'Design a WebSocket real-time layer that holds millions of connections'),
      t('تضمن ترتيب الرسايل وتوصيلها (sent / delivered / read) حتى لليوزر الـ offline', 'Guarantee message ordering and delivery (sent / delivered / read) even to offline users'),
      t('تختار storage مناسب لـ write-heavy time-ordered data', 'Choose storage suited to write-heavy, time-ordered data'),
    ],
    sections: [
      sec('requirements', t('1. توضيح المتطلبات', '1. Clarify requirements'), [
        p(
          "زي ما شفنا في [[sd-interview-framework]]، أول 5 دقايق للأسئلة. بص، \"صمم WhatsApp\" واسع جدًا؛ لازم تحدد الـ scope مع الإنترفيور قبل ما ترسم أي box.",
          'As in [[sd-interview-framework]], spend the first 5 minutes on questions. "Design WhatsApp" is very broad; agree on scope with the interviewer before drawing any box.',
        ),
        h('Functional', 'Functional'),
        ul(
          ['محادثات 1:1 وجروبات (لحد 500 عضو)', '1:1 chats and groups (up to 500 members)'],
          ['حالة الرسالة: sent ✓، delivered ✓✓، read', 'Message status: sent, delivered, read'],
          ['اليوزر الـ offline يستلم الرسايل لما يرجع', 'Offline users receive messages when they reconnect'],
          ['الـ Presence: أونلاين / آخر ظهور', 'Presence: online / last seen'],
          ['أكتر من جهاز (موبايل + web)', 'Multi-device (phone + web)'],
        ),
        h('Non-functional', 'Non-functional'),
        ul(
          ['Latency أقل من 200ms للرسالة لما الاتنين online', 'Under 200ms message latency when both are online'],
          ['مفيش رسالة تضيع، والترتيب صح جوه المحادثة', 'No message loss, correct ordering within a conversation'],
          ['High availability؛ الـ presence ممكن يبقى eventually consistent', 'High availability; presence may be eventually consistent'],
        ),
        info(
          'خارج الـ scope (قولها صراحة): voice/video calls، الـ end-to-end encryption بالتفصيل (اذكر إنها موجودة والسيرفر بيشوف ciphertext بس)، والـ media processing.',
          'Out of scope (say it explicitly): voice/video calls, end-to-end encryption in detail (mention it exists and the server only sees ciphertext), and media processing.',
        ),
      ]),
      sec('estimation', t('2. التقديرات', '2. Estimation'), [
        p(
          "نفترض 500 مليون DAU، كل يوزر بيبعت 40 رسالة/يوم. خلي بالك الأرقام دي بتغير قرارات، مش للزينة (راجع [[sd-interview-estimation]]).",
          'Assume 500M DAU, each sending 40 messages/day. These numbers must drive decisions, not decorate (see [[sd-interview-estimation]]).',
        ),
        table(
          [t('المقياس', 'Metric'), t('الحساب', 'Calculation'), t('النتيجة', 'Result')],
          ['Messages/day', '500M × 40', '20B'],
          ['Write QPS avg', '20B / 100k s', '~200k/s'],
          ['Peak QPS', '× 3', '~600k/s'],
          ['Storage/day', '20B × 100 B', '~2 TB/day'],
          ['Concurrent connections', t('~40% من الـ DAU online', '~40% of DAU online'), '~200M'],
          ['Gateway servers', t('~100k connection للسيرفر', '~100k connections per server'), '~2,000+'],
        ),
        tip(
          'الرقم اللي بيحدد المعمارية هنا هو **200 مليون connection مفتوحة**، مش الـ QPS. ده اللي بيبرر طبقة gateway منفصلة stateful.',
          'The number that shapes the architecture is **200M open connections**, not QPS. That justifies a separate, stateful gateway tier.',
        ),
      ]),
      sec('api-data', t('3. الـ API والـ data model', '3. API and data model'), [
        p(
          "الـ client بيفتح **WebSocket** واحد طويل العمر (HTTP polling هيبقى مكلف جدًا بـ 200M يوزر). الرسايل بتتبعت كـ frames JSON (أو protobuf لتوفير الـ bandwidth). الـ history والـ media بـ REST عادي.",
          'The client opens a single long-lived **WebSocket** (HTTP polling would be prohibitively expensive at 200M users). Messages travel as JSON frames (or protobuf to save bandwidth). History and media use regular REST.',
        ),
        code('json', `
          // client -> server
          { "type": "send", "clientMsgId": "c-7f3a", "convId": "conv_12", "body": "<ciphertext>" }

          // server -> sender (ack: persisted)
          { "type": "ack", "clientMsgId": "c-7f3a", "msgId": "m_884120", "seq": 1042 }

          // server -> recipient
          { "type": "message", "convId": "conv_12", "msgId": "m_884120", "seq": 1042, "from": "u_1", "body": "<ciphertext>" }

          // recipient -> server
          { "type": "receipt", "convId": "conv_12", "upToSeq": 1042, "status": "read" }
        `, {
          notes: [
            ['2', 'الـ `clientMsgId` بيولّده الـ client عشان الـ retry مايعملش رسالة مكررة (idempotency).', 'The client-generated `clientMsgId` makes retries idempotent (no duplicate messages).'],
            ['5', 'الـ `seq` رقم متسلسل **لكل conversation** — ده مصدر الترتيب مش الـ timestamp.', '`seq` is a per-**conversation** sequence number — the source of ordering, not timestamps.'],
            ['11', 'الـ receipt بـ `upToSeq` بيأكد كل اللي قبله مرة واحدة بدل receipt لكل رسالة.', 'A receipt with `upToSeq` acknowledges everything before it at once instead of per message.'],
          ],
        }),
        code('sql', `
          -- Cassandra-style wide-row table: partition = conversation, clustered by seq
          CREATE TABLE messages (
            conv_id   text,
            bucket    int,          -- e.g. month, keeps partitions bounded
            seq       bigint,
            msg_id    text,
            sender_id text,
            body      blob,
            sent_at   timestamp,
            PRIMARY KEY ((conv_id, bucket), seq)
          ) WITH CLUSTERING ORDER BY (seq DESC);

          -- per-user inbox state
          -- user_conversations(user_id, conv_id, last_read_seq, last_delivered_seq, muted)
        `, {
          notes: [
            ['10', 'الـ partition key مركب من المحادثة + bucket زمني عشان المحادثات القديمة الطويلة ماتعملش partition ضخم.', 'Composite partition key of conversation + time bucket so long-lived chats do not create huge partitions.'],
          ],
        }),
        p(
          "ليه Cassandra/ScyllaDB (أو HBase زي Facebook Messenger)؟ الـ workload **write-heavy** جدًا (600k/s)، والـ access pattern الأساسي \"هات آخر 50 رسالة في المحادثة دي\" = range scan على partition واحد. ده بالظبط اللي الـ wide-column stores ممتازة فيه، وبتعمل scale أفقي بسهولة.",
          'Why Cassandra/ScyllaDB (or HBase, as Facebook Messenger used)? The workload is extremely **write-heavy** (600k/s), and the main access pattern, "fetch the last 50 messages in this conversation", is a range scan on one partition. That is exactly what wide-column stores excel at, and they scale horizontally with ease.',
        ),
      ]),
      sec('high-level', t('4. التصميم العام', '4. High-level design'), [
        diagram(`
          flowchart LR
            A["Client A"] <-->|WebSocket| G1["Gateway 1"]
            B["Client B"] <-->|WebSocket| G2["Gateway 2"]
            G1 --> CS["Chat service"]
            CS --> SEQ["Sequencer per conv"]
            CS --> DB[("Messages store")]
            CS --> R[("Session registry: user -> gateway")]
            CS --> MQ["Message bus"]
            MQ --> G2
            CS --> PN["Push notification service"]
            PN --> APNS["APNs / FCM"]
        `),
        ol(
          ['A بيبعت `send` على الـ WebSocket لـ Gateway 1.', 'A sends `send` over the WebSocket to Gateway 1.'],
          ['Gateway 1 بيمرره للـ Chat service (stateless).', 'Gateway 1 forwards it to the stateless Chat service.'],
          ['الـ Chat service بياخد `seq` للمحادثة، يكتب في الـ DB، ويرجع **ack** لـ A (✓ sent). الـ ack بعد الكتابة الـ durable بس.', 'The Chat service obtains a `seq` for the conversation, writes to the DB, and returns an **ack** to A (sent). The ack only follows a durable write.'],
          ['يسأل الـ session registry (Redis): B متوصل بأنهي gateway؟', 'It asks the session registry (Redis): which gateway is B connected to?'],
          ['لو online: يبعت عبر الـ bus لـ Gateway 2 ⇒ B. B يرد بـ receipt ⇒ A يشوف ✓✓.', 'If online: route via the bus to Gateway 2 => B. B replies with a receipt => A sees delivered.'],
          ['لو offline: push notification عبر APNs/FCM، والرسالة مستنية في الـ DB.', 'If offline: push notification via APNs/FCM; the message waits in the DB.'],
        ),
        best(
          'الـ gateways **stateful** (ماسكة connections) بس **dumb**: مفيش business logic فيها. كده تقدر تعمل deploy للـ chat service كل يوم من غير ما تقطع 200 مليون connection.',
          'Gateways are **stateful** (they hold connections) but **dumb**: no business logic. That lets you deploy the chat service daily without dropping 200M connections.',
        ),
      ]),
      sec('deep-dives', t('5. الـ deep dives', '5. Deep dives'), [
        h('الترتيب (Ordering)', 'Ordering'),
        p(
          "الـ timestamps مش موثوقة (ساعات الأجهزة والسيرفرات مختلفة). الحل: **sequence number لكل conversation** بيتولد من مصدر واحد: مثلًا `INCR conv:{id}:seq` في Redis، أو routing كل رسايل المحادثة لنفس الـ partition في Kafka (partition key = conv_id) فيبقى الترتيب مضمون جوه الـ partition. الـ client بيعرض بالـ `seq`، ولو لقى فجوة (عنده 1040 وجاله 1042) بيطلب 1041 من الـ history API.",
          'Timestamps are unreliable (device and server clocks differ). The fix: a **per-conversation sequence number** from a single source: e.g. `INCR conv:{id}:seq` in Redis, or routing all of a conversation\'s messages to one Kafka partition (partition key = conv_id) so order is guaranteed within it. The client renders by `seq`, and on a gap (has 1040, receives 1042) it fetches 1041 from the history API.',
        ),
        h('التوصيل للـ offline والـ multi-device', 'Offline and multi-device delivery'),
        p(
          "بدل ما نخزن \"queue لكل يوزر\"، كل device بيحتفظ بـ `last_synced_seq` لكل محادثة. لما الجهاز يتوصل بيبعت \"أنا عندي لحد كذا\" والسيرفر يرجعله الفرق. ده بيخلي الـ multi-device سهل (كل جهاز cursor بتاعه) وبيحول المشكلة لـ **sync** بدل push موثوق 100%.",
          'Instead of storing "a queue per user", each device keeps `last_synced_seq` per conversation. On reconnect it says "I have up to X" and the server returns the delta. This makes multi-device simple (each device has its own cursor) and turns the problem into **sync** instead of 100%-reliable push.',
        ),
        h('الجروبات', 'Groups'),
        p(
          "جروب 500 عضو: الرسالة **بتتخزن مرة واحدة** (partition المحادثة)، والـ fan-out بيحصل على مستوى **التوصيل** بس: الـ chat service يجيب الأعضاء (cached)، يجمعهم حسب الـ gateway، ويبعت message واحدة لكل gateway فيها قائمة المستلمين. الـ read receipts في الجروبات الكبيرة بتتجمع (aggregate) عشان ماتعملش 500 × 500 event.",
          'A 500-member group: the message is **stored once** (the conversation partition), and fan-out happens only at **delivery**: the chat service fetches members (cached), groups them by gateway, and sends one message per gateway with the recipient list. Read receipts in large groups are aggregated to avoid 500 × 500 events.',
        ),
        h('Presence', 'Presence'),
        p(
          "الـ gateway بيعمل heartbeat كل 30 ثانية ويحدث `presence:{user}` في Redis بـ TTL 60 ثانية. انتهى الـ TTL ⇒ offline و last seen. الـ presence مش بيتبعت لكل الـ contacts مع كل تغيير (ده fan-out رهيب)؛ بيتبعت بس للناس اللي **فاتحين المحادثة** معاك دلوقتي (subscribe on view).",
          'The gateway heartbeats every 30 seconds, updating `presence:{user}` in Redis with a 60-second TTL. TTL expiry => offline and last seen. Presence is not pushed to all contacts on every change (a terrible fan-out); it goes only to people **currently viewing** a chat with you (subscribe on view).',
        ),
        warn(
          'الـ reconnect storm: لو gateway وقع، 100k client هيعملوا reconnect في نفس الثانية. لازم الـ clients تعمل **exponential backoff + jitter**، والـ LB يوزعهم على باقي الـ gateways.',
          'Reconnect storms: if a gateway dies, 100k clients reconnect in the same second. Clients must use **exponential backoff + jitter**, and the LB spreads them across the remaining gateways.',
        ),
      ]),
      sec('tradeoffs', t('6. الـ trade-offs والأخطاء الشائعة', '6. Trade-offs and common mistakes'), [
        table(
          [t('القرار', 'Decision'), t('اخترنا', 'Chosen'), t('البديل والتمن', 'Alternative and cost')],
          ['Transport', 'WebSocket', t('Long polling: أبسط بس overhead عالي جدًا', 'Long polling: simpler but very high overhead')],
          ['Ordering', t('seq لكل محادثة', 'Per-conversation seq'), t('Global order: bottleneck ومش محتاجينه', 'Global order: a bottleneck we do not need')],
          ['Storage', 'Wide-column', t('Postgres sharded: ممكن بس الـ write volume صعب', 'Sharded Postgres: possible but the write volume is hard')],
          ['Group fan-out', t('وقت التوصيل', 'At delivery'), t('Fan-out on write لكل inbox: تخزين × 500', 'Fan-out on write per inbox: storage × 500')],
        ),
        mistake(
          'إنك تبعت الـ ack للـ sender قبل ما الرسالة تتكتب durable. لو السيرفر وقع، الـ sender شايف ✓ والرسالة ضاعت.',
          'Acking the sender before the message is durably written. If the server crashes, the sender sees a tick and the message is lost.',
        ),
        mistake(
          'إنك تعتمد على `created_at` للترتيب أو تحاول تعمل global ordering لكل الرسايل في السيستم.',
          'Relying on `created_at` for ordering, or attempting global ordering across all messages in the system.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه الـ WebSocket gateways بتتفصل عن الـ chat service؟', 'Why are WebSocket gateways separated from the chat service?'),
        options: [
          t('عشان الـ gateways أسرع في الكتابة للداتابيز', 'Because gateways write to the DB faster'),
          t('عشان الـ deploy للـ business logic مايقطعش ملايين الـ connections', 'So deploying business logic does not drop millions of connections'),
          t('عشان WebSocket مش بيشتغل مع load balancers', 'Because WebSocket does not work with load balancers'),
          t('مفيش سبب، ده تفضيل شخصي', 'No reason; it is personal preference'),
        ],
        answer: 1,
        explanation: t('الـ gateways stateful وماسكة connections طويلة؛ عزلها عن الـ logic اللي بيتغير كتير بيحمي الـ connections.', 'Gateways are stateful with long-lived connections; isolating them from frequently changing logic protects those connections.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه أنسب مصدر لترتيب الرسايل جوه محادثة؟', 'What is the best source of message ordering within a conversation?'),
        options: [t('ساعة جهاز المرسل', 'The sender device clock'), t('ساعة السيرفر', 'The server clock'), t('Sequence number لكل محادثة من مصدر واحد', 'A per-conversation sequence number from a single source'), 'UUID v4'],
        answer: 2,
        explanation: t('الساعات بتختلف وبتنحرف؛ الـ seq المتولد من مصدر واحد للمحادثة بيدي ترتيب حتمي ويكشف الفجوات.', 'Clocks differ and drift; a seq from a single per-conversation source gives deterministic order and reveals gaps.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في جروب 500 عضو، الرسالة بتتخزن كام مرة في التصميم ده؟', 'In a 500-member group, how many times is a message stored in this design?'),
        options: ['1', '500', '501', t('حسب عدد الـ online', 'Depends on how many are online')],
        answer: 0,
        explanation: t('بتتخزن مرة واحدة في partition المحادثة، والـ fan-out بيحصل وقت التوصيل بس.', 'It is stored once in the conversation partition; fan-out happens only at delivery.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صمم الـ reconnect sync', 'Design the reconnect sync'),
        difficulty: 'advanced',
        requirements: [
          t('جهاز رجع online بعد 3 أيام. اكتب الـ protocol اللي بيجيب بيه الرسايل الناقصة في كل محادثاته.', 'A device comes back online after 3 days. Write the protocol to fetch missed messages across all its conversations.'),
          t('لازم يتعامل مع محادثات فيها آلاف الرسايل الجديدة من غير ما يحمّلهم كلهم مرة واحدة.', 'It must handle conversations with thousands of new messages without loading them all at once.'),
        ],
        hints: [t('خلي الجهاز يبعت map من conv_id لـ last_seq.', 'Have the device send a map of conv_id to last_seq.'), t('فكّر في pagination لكل محادثة وفي ترتيب المحادثات حسب آخر نشاط.', 'Think about per-conversation pagination and ordering conversations by last activity.')],
        expected: t('Protocol من خطوتين: summary للمحادثات اللي اتغيرت، ثم fetch مقسم لكل محادثة بالـ seq.', 'A two-step protocol: a summary of changed conversations, then paginated per-conversation fetches by seq.'),
        solution: { lang: 'json', code: `// 1) client -> server
{ "type": "sync", "cursors": { "conv_12": 1040, "conv_99": 77 } }

// 2) server -> client: what changed (sorted by latest activity)
{ "type": "sync_summary", "changed": [
  { "convId": "conv_12", "latestSeq": 3200, "unread": 2160 },
  { "convId": "conv_55", "latestSeq": 14, "unread": 14 }      // new conversation
] }

// 3) client pulls pages lazily, newest first for the visible chat
GET /conversations/conv_12/messages?beforeSeq=3201&limit=50
// older pages fetched on scroll; background fill for the rest` },
        explanation: t('الـ summary خفيف ويسمح للـ UI يعرض badges فورًا، والرسايل نفسها بتتحمل بالـ seq حسب الحاجة — ده نفس النمط اللي في تطبيقات المراسلة الحقيقية.', 'The summary is light and lets the UI show badges immediately, while messages load by seq on demand — the same pattern real messaging apps use.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تضمن إن الرسالة ماتتكررش لو الـ client عمل retry؟', 'How do you guarantee no duplicate message when the client retries?'),
        a: t('الـ client بيولّد `clientMsgId` ويعيد استخدامه في الـ retry. السيرفر بيعمل dedup بيه (unique per sender+conv في cache بـ TTL أو في الـ DB) ولو اتشاف قبل كده يرجع نفس الـ ack بنفس الـ `msgId` و `seq`.', 'The client generates a `clientMsgId` and reuses it on retry. The server dedupes on it (unique per sender+conv in a TTL cache or the DB) and, if seen, returns the same ack with the same `msgId` and `seq`.'),
        level: 'mid',
        kind: 'system-design',
      },
      {
        q: t('إزاي الـ chat service يعرف B متوصل بأنهي gateway؟', 'How does the chat service know which gateway B is connected to?'),
        a: t('Session registry (Redis) بيتحدث وقت الـ connect/disconnect: `user:B -> [gw-17:conn-3, gw-90:conn-8]` (أكتر من جهاز). بديل: كل gateway يعمل subscribe على channels لليوزرز اللي عنده في pub/sub، والـ chat service ينشر على `user:B` من غير ما يعرف الـ gateway.', 'A session registry (Redis) updated on connect/disconnect: `user:B -> [gw-17:conn-3, gw-90:conn-8]` (multiple devices). Alternative: each gateway subscribes in pub/sub to channels for its connected users, and the chat service publishes to `user:B` without knowing the gateway.'),
        level: 'mid',
        kind: 'system-design',
        followUps: [t('لو الـ registry فيه entry قديم لـ gateway واقع؟', 'What if the registry has a stale entry for a dead gateway?')],
      },
      {
        q: t('الـ E2E encryption بيأثر على التصميم إزاي؟', 'How does E2E encryption affect the design?'),
        a: t('السيرفر بيخزن ويمرر ciphertext بس، فمفيش server-side search ولا moderation على المحتوى، والـ multi-device محتاج encryption لكل جهاز (fan-out للـ keys)، والـ push notifications مش ممكن تعرض النص إلا لو الجهاز فك التشفير محليًا.', 'The server stores and relays ciphertext only, so no server-side search or content moderation; multi-device requires encrypting per device (key fan-out), and push notifications cannot show text unless the device decrypts locally.'),
        level: 'advanced',
        kind: 'system-design',
      },
    ],
    related: ['sd-interview-framework', 'sd-interview-news-feed', 'sd-interview-notifications', 'caching-messaging', 'distributed'],
    realWorld: [
      t('WhatsApp كانت بتشغل ملايين الـ connections على سيرفر Erlang واحد؛ وDiscord بتستخدم Elixir للـ gateways و ScyllaDB لتخزين تريليونات الرسايل.', 'WhatsApp ran millions of connections per Erlang server; Discord uses Elixir for gateways and ScyllaDB to store trillions of messages.'),
      t('Slack و Messenger بيستخدموا نفس فكرة الـ per-channel sequence والـ sync بالـ cursor للـ multi-device.', 'Slack and Messenger use the same per-channel sequence and cursor-based sync idea for multi-device.'),
    ],
  },
  {
    id: 'sd-interview-notifications',
    title: t('تمرين: صمم Notification Service', 'Practice: Design a Notification Service'),
    summary: t(
      'Push و email و SMS من خدمة واحدة: الـ preferences، الـ templates، الـ priorities، الـ rate limiting، الـ retries، الـ deduplication، والـ tracking.',
      'Push, email and SMS from one service: preferences, templates, priorities, rate limiting, retries, deduplication, and tracking.',
    ),
    difficulty: 'advanced',
    minutes: 20,
    prerequisites: ['sd-interview-framework', 'sd-interview-rate-limiter'],
    objectives: [
      t('تصمم pipeline للـ notifications بـ queues منفصلة لكل channel وأولوية', 'Design a notification pipeline with separate queues per channel and priority'),
      t('تتعامل مع الـ providers الخارجية (APNs، FCM، SES، Twilio) وفشلها', 'Handle external providers (APNs, FCM, SES, Twilio) and their failures'),
      t('تمنع الـ spam والتكرار وتحترم تفضيلات اليوزر', 'Prevent spam and duplicates and respect user preferences'),
    ],
    sections: [
      sec('requirements', t('1. المتطلبات والتقديرات', '1. Requirements and estimation'), [
        ul(
          ['Channels: push (iOS/Android)، email، SMS، in-app', 'Channels: push (iOS/Android), email, SMS, in-app'],
          ['أنواع: transactional (OTP، تأكيد طلب) و marketing (عروض)', 'Types: transactional (OTP, order confirmation) and marketing (promotions)'],
          ['احترام الـ opt-out والـ quiet hours لكل يوزر', 'Respect per-user opt-outs and quiet hours'],
          ['Soft real-time: الـ OTP خلال ثواني، والـ marketing ممكن يتأخر دقايق', 'Soft real-time: OTPs within seconds, marketing may lag minutes'],
          ['At-least-once مع dedup؛ مفيش يوزر ياخد نفس الـ OTP مرتين', 'At-least-once with dedup; no user gets the same OTP twice'],
        ),
        p(
          "تقدير: 50 مليون notification/يوم ≈ 600/s متوسط، بس الـ marketing campaigns بتعمل **spikes** (10 مليون في دقايق). ده بيقول إن الـ queues والـ priorities مش رفاهية: لازم الـ OTP مايتحبسش ورا campaign.",
          'Estimate: 50M notifications/day ≈ 600/s average, but marketing campaigns create **spikes** (10M within minutes). That makes queues and priorities essential: an OTP must never be stuck behind a campaign.',
        ),
      ]),
      sec('high-level', t('2. التصميم العام', '2. High-level design'), [
        diagram(`
          flowchart LR
            S["Services: orders, auth, marketing"] --> API["Notification API"]
            API --> V["Validate + dedup + preferences"]
            V --> T["Template render"]
            T --> QH["Queue: high priority"]
            T --> QL["Queue: bulk"]
            QH --> WP["Push workers"]
            QH --> WS["SMS workers"]
            QL --> WE["Email workers"]
            WP --> P1["APNs / FCM"]
            WS --> P2["SMS provider"]
            WE --> P3["Email provider"]
            WP --> LOG[("Delivery log")]
            WE --> LOG
            WS --> LOG
        `),
        code('json', `
          POST /v1/notifications
          {
            "idempotencyKey": "order-9921-confirmed",
            "userId": "u_42",
            "template": "order_confirmed",
            "data": { "orderId": "9921", "total": "350 EGP" },
            "channels": ["push", "email"],
            "priority": "high"
          }
        `, {
          notes: [
            ['3', 'الـ caller بيبعت idempotency key مبني على الحدث نفسه، فلو الـ orders service عمل retry مفيش notification مكررة.', 'The caller sends an idempotency key derived from the event itself, so an orders-service retry never duplicates the notification.'],
            ['5', 'الـ services بتبعت template + data بس؛ الصياغة واللغة مسؤولية خدمة الـ notifications.', 'Services send only template + data; wording and language belong to the notification service.'],
          ],
        }),
      ]),
      sec('deep-dives', t('3. الـ deep dives', '3. Deep dives'), [
        h('Preferences و quiet hours', 'Preferences and quiet hours'),
        p(
          "جدول `user_preferences(user_id, channel, category, enabled)` + timezone. الـ transactional بيتجاهل الـ quiet hours (OTP لازم يوصل)، والـ marketing بيتأجل (delayed queue) لحد الصبح بتوقيت اليوزر. الـ preferences بتتعمل cache لأنها بتتقرا مع كل notification.",
          'A `user_preferences(user_id, channel, category, enabled)` table + timezone. Transactional messages ignore quiet hours (an OTP must arrive), while marketing is deferred (a delayed queue) until morning in the user\'s timezone. Preferences are cached because every notification reads them.',
        ),
        h('Rate limiting و dedup', 'Rate limiting and dedup'),
        p(
          "Dedup بالـ `idempotencyKey` في Redis بـ `SET key NX EX 86400`. وrate limit **لكل يوزر لكل channel** (مثلا مش أكتر من 3 push marketing في اليوم) بنفس أفكار [[sd-interview-rate-limiter]]. وكمان rate limit **للـ provider** نفسه: SMS providers ليهم TPS محدد، فالـ workers بيستخدموا token bucket مشترك.",
          'Dedup on `idempotencyKey` in Redis via `SET key NX EX 86400`. Plus rate limits **per user per channel** (e.g. at most 3 marketing pushes a day) using the ideas from [[sd-interview-rate-limiter]]. And a rate limit **for the provider** itself: SMS providers have fixed TPS, so workers share a token bucket.',
        ),
        h('Retries و fallbacks', 'Retries and fallbacks'),
        p(
          "Provider رجع 5xx أو timeout ⇒ retry بـ exponential backoff، وبعد N محاولات ⇒ dead-letter queue + alert. Provider واقع ⇒ circuit breaker وتحويل لـ provider احتياطي (SMS بالذات). Push token رجع `Unregistered` ⇒ امسحه من `device_tokens` فورًا (مش retry). وممكن **channel fallback**: الـ OTP بالـ push مااتفتحش خلال 30 ثانية ⇒ ابعته SMS.",
          'Provider returns 5xx or times out => retry with exponential backoff; after N attempts => dead-letter queue + alert. Provider down => circuit breaker and switch to a backup provider (especially SMS). A push token returns `Unregistered` => delete it from `device_tokens` immediately (no retry). Also **channel fallback**: an OTP push not opened within 30 seconds => send it by SMS.',
        ),
        tip(
          'اذكر الـ tracking: كل notification ليها status (queued، sent، delivered، opened، failed) في delivery log (ClickHouse أو أي columnar store)، وده اللي الـ marketing بيقيس بيه الـ campaigns.',
          'Mention tracking: every notification has a status (queued, sent, delivered, opened, failed) in a delivery log (ClickHouse or any columnar store); marketing measures campaigns with it.',
        ),
        mistake(
          'queue واحدة لكل حاجة: campaign بـ 10 مليون إيميل هتأخر الـ OTPs بالساعات.',
          'A single queue for everything: a 10M-email campaign delays OTPs by hours.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه الـ OTP والـ marketing في queues منفصلة؟', 'Why are OTPs and marketing in separate queues?'),
        options: [t('عشان الـ OTP مايستناش ورا spike من campaign', 'So OTPs never wait behind a campaign spike'), t('عشان الـ templates مختلفة', 'Because templates differ'), t('عشان التكلفة', 'For cost'), t('مش لازم', 'It is unnecessary')],
        answer: 0,
        explanation: t('الـ isolation بالأولوية بيمنع head-of-line blocking للرسايل الحرجة.', 'Priority isolation prevents head-of-line blocking of critical messages.'),
        difficulty: 'beginner',
      },
      {
        q: t('APNs رجع إن الـ device token مش registered. تعمل إيه؟', 'APNs says the device token is unregistered. What do you do?'),
        options: [t('Retry بعد دقيقة', 'Retry in a minute'), t('امسح الـ token وماتعملش retry', 'Delete the token and do not retry'), t('ابعت SMS دايمًا', 'Always send SMS'), t('تجاهل', 'Ignore it')],
        answer: 1,
        explanation: t('ده خطأ دائم مش transient؛ الـ retry بيضيع resources وممكن الـ provider يعاقبك.', 'It is a permanent, not transient, error; retrying wastes resources and providers may penalize you.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اكتب worker بيحترم الـ quiet hours', 'Write a worker that respects quiet hours'),
        difficulty: 'intermediate',
        requirements: [
          t('لو الـ notification marketing والساعة عند اليوزر بين 22:00 و 08:00، أجّلها لـ 08:00 بتوقيته.', 'If a notification is marketing and the user\'s local time is between 22:00 and 08:00, defer it to 08:00 local time.'),
          t('الـ transactional يتبعت فورًا.', 'Transactional ones are sent immediately.'),
        ],
        hints: [t('استخدم `Intl.DateTimeFormat` بـ `timeZone` لحساب الساعة المحلية.', 'Use `Intl.DateTimeFormat` with `timeZone` to get the local hour.')],
        expected: t('function بترجع `sendNow` أو delay بالـ milliseconds.', 'A function returning `sendNow` or a delay in milliseconds.'),
        solution: { lang: 'typescript', code: `function localHour(now: Date, tz: string): number {
  return Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: tz }).format(now));
}

export function schedule(n: { category: 'transactional' | 'marketing' }, tz: string, now = new Date()) {
  if (n.category === 'transactional') return { sendNow: true as const };
  const h = localHour(now, tz);
  if (h >= 8 && h < 22) return { sendNow: true as const };
  const hoursUntil8 = h >= 22 ? 24 - h + 8 : 8 - h;
  const msIntoHour = now.getUTCMinutes() * 60_000 + now.getUTCSeconds() * 1000;
  return { sendNow: false as const, delayMs: hoursUntil8 * 3_600_000 - msIntoHour };
}` },
        explanation: t('الـ delay بيتحط في delayed queue (SQS delay، BullMQ delayed jobs). حساب الساعة بالـ IANA timezone بيتعامل مع الـ DST صح.', 'The delay feeds a delayed queue (SQS delay, BullMQ delayed jobs). Using the IANA timezone for the hour handles DST correctly.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تبعت campaign لـ 10 مليون يوزر من غير ما توقع السيستم؟', 'How do you send a campaign to 10M users without overwhelming the system?'),
        a: t('Campaign job بيقسم الـ audience على batches (مثلا 1000)، ويحطها في الـ bulk queue بمعدل محكوم (throttled enqueue) يناسب الـ provider limits. الـ workers بتعمل autoscale على طول الـ queue، والـ high-priority queue ليها workers محجوزة.', 'A campaign job splits the audience into batches (e.g. 1,000) and enqueues them into the bulk queue at a throttled rate matching provider limits. Workers autoscale on queue depth, and the high-priority queue has reserved workers.'),
        level: 'mid',
        kind: 'system-design',
      },
      {
        q: t('ليه الـ notification service بياخد template + data بدل النص الجاهز؟', 'Why does the notification service take template + data instead of final text?'),
        a: t('عشان الـ localization (عربي/إنجليزي حسب اليوزر)، والـ consistency في الـ branding، وتعديل الصياغة من غير deploy للـ services، و A/B testing للنصوص.', 'For localization (Arabic/English per user), branding consistency, changing copy without redeploying services, and A/B testing messages.'),
        level: 'junior',
        kind: 'system-design',
      },
    ],
    related: ['sd-interview-chat', 'sd-interview-rate-limiter', 'caching-messaging'],
    realWorld: [
      t('Uber و Airbnb نشروا عن notification platforms داخلية بنفس الفكرة: API موحد، priorities، و channel fallbacks.', 'Uber and Airbnb have written about internal notification platforms on the same idea: a unified API, priorities and channel fallbacks.'),
      t('خدمات زي Novu و Courier و OneSignal بتقدم ده كـ SaaS؛ فهم التصميم بيساعدك تقيمهم.', 'Services like Novu, Courier and OneSignal offer this as SaaS; understanding the design helps you evaluate them.'),
    ],
  },
];
export default lessons;
