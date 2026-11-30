import { t, p, ul, code, diagram, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-encryption',
  title: t('الـ Encryption: Symmetric و Asymmetric و At Rest و In Transit', 'Encryption: Symmetric, Asymmetric, At Rest and In Transit'),
  summary: t(
    'الفرق بين hashing و encoding و encryption و signing، الـ AES-256-GCM صح في Node و Laravel، الـ RSA/ECC والـ key exchange، إزاي الـ TLS بيشتغل، الـ envelope encryption بالـ KMS، وإدارة الـ keys.',
    'Hashing vs encoding vs encryption vs signing, AES-256-GCM done right in Node and Laravel, RSA/ECC and key exchange, how TLS works, envelope encryption with a KMS, and key management.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الـ Cryptography والبيانات', 'Cryptography and Data'),
  prerequisites: ['security-password-hashing'],
  objectives: [
    t('تفرق بين encoding و hashing و encryption و signatures', 'Distinguish encoding, hashing, encryption and signatures'),
    t('تستخدم AES-256-GCM بـ IV صح وتفهم الـ authentication tag', 'Use AES-256-GCM with a correct IV and understand the auth tag'),
    t('تشرح الـ asymmetric crypto والـ TLS 1.3 handshake', 'Explain asymmetric crypto and the TLS 1.3 handshake'),
    t('تصمم encryption at rest بالـ envelope encryption والـ key rotation', 'Design encryption at rest with envelope encryption and key rotation'),
  ],
  sections: [
    sec('vocab', t('أربع حاجات الناس بتخلط بينها', 'Four things people confuse'), [
      table(
        ['', t('قابل للعكس؟', 'Reversible?'), t('محتاج key؟', 'Needs a key?'), t('الغرض', 'Purpose'), t('مثال', 'Example')],
        ['Encoding', t('أيوه، لأي حد', 'Yes, by anyone'), t('لأ', 'No'), t('تمثيل البيانات', 'Data representation'), 'Base64, URL encoding'],
        ['Hashing', t('لأ', 'No'), t('لأ (أو HMAC بـ key)', 'No (or HMAC with a key)'), t('fingerprint / integrity', 'Fingerprint / integrity'), 'SHA-256, Argon2id'],
        ['Encryption', t('أيوه، بالـ key بس', 'Yes, with the key only'), t('أيوه', 'Yes'), t('السرية (confidentiality)', 'Confidentiality'), 'AES-GCM, ChaCha20-Poly1305'],
        ['Signature / MAC', t('مش بيخفي حاجة', 'Hides nothing'), t('أيوه', 'Yes'), t('الأصالة + عدم التلاعب', 'Authenticity + integrity'), 'HMAC-SHA256, Ed25519, RS256'],
      ),
      warn(
        "الـ Base64 **مش** encryption. الـ JWT payload Base64 بس، يعني أي حد يقراه. لو شفت حد كاتب \"البيانات encrypted بالـ base64\" ده bug أمني.",
        "Base64 is **not** encryption. A JWT payload is only Base64, so anyone can read it. If someone writes \"the data is encrypted with base64\", that is a security bug.",
      ),
    ]),
    sec('symmetric', t('الـ Symmetric Encryption: AES-GCM', 'Symmetric encryption: AES-GCM'), [
      p(
        "في الـ symmetric، نفس الـ key بيقفل ويفتح — زي مفتاح الشقة. سريع جداً (الـ CPUs فيها AES-NI instructions)، فبيستخدم لأي بيانات كبيرة. الاختيار الحديث: **AES-256-GCM** أو **ChaCha20-Poly1305**. الاتنين **AEAD** (Authenticated Encryption with Associated Data): مش بس بيخفوا البيانات، كمان بيطلعوا **auth tag** لو حد غيّر bit واحد في الـ ciphertext الـ decrypt هيفشل بدل ما يرجع زبالة.",
        "In symmetric encryption the same key locks and unlocks — like a flat key. It is very fast (CPUs have AES-NI instructions), so it is used for any bulk data. The modern choice: **AES-256-GCM** or **ChaCha20-Poly1305**. Both are **AEAD** (Authenticated Encryption with Associated Data): they not only hide data but produce an **auth tag**, so if anyone flips a single ciphertext bit, decryption fails instead of returning garbage.",
      ),
      code('typescript', `
        import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

        const KEY = Buffer.from(process.env.DATA_KEY_B64!, 'base64');   // 32 bytes = AES-256

        export function encrypt(plaintext: string, aad = ''): string {
          const iv = randomBytes(12);                                     // NEW random IV every time
          const cipher = createCipheriv('aes-256-gcm', KEY, iv);
          cipher.setAAD(Buffer.from(aad));
          const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
          const tag = cipher.getAuthTag();                                // 16 bytes
          return ['v1', iv.toString('base64'), tag.toString('base64'), ct.toString('base64')].join('.');
        }

        export function decrypt(token: string, aad = ''): string {
          const [ver, iv, tag, ct] = token.split('.');
          if (ver !== 'v1') throw new Error('Unknown key version');
          const d = createDecipheriv('aes-256-gcm', KEY, Buffer.from(iv, 'base64'));
          d.setAAD(Buffer.from(aad));
          d.setAuthTag(Buffer.from(tag, 'base64'));
          return Buffer.concat([d.update(Buffer.from(ct, 'base64')), d.final()]).toString('utf8');
        }

        const nid = encrypt('29801011234567', 'user:42');
        console.log(nid);
        console.log(decrypt(nid, 'user:42'));
        decrypt(nid, 'user:43');
      `, {
        notes: [
          [6, 'الـ IV (nonce) 12 byte عشوائي لكل encryption. لو كررت نفس الـ IV مع نفس الـ key في GCM، المهاجم يقدر يطلع الـ XOR بين الرسالتين ويزوّر tags. ده أخطر غلط في GCM.', 'A random 12-byte IV (nonce) per encryption. Reusing an IV with the same key in GCM lets an attacker recover the XOR of messages and forge tags — the most dangerous GCM mistake.'],
          [8, 'الـ AAD (associated data) مش بيتشفر لكنه بيدخل في الـ tag. هنا بنربط الـ ciphertext بـ user 42، فلو حد نقله لـ row تاني الـ decrypt يفشل.', 'AAD is not encrypted but is covered by the tag. Here we bind the ciphertext to user 42, so moving it to another row makes decryption fail.'],
          [11, 'بنخزن version للـ key عشان الـ rotation بعدين.', 'We store a key version to enable rotation later.'],
          [26, 'AAD غلط ← `Unsupported state or unable to authenticate data`.', 'Wrong AAD → `Unsupported state or unable to authenticate data`.'],
        ],
        output: `
          v1.q8Zt3n0b9fJk2R1c.Fq0x2Yb5...==.Xn8Zr1...
          29801011234567
          Error: Unsupported state or unable to authenticate data
        `,
      }),
      code('php', `
        // Laravel: Crypt facade uses APP_KEY with AES-256-CBC + HMAC (encrypt-then-MAC) by default
        use Illuminate\\Support\\Facades\\Crypt;

        $token = Crypt::encryptString('29801011234567');
        $plain = Crypt::decryptString($token);           // throws DecryptException if tampered

        // Eloquent: encrypt a column transparently
        protected function casts(): array
        {
            return ['national_id' => 'encrypted', 'medical_notes' => 'encrypted:array'];
        }
      `, {
        notes: [[11, 'الـ `encrypted` cast بيعمل encrypt عند الحفظ و decrypt عند القراية. خلي بالك: مش هتقدر تعمل `WHERE national_id = ?`.', 'The `encrypted` cast encrypts on save and decrypts on read. Note: you cannot `WHERE national_id = ?` on it.']],
      }),
      version(
        "Laravel 11+ بيدعم `APP_PREVIOUS_KEYS`: تقدر تغير الـ `APP_KEY` والبيانات القديمة لسه بتتفك بالـ keys القديمة لحد ما تعمل re-encrypt.",
        "Laravel 11+ supports `APP_PREVIOUS_KEYS`: you can rotate `APP_KEY` and old data still decrypts with previous keys until you re-encrypt.",
      ),
      tip(
        "محتاج تدور على column مشفر (مثلاً الرقم القومي)؟ خزن جنبه **blind index**: `HMAC-SHA256(indexKey, normalize(value))` بـ key منفصل، واعمل search عليه.",
        "Need to search an encrypted column (e.g. a national ID)? Store a **blind index** next to it: `HMAC-SHA256(indexKey, normalize(value))` with a separate key, and search on that.",
      ),
    ]),
    sec('asymmetric', t('الـ Asymmetric: Public و Private Keys', 'Asymmetric: public and private keys'), [
      p(
        "هنا في **زوج keys**: الـ public تنشره لأي حد، والـ private معاك بس. استخدامين: (1) **Encryption**: أي حد يقفل بالـ public وانت بس تفتح بالـ private — زي صندوق بريد، أي حد يرمي جواب وانت بس معاك المفتاح. (2) **Signatures**: انت توقّع بالـ private وأي حد يتحقق بالـ public — ده اللي الـ RS256/ES256 JWT بيعمله. الـ asymmetric بطيء جداً مقارنة بالـ AES، فعملياً بنستخدمه عشان نتفق على key symmetric أو نوقّع.",
        "Here there is a **key pair**: the public key is shared with anyone, the private key stays with you. Two uses: (1) **Encryption**: anyone locks with the public key, only you unlock with the private one — like a mailbox anyone can drop a letter into. (2) **Signatures**: you sign with the private key and anyone verifies with the public key — which is what RS256/ES256 JWTs do. Asymmetric crypto is far slower than AES, so in practice it is used to agree on a symmetric key or to sign.",
      ),
      table(
        [t('الخوارزمية', 'Algorithm'), t('الاستخدام', 'Use'), t('ملاحظة', 'Note')],
        ['RSA-2048/3072', t('signatures و key transport', 'Signatures and key transport'), t('قديم ومدعوم في كل حتة؛ keys كبيرة', 'Old, universally supported; large keys')],
        ['ECDSA P-256 (ES256)', t('signatures', 'Signatures'), t('أصغر وأسرع من RSA', 'Smaller and faster than RSA')],
        ['Ed25519', t('signatures', 'Signatures'), t('حديث وسريع وصعب تستخدمه غلط', 'Modern, fast, hard to misuse')],
        ['X25519 (ECDHE)', t('key agreement', 'Key agreement'), t('اللي الـ TLS 1.3 بيستخدمه للـ key exchange', 'What TLS 1.3 uses for key exchange')],
        ['ML-KEM (Kyber)', t('key agreement post-quantum', 'Post-quantum key agreement'), t('Chrome و Cloudflare بيستخدموه hybrid مع X25519', 'Chrome and Cloudflare use it hybrid with X25519')],
      ),
      code('typescript', `
        import { generateKeyPairSync, sign, verify } from 'node:crypto';

        const { publicKey, privateKey } = generateKeyPairSync('ed25519');
        const msg = Buffer.from('{"orderId":991,"amount":250}');

        const signature = sign(null, msg, privateKey);              // webhook sender
        console.log(verify(null, msg, publicKey, signature));       // receiver
        console.log(verify(null, Buffer.from('{"orderId":991,"amount":1}'), publicKey, signature));
      `, { output: 'true\nfalse' }),
    ]),
    sec('transit', t('In Transit: الـ TLS بيشتغل إزاي', 'In transit: how TLS works'), [
      diagram(`
        sequenceDiagram
          participant C as Browser
          participant S as Server
          C->>S: ClientHello: TLS 1.3, cipher suites, X25519 key share
          S->>C: ServerHello: chosen suite, X25519 key share
          Note over C,S: both derive the same session keys via ECDHE
          S->>C: Certificate + CertificateVerify signature + Finished  encrypted
          C->>C: validate cert chain, hostname, expiry
          C->>S: Finished
          C->>S: HTTP request encrypted with AES-GCM or ChaCha20
      `, t('الـ asymmetric بيستخدم للـ key agreement والـ authentication، وبعد كده كل الـ data بـ symmetric.', 'Asymmetric crypto handles key agreement and authentication; all data then flows with symmetric crypto.')),
      ul(
        ["**Forward secrecy**: الـ ECDHE keys مؤقتة، فلو الـ private key بتاع الـ certificate اتسرق بعد سنة، الـ traffic القديم المتسجل مايتفكش.", "**Forward secrecy**: ECDHE keys are ephemeral, so if the certificate's private key leaks a year later, recorded traffic still cannot be decrypted."],
        ["فعّل TLS 1.2 و 1.3 بس، و **HSTS** (`Strict-Transport-Security: max-age=63072000; includeSubDomains`) عشان الـ browser مايجربش HTTP خالص.", "Enable only TLS 1.2 and 1.3, plus **HSTS** (`Strict-Transport-Security: max-age=63072000; includeSubDomains`) so browsers never try plain HTTP."],
        ["جوه الـ data center كمان: الـ traffic بين الـ services والـ DB يبقى TLS (أو mTLS في service mesh). \"الـ network الداخلية آمنة\" افتراض اتكسر كتير.", "Inside the data center too: service-to-service and DB traffic should use TLS (or mTLS in a service mesh). \"The internal network is safe\" is an assumption broken many times."],
      ),
    ]),
    sec('at-rest', t('At Rest و Envelope Encryption', 'At rest and envelope encryption'), [
      p(
        "الـ **at rest** فيه مستويات: (1) disk/volume encryption (EBS، RDS encryption) — بيحميك لو الهارد اتسرق، لكن أي حد يقدر يعمل query للـ DB بيشوف كل حاجة. (2) **application-level / field encryption** للـ fields الحساسة (رقم قومي، بيانات طبية) — بيحميك حتى من SQL injection و backups متسربة. المشكلة: الـ key هتحطه فين؟ الحل: **envelope encryption** بـ KMS.",
        "**At rest** has layers: (1) disk/volume encryption (EBS, RDS encryption) — protects against a stolen disk, but anyone who can query the DB sees everything. (2) **Application-level / field encryption** for sensitive fields (national IDs, medical data) — protects even against SQL injection and leaked backups. The problem: where does the key live? The answer: **envelope encryption** with a KMS.",
      ),
      diagram(`
        flowchart LR
          KMS["KMS / HSM<br/>Key Encryption Key KEK never leaves"] -- "GenerateDataKey" --> APP["App"]
          APP -- "plaintext DEK in memory" --> ENC["AES-GCM encrypt record"]
          APP -- "store encrypted DEK" --> DB[("DB: ciphertext + wrapped DEK + key id")]
          DB -- "wrapped DEK" --> KMS2["KMS Decrypt"] -- "DEK" --> APP
      `),
      ul(
        ["الـ **KEK** (master key) جوه الـ KMS أو HSM ومابيخرجش أبداً. كل استخدام بيتسجل في audit log.", "The **KEK** (master key) lives inside the KMS or HSM and never leaves. Every use is audit-logged."],
        ["الـ **DEK** (data key) بيتعمله encrypt بالـ KEK ويتخزن جنب البيانات. الـ rotation للـ KEK مش محتاج re-encrypt لكل البيانات — بس re-wrap للـ DEKs.", "The **DEK** (data key) is encrypted by the KEK and stored next to the data. Rotating the KEK does not require re-encrypting all data — only re-wrapping DEKs."],
        ["**Crypto-shredding**: عايز تمسح بيانات tenant نهائياً (GDPR)؟ امسح الـ DEK بتاعه، وكل النسخ في الـ backups بقت مالهاش قيمة.", "**Crypto-shredding**: need to erase a tenant's data permanently (GDPR)? Delete their DEK and every copy in backups becomes useless."],
      ),
      mistake(
        "Hardcoded key في الـ source code أو commit لـ `.env` في Git. الـ keys مكانها secret manager (AWS Secrets Manager، Vault، Doppler) أو env vars بتتحقن وقت الـ deploy.",
        "A hardcoded key in source or a committed `.env` in Git. Keys belong in a secret manager (AWS Secrets Manager, Vault, Doppler) or env vars injected at deploy time.",
      ),
      mistake(
        "تكتب crypto بإيدك: AES-ECB (بيكشف الـ patterns)، أو CBC من غير MAC (padding oracle)، أو `Math.random()` للـ keys. استخدم AEAD من library معروفة و `crypto.randomBytes`.",
        "Rolling your own crypto: AES-ECB (leaks patterns), CBC without a MAC (padding oracle), or `Math.random()` for keys. Use AEAD from a well-known library and `crypto.randomBytes`.",
      ),
      best(
        "اسأل نفسك: \"الـ encryption ده بيحميني من مين؟\". لو الـ key على نفس السيرفر والـ app بتفك تلقائي، فده بيحمي من backups متسربة بس، مش من حد اخترق الـ app. حدد الـ threat model الأول.",
        "Ask: \"who does this encryption protect me from?\". If the key is on the same server and the app decrypts automatically, it protects against leaked backups only, not against someone who compromised the app. Define the threat model first.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه أخطر غلط مع AES-GCM؟', 'What is the most dangerous mistake with AES-GCM?'),
      options: [t('key 256 bit', 'A 256-bit key'), t('تكرار نفس الـ IV مع نفس الـ key', 'Reusing an IV with the same key'), t('استخدام AAD', 'Using AAD'), t('تخزين الـ tag', 'Storing the tag')],
      answer: 1,
      explanation: t('تكرار الـ nonce بيكسر السرية والـ authenticity.', 'Nonce reuse breaks both confidentiality and authenticity.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ JWT payload...', 'A JWT payload is...'),
      options: [t('مشفر', 'Encrypted'), t('Base64url encoded وأي حد يقراه', 'Base64url-encoded and readable by anyone'), t('hashed', 'Hashed'), t('مضغوط', 'Compressed')],
      answer: 1,
      explanation: t('الـ JWS موقّع بس مش مشفر. الـ JWE هو اللي مشفر.', 'A JWS is signed, not encrypted. JWE is the encrypted variant.'),
      difficulty: 'beginner',
    },
    {
      q: t('ميزة الـ envelope encryption الأساسية؟', 'The main benefit of envelope encryption?'),
      options: [
        t('أسرع من AES', 'Faster than AES'),
        t('الـ master key مابيخرجش من الـ KMS والـ rotation رخيص', 'The master key never leaves the KMS and rotation is cheap'),
        t('مش محتاج keys', 'No keys needed'),
        t('بيخلي الـ DB أصغر', 'Makes the DB smaller'),
      ],
      answer: 1,
      explanation: t('بنعمل re-wrap للـ DEKs الصغيرة بس.', 'Only the small DEKs are re-wrapped.'),
      difficulty: 'advanced',
    },
    {
      q: t('الـ forward secrecy في TLS معناها...', 'Forward secrecy in TLS means...'),
      options: [
        t('الـ certificate مابيخلصش', 'The certificate never expires'),
        t('سرقة الـ private key بعدين مش بتفك traffic قديم متسجل', 'A later private-key theft cannot decrypt previously recorded traffic'),
        t('الـ connection أسرع', 'Faster connections'),
        t('مفيش handshake', 'No handshake'),
      ],
      answer: 1,
      explanation: t('بفضل الـ ephemeral ECDHE keys.', 'Thanks to ephemeral ECDHE keys.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('تشفير column مع key rotation', 'Column encryption with key rotation'),
      difficulty: 'advanced',
      requirements: [
        t('اكتب `encrypt/decrypt` بـ AES-256-GCM يدعم أكتر من key version (v1, v2).', 'Write AES-256-GCM `encrypt/decrypt` supporting multiple key versions (v1, v2).'),
        t('الـ encrypt دايماً بالـ key الأحدث، والـ decrypt بالـ version المكتوب.', 'Always encrypt with the newest key; decrypt using the recorded version.'),
        t('اكتب script بيعمل re-encrypt لأي row لسه v1.', 'Write a script re-encrypting any row still on v1.'),
      ],
      hints: [t('خزن الـ keys في Map من version لـ Buffer.', 'Keep keys in a Map from version to Buffer.')],
      solution: {
        lang: 'typescript',
        code: `import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const KEYS = new Map<string, Buffer>([
  ['v1', Buffer.from(process.env.DATA_KEY_V1!, 'base64')],
  ['v2', Buffer.from(process.env.DATA_KEY_V2!, 'base64')],
]);
const CURRENT = 'v2';

export function encrypt(pt: string, aad: string) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', KEYS.get(CURRENT)!, iv).setAAD(Buffer.from(aad));
  const ct = Buffer.concat([c.update(pt, 'utf8'), c.final()]);
  return [CURRENT, iv, c.getAuthTag(), ct].map((x) => (typeof x === 'string' ? x : x.toString('base64'))).join('.');
}

export function decrypt(token: string, aad: string) {
  const [ver, iv, tag, ct] = token.split('.');
  const key = KEYS.get(ver);
  if (!key) throw new Error('Unknown key version ' + ver);
  const d = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64')).setAAD(Buffer.from(aad));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([d.update(Buffer.from(ct, 'base64')), d.final()]).toString('utf8');
}

// Re-encryption job
for await (const row of db.customers.stream({ where: { nationalId: { startsWith: 'v1.' } } })) {
  const aad = 'customer:' + row.id;
  await db.customers.update(row.id, { nationalId: encrypt(decrypt(row.nationalId, aad), aad) });
}`,
      },
      explanation: t('الـ version prefix بيخلي الـ rotation تدريجي من غير downtime، وبعد ما الـ job يخلص تشيل v1.', 'The version prefix allows gradual rotation without downtime; once the job finishes, v1 can be retired.'),
    },
  ],
  interview: [
    {
      q: t('امتى تستخدم symmetric وامتى asymmetric؟', 'When do you use symmetric vs asymmetric encryption?'),
      a: t(
        "Symmetric (AES-GCM) لأي بيانات فعلية لأنه سريع، بشرط إن الطرفين معاهم الـ key. Asymmetric لما الطرفين ماعندهمش secret مشترك: key exchange (ECDHE في TLS)، signatures (JWT RS256، webhooks، code signing)، أو إن أي حد يبعتلك بيانات مشفرة. عملياً hybrid: asymmetric يتفق على key، و symmetric يشفر الـ data.",
        "Symmetric (AES-GCM) for actual data because it is fast, provided both sides share the key. Asymmetric when parties share no secret: key exchange (ECDHE in TLS), signatures (JWT RS256, webhooks, code signing), or letting anyone send you encrypted data. In practice it is hybrid: asymmetric agrees on a key, symmetric encrypts the data.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('المطلوب تشفير أرقام البطاقات القومية في DB. صمم الحل.', 'You must encrypt national ID numbers in a DB. Design the solution.'),
      a: t(
        "Field-level AES-256-GCM بـ IV عشوائي و AAD = id الـ row. الـ DEK من KMS (envelope)، و key version مع كل value. للـ lookup: blind index بـ HMAC بـ key منفصل. الـ access للـ decrypt محصور في service واحدة مع audit logging. الـ TLS للـ DB، والـ disk encryption كطبقة إضافية. Masking في الـ UI (آخر 4 أرقام)، وماتظهرش في logs.",
        "Field-level AES-256-GCM with a random IV and AAD = row id. The DEK comes from a KMS (envelope), with a key version stored with each value. For lookups: a blind index using HMAC with a separate key. Decrypt access limited to one service with audit logging. TLS to the DB, disk encryption as an extra layer. Masking in the UI (last 4 digits), and never in logs.",
      ),
      level: 'advanced',
      kind: 'system-design',
    },
  ],
  related: ['security-password-hashing', 'security-jwt', 'security-owasp-top10', 'http', 'laravel'],
  realWorld: [
    t('Let\'s Encrypt خلّى الـ TLS مجاني وأوتوماتيك لأي موقع.', 'Let\'s Encrypt made TLS free and automatic for every site.'),
    t('AWS KMS و Google Cloud KMS بيطبقوا envelope encryption لكل S3 bucket و RDS instance.', 'AWS KMS and Google Cloud KMS apply envelope encryption to every S3 bucket and RDS instance.'),
    t('Stripe و GitHub بيوقّعوا الـ webhooks بـ HMAC عشان تتأكد إن الـ request جاي منهم.', 'Stripe and GitHub sign webhooks with HMAC so you can verify the request came from them.'),
  ],
};
export default lesson;
