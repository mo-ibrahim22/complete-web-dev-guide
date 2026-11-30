import { t, p, h, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'infra-servers-linux',
  title: t('السيرفرات وأساسيات Linux للـ Web Developer', 'Servers and Linux Fundamentals for Web Developers'),
  summary: t(
    'السيرفر في الآخر جهاز Linux عليه processes بتسمع على ports. هنتعلم الـ filesystem والـ permissions والـ processes والـ systemd والـ networking والـ SSH وإزاي تعمل troubleshooting لسيرفر واقع.',
    'A server is ultimately a Linux machine running processes that listen on ports. Learn the filesystem, permissions, processes, systemd, networking, SSH, and how to troubleshoot a struggling server.',
  ),
  difficulty: 'beginner',
  minutes: 22,
  group: t('السيرفرات والشبكة', 'Servers and Networking'),
  prerequisites: ['web'],
  objectives: [
    t('تفهم السيرفر إيه فعلاً: process بتسمع على port، مش "صندوق سحري"', 'Understand what a server really is: a process listening on a port, not a magic box'),
    t('تتحرك في الـ Linux filesystem وتظبط الـ users والـ permissions صح', 'Navigate the Linux filesystem and set users and permissions correctly'),
    t('تشغل تطبيق Node كـ systemd service وتقرا الـ logs بـ journalctl', 'Run a Node app as a systemd service and read logs with journalctl'),
    t('تستخدم ss و curl و df و free و top عشان تشخص مشاكل الـ production', 'Use ss, curl, df, free and top to diagnose production problems'),
    t('تأمن سيرفر جديد: SSH keys، firewall، non-root user', 'Harden a fresh server: SSH keys, firewall, non-root user'),
  ],
  sections: [
    sec('what-is-a-server', t('يعني إيه سيرفر أصلاً؟', 'What is a server, really?'), [
      p(
        'بص، كلمة "سيرفر" بتتقال على حاجتين: الجهاز (machine) والبرنامج اللي شغال عليه. البرنامج ده — Nginx أو Node أو PHP-FPM — هو مجرد **process** عاملة `listen` على **port** (زي 80 أو 3000). لما الـ browser يبعت request، الـ kernel بتاع Linux بيستلم الـ TCP packets ويسلمها للـ process اللي ماسكة الـ port ده. خلاص، مفيش سحر.',
        'The word "server" means two things: the machine and the program running on it. That program — Nginx, Node or PHP-FPM — is just a **process** that called `listen` on a **port** (such as 80 or 3000). When a browser sends a request, the Linux kernel receives the TCP packets and hands them to the process that owns that port. That is all — no magic.',
      ),
      diagram(`
        flowchart LR
          B["Browser"] -->|"TCP :443"| K["Linux kernel - network stack"]
          K --> N["nginx process - port 443"]
          N -->|"proxy_pass 127.0.0.1:3000"| A["node process - port 3000"]
          A --> D[("PostgreSQL :5432")]
      `, t('الـ request بيعدي على الـ kernel وبعدين على processes كل واحدة ماسكة port.', 'A request passes through the kernel, then through processes that each own a port.')),
      table(
        [t('النوع', 'Type'), t('يعني إيه', 'What it is'), t('مناسب لـ', 'Good for')],
        [t('Bare metal', 'Bare metal'), t('جهاز فيزيائي كامل ليك', 'A whole physical machine for you'), t('أداء عالي ثابت، databases كبيرة', 'Predictable high performance, large databases')],
        ['VPS / VM', t('جهاز افتراضي على hypervisor (EC2، DigitalOcean Droplet، Hetzner)', 'A virtual machine on a hypervisor (EC2, DigitalOcean Droplet, Hetzner)'), t('أغلب التطبيقات، تحكم كامل في الـ OS', 'Most apps, full OS control')],
        ['Container platform', t('بتدي image والمنصة تشغلها (ECS، Cloud Run، Kubernetes)', 'You hand over an image and the platform runs it (ECS, Cloud Run, Kubernetes)'), t('فرق عايزة deploy متكرر و scaling', 'Teams that deploy often and need scaling')],
        ['PaaS / Serverless', t('بتدي الكود بس (Vercel، Heroku، Lambda، Laravel Cloud)', 'You hand over code only (Vercel, Heroku, Lambda, Laravel Cloud)'), t('سرعة، فريق صغير، ops أقل', 'Speed, small teams, less ops')],
      ),
      tip(
        'حتى لو بتستخدم PaaS، تحت الغطا فيه Linux. فهمك للـ processes والـ ports والـ signals هو اللي هيخليك تفهم ليه الـ container بتاعك بيتقتل أو ليه الـ health check فاشل.',
        'Even on a PaaS there is Linux underneath. Understanding processes, ports and signals is what lets you understand why your container gets killed or why a health check fails.',
      ),
    ]),
    sec('filesystem-permissions', t('الـ Filesystem والـ Users والـ Permissions', 'Filesystem, users and permissions'), [
      p(
        'في Linux "كل حاجة file". الـ config في `/etc`، الـ logs في `/var/log`، المواقع غالباً في `/var/www` أو `/srv`، والبرامج اللي بتنزلها يدوي في `/opt`. حفظ الأماكن دي بيوفر عليك نص وقت الـ debugging.',
        'In Linux "everything is a file". Config lives in `/etc`, logs in `/var/log`, websites usually in `/var/www` or `/srv`, and manually installed software in `/opt`. Knowing these locations saves half of your debugging time.',
      ),
      table(
        [t('المسار', 'Path'), t('فيه إيه', 'Contains')],
        ['/etc', t('الـ config: `nginx/`، `systemd/`، `ssh/sshd_config`', 'Configuration: `nginx/`, `systemd/`, `ssh/sshd_config`')],
        ['/var/log', t('الـ logs: `nginx/access.log`، `syslog`', 'Logs: `nginx/access.log`, `syslog`')],
        ['/var/www, /srv', t('كود التطبيقات', 'Application code')],
        ['/home/<user>', t('ملفات المستخدمين و `~/.ssh/authorized_keys`', 'User files and `~/.ssh/authorized_keys`')],
        ['/tmp', t('ملفات مؤقتة بتتمسح', 'Temporary files that get cleared')],
        ['/proc, /sys', t('ملفات افتراضية بتعرض حالة الـ kernel والـ processes', 'Virtual files exposing kernel and process state')],
      ),
      p(
        'كل file ليه owner و group و 3 مجموعات صلاحيات: read (4) و write (2) و execute (1) للـ owner والـ group والباقي. يعني `640` = الـ owner يقرا ويكتب، الـ group يقرا بس، والباقي ولا حاجة.',
        'Every file has an owner, a group and three permission sets: read (4), write (2) and execute (1) for owner, group and others. So `640` means the owner can read and write, the group can only read, and others get nothing.',
      ),
      code('bash', `
        ls -l /var/www/app/.env
        # -rw-r----- 1 deploy www-data 812 Nov 30 10:02 .env

        sudo adduser --disabled-password deploy      # user للـ deploy
        sudo chown -R deploy:www-data /var/www/app   # owner = deploy, group = www-data
        sudo find /var/www/app -type d -exec chmod 755 {} \\;
        sudo find /var/www/app -type f -exec chmod 644 {} \\;
        sudo chmod 640 /var/www/app/.env             # الأسرار: مش للكل
        sudo chmod -R 775 /var/www/app/storage       # Laravel لازم يكتب هنا
      `, {
        title: t('صلاحيات تطبيق ويب نموذجية', 'Typical web app permissions'),
        notes: [
          [2, 'الحرف الأول `-` يعني file عادي، بعده rw- للـ owner و r-- للـ group و --- للباقي = 640.', 'The first `-` means a regular file, then rw- for owner, r-- for group, --- for others = 640.'],
          [4, 'بنعمل user منفصل للـ deploy بدل ما نشتغل بـ root.', 'We create a dedicated deploy user instead of working as root.'],
          [6, 'الـ directories محتاجة execute (x) عشان تقدر تدخلها.', 'Directories need execute (x) to be traversable.'],
          [9, 'الـ web server (www-data) محتاج يكتب في storage و bootstrap/cache بس.', 'The web server (www-data) only needs write access to storage and bootstrap/cache.'],
        ],
      }),
      mistake(
        'أشهر غلطة: `chmod -R 777` عشان "المشكلة تتحل". كده أي process على الجهاز — بما فيها أي ثغرة في أي برنامج — تقدر تعدل الكود بتاعك. حدد مين محتاج يكتب فين بالظبط.',
        'The most common mistake: `chmod -R 777` "to make it work". Now any process on the machine — including anything exploited — can modify your code. Decide exactly who needs to write where.',
      ),
    ]),
    sec('processes-systemd', t('الـ Processes والـ Signals والـ systemd', 'Processes, signals and systemd'), [
      p(
        'كل برنامج شغال هو process ليها PID. لما بتعمل deploy أو restart، اللي بيحصل فعلاً إن حد بيبعت **signal** للـ process. أهم اتنين: `SIGTERM` (لو سمحت اقفل بهدوء — خلص الـ requests اللي شغالة) و `SIGKILL` (اتقتل فوراً، مفيش cleanup). الـ graceful shutdown كله مبني على إنك تتعامل مع `SIGTERM` صح.',
        'Every running program is a process with a PID. When you deploy or restart, what actually happens is someone sends a **signal** to the process. The two key ones: `SIGTERM` (please shut down gracefully — finish in-flight requests) and `SIGKILL` (die immediately, no cleanup). Graceful shutdown is built entirely on handling `SIGTERM` correctly.',
      ),
      code('bash', `
        ps aux | grep node          # مين شغال؟
        pgrep -af node              # نفس الفكرة بشكل أنضف
        top                         # CPU و memory لحظياً (أو htop)
        kill -TERM 4123             # اطلب shutdown هادي
        kill -KILL 4123             # آخر حل: اقتل فوراً
      `, {
        notes: [
          [4, 'الـ default لـ `kill` هو SIGTERM. التطبيق المحترم يقفل الـ server ويخلص الـ connections.', 'The default for `kill` is SIGTERM. A well-behaved app closes its server and drains connections.'],
          [5, 'SIGKILL مينفعش يتعمله handle — الـ requests اللي شغالة هتتقطع.', 'SIGKILL cannot be handled — in-flight requests are cut off.'],
        ],
      }),
      p(
        'مين اللي يشغل التطبيق لما السيرفر يعمل reboot أو التطبيق يقع؟ ده شغل **systemd**، الـ init system في أغلب الـ distros. بتكتب unit file بيوصف الـ service، و systemd يشغلها ويعيد تشغيلها ويجمع الـ logs بتاعتها في الـ journal.',
        'Who starts the app after a reboot or when it crashes? That is **systemd**, the init system in most distros. You write a unit file describing the service, and systemd starts it, restarts it and collects its logs in the journal.',
      ),
      code('ini', `
        # /etc/systemd/system/api.service
        [Unit]
        Description=Orders API (Node.js)
        After=network.target

        [Service]
        User=deploy
        WorkingDirectory=/srv/api/current
        EnvironmentFile=/etc/api.env
        ExecStart=/usr/bin/node dist/main.js
        Restart=on-failure
        RestartSec=3
        KillSignal=SIGTERM
        TimeoutStopSec=30
        LimitNOFILE=65535

        [Install]
        WantedBy=multi-user.target
      `, {
        title: t('Unit file لتطبيق Node', 'Unit file for a Node app'),
        notes: [
          [4, 'استنى لما الشبكة تبقى جاهزة.', 'Wait until networking is up.'],
          [7, 'شغل الـ process بـ user عادي مش root.', 'Run the process as a regular user, not root.'],
          [9, 'الـ env vars (DATABASE_URL وغيره) من file صلاحياته 600.', 'Environment variables (DATABASE_URL, etc.) from a file with 600 permissions.'],
          [11, 'لو التطبيق crash، systemd يرجعه بعد 3 ثواني.', 'If the app crashes, systemd restarts it after 3 seconds.'],
          ['13-14', 'وقت الـ stop: ابعت SIGTERM واستنى 30 ثانية قبل SIGKILL.', 'On stop: send SIGTERM and wait 30 seconds before SIGKILL.'],
          [15, 'ارفع حد الـ open files — كل connection بتاخد file descriptor.', 'Raise the open-file limit — every connection consumes a file descriptor.'],
        ],
      }),
      code('bash', `
        sudo systemctl daemon-reload
        sudo systemctl enable --now api      # شغل دلوقتي ومع كل boot
        systemctl status api
        journalctl -u api -f                 # tail للـ logs
        journalctl -u api --since "10 min ago" -p err
      `, {
        output: `
          ● api.service - Orders API (Node.js)
               Loaded: loaded (/etc/systemd/system/api.service; enabled)
               Active: active (running) since Sun 2026-11-30 10:14:02 UTC; 4s ago
             Main PID: 5120 (node)
        `,
      }),
    ]),
    sec('networking', t('الشبكة: Ports و SSH و Firewall', 'Networking: ports, SSH and the firewall'), [
      p(
        'أول سؤال في أي مشكلة "الموقع مش فاتح": هل فيه process بتسمع أصلاً؟ وعلى أنهي interface؟ `127.0.0.1:3000` يعني متاح من جوه الجهاز بس (وده اللي إنت عايزه لو Nginx قدامه)، و `0.0.0.0:3000` يعني متاح من بره.',
        'The first question for any "site is down" problem: is a process actually listening? On which interface? `127.0.0.1:3000` means reachable only from inside the machine (what you want behind Nginx), while `0.0.0.0:3000` means reachable from outside.',
      ),
      code('bash', `
        sudo ss -tlnp                         # مين بيسمع على أنهي port
        curl -i http://127.0.0.1:3000/health  # جرب التطبيق من جوه السيرفر
        curl -I https://example.com           # headers بس من بره
        dig +short example.com                # الـ DNS بيشاور على مين؟
      `, {
        output: `
          State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
          LISTEN 0      511          0.0.0.0:80         0.0.0.0:*     users:(("nginx",pid=812))
          LISTEN 0      511        127.0.0.1:3000       0.0.0.0:*     users:(("node",pid=5120))
          LISTEN 0      128          0.0.0.0:22         0.0.0.0:*     users:(("sshd",pid=640))
        `,
        notes: [
          [1, '-t TCP، -l listening، -n أرقام، -p اسم الـ process.', '-t TCP, -l listening, -n numeric, -p show process.'],
          [2, 'لو ده شغال ومن بره مش شغال → المشكلة في Nginx أو الـ firewall مش في التطبيق.', 'If this works but outside does not → the problem is Nginx or the firewall, not the app.'],
        ],
      }),
      h('SSH و الـ Firewall', 'SSH and the firewall'),
      code('bash', `
        # على جهازك
        ssh-keygen -t ed25519 -C "mona@laptop"
        ssh-copy-id deploy@203.0.113.10

        # على السيرفر: /etc/ssh/sshd_config
        #   PasswordAuthentication no
        #   PermitRootLogin no
        sudo systemctl reload ssh

        sudo ufw default deny incoming
        sudo ufw allow OpenSSH
        sudo ufw allow 80,443/tcp
        sudo ufw enable
      `, {
        notes: [
          [2, 'ed25519 أحدث وأقصر وأأمن من RSA القديم.', 'ed25519 is newer, shorter and safer than legacy RSA.'],
          ['6-7', 'اقفل الدخول بالباسورد وبالـ root — أغلب الهجمات brute force على الاتنين دول.', 'Disable password and root logins — most brute-force attacks target exactly these.'],
          ['10-13', 'ارفض كل حاجة واسمح بـ SSH و HTTP/HTTPS بس. الـ DB متتفتحش للإنترنت أبداً.', 'Deny everything, then allow only SSH and HTTP/HTTPS. Never expose the database to the internet.'],
        ],
      }),
      warn(
        'قبل ما تعمل `ufw enable` اتأكد إنك سمحت بـ SSH، وإلا هتقفل الباب على نفسك. وخلي session تانية مفتوحة وإنت بتعدل `sshd_config`.',
        'Before running `ufw enable` make sure SSH is allowed, or you will lock yourself out. Keep a second session open while editing `sshd_config`.',
      ),
    ]),
    sec('troubleshooting', t('تشخيص سيرفر تعبان', 'Diagnosing a struggling server'), [
      p(
        'الموقع بطيء أو بيقع؟ متبدأش تخمن. فيه 4 موارد بس ممكن تخلص: **CPU** و **Memory** و **Disk** و **Network/file descriptors**. امشي عليهم بالترتيب.',
        'Is the site slow or crashing? Do not guess. Only four resources can run out: **CPU**, **memory**, **disk** and **network/file descriptors**. Walk through them in order.',
      ),
      code('bash', `
        uptime                       # load average
        free -m                      # الـ memory والـ swap
        df -h                        # المساحة
        du -sh /var/log/* | sort -h  # مين واكل المساحة
        dmesg -T | grep -i -E "killed process|oom"
        sudo lsof -p 5120 | wc -l    # عدد الـ file descriptors المفتوحة
        tail -f /var/log/nginx/error.log
      `, {
        output: `
          10:31:07 up 41 days,  load average: 7.92, 6.10, 3.02
          [Sun Nov 30 10:29:55 2026] Out of memory: Killed process 5120 (node) total-vm:2841220kB
        `,
        notes: [
          [1, 'الـ load average أعلى من عدد الـ cores لفترة = CPU مزنوق أو processes مستنية I/O.', 'A load average above the core count for a while = CPU saturated or processes waiting on I/O.'],
          [5, 'الـ OOM killer: الـ kernel قتل التطبيق لأن الـ memory خلصت. ده سبب شائع لـ "التطبيق بيقع من غير error".', 'The OOM killer: the kernel killed the app because memory ran out. A common cause of "the app dies with no error".'],
          [6, 'لو قرب من `LimitNOFILE` هتشوف `EMFILE: too many open files`.', 'If this approaches `LimitNOFILE` you will see `EMFILE: too many open files`.'],
        ],
      }),
      table(
        [t('العَرَض', 'Symptom'), t('أول حاجة تبص عليها', 'Check first'), t('سبب شائع', 'Common cause')],
        [t('502 Bad Gateway', '502 Bad Gateway'), t('`ss -tlnp` و الـ app logs', '`ss -tlnp` and app logs'), t('التطبيق واقع أو بيسمع على port غلط', 'App is down or listening on the wrong port')],
        [t('504 Gateway Timeout', '504 Gateway Timeout'), t('بطء الـ DB أو API خارجي', 'Slow DB or external API'), t('query من غير index، مفيش timeout', 'Unindexed query, missing timeout')],
        [t('التطبيق بيقع فجأة', 'App dies suddenly'), '`dmesg`, `journalctl`', t('OOM killer', 'OOM killer')],
        [t('`No space left on device`', '`No space left on device`'), '`df -h`, `du`', t('logs من غير rotation، Docker images قديمة', 'Logs without rotation, old Docker images')],
      ),
      best(
        'اعمل log rotation (`logrotate` أو journald `SystemMaxUse=`) من أول يوم، وحط alert على المساحة عند 80%. الـ disk اللي بيتملي بيوقع الـ database والتطبيق مع بعض.',
        'Set up log rotation (`logrotate` or journald `SystemMaxUse=`) from day one and alert on disk at 80%. A full disk takes down the database and the app together.',
      ),
    ]),
    sec('hardening-checklist', t('Checklist لسيرفر جديد', 'Fresh server checklist'), [
      ol(
        ['حدّث الـ packages: `apt update && apt upgrade` وفعّل `unattended-upgrades` للـ security patches.', 'Update packages: `apt update && apt upgrade` and enable `unattended-upgrades` for security patches.'],
        ['اعمل user عادي بـ sudo، وحط SSH key، واقفل الـ password و root login.', 'Create a regular sudo user, install your SSH key, disable password and root logins.'],
        ['فعّل الـ firewall: 22 و 80 و 443 بس.', 'Enable the firewall: only 22, 80 and 443.'],
        ['ظبط الـ timezone على UTC (`timedatectl set-timezone UTC`) عشان الـ logs تبقى متسقة.', 'Set the timezone to UTC (`timedatectl set-timezone UTC`) so logs stay consistent.'],
        ['اعمل swap صغير كـ safety net، وراقب الـ memory.', 'Add a small swap file as a safety net and monitor memory.'],
        ['شغّل التطبيق بـ systemd أو Docker، مش في `screen` أو `nohup`.', 'Run the app under systemd or Docker, not in `screen` or `nohup`.'],
        ['ظبط log rotation و backups للـ database وجرّب الـ restore فعلاً.', 'Configure log rotation and database backups — and actually test the restore.'],
      ),
      tip(
        'لو بتعمل الخطوات دي أكتر من مرة، حطها في script أو أداة زي Ansible أو cloud-init. السيرفر اللي اتظبط بإيدك ومحدش فاكر عمل فيه إيه اسمه "snowflake server" — ودي مشكلة.',
        'If you do these steps more than once, put them in a script or a tool such as Ansible or cloud-init. A hand-configured server nobody remembers how to rebuild is a "snowflake server" — and that is a problem.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('التطبيق شغال و `curl 127.0.0.1:3000` بيرد، بس من بره الموقع مش فاتح. أول حاجة تشك فيها؟', 'The app runs and `curl 127.0.0.1:3000` responds, but the site is unreachable from outside. What do you suspect first?'),
      options: [
        t('الكود فيه bug', 'A bug in the code'),
        t('الـ reverse proxy أو الـ firewall أو الـ DNS', 'The reverse proxy, firewall or DNS'),
        t('الـ database واقعة', 'The database is down'),
        t('الـ Node version قديمة', 'An old Node version'),
      ],
      answer: 1,
      explanation: t('التطبيق نفسه شغال من جوه، فالمشكلة في الطريق بين بره والتطبيق: Nginx أو الـ firewall أو الـ DNS.', 'The app works from inside, so the problem is on the path from outside: Nginx, the firewall or DNS.'),
      difficulty: 'beginner',
    },
    {
      q: t('الفرق بين SIGTERM و SIGKILL؟', 'What is the difference between SIGTERM and SIGKILL?'),
      options: [
        t('مفيش فرق', 'No difference'),
        t('SIGTERM ممكن التطبيق يتعامل معاه ويقفل بهدوء، SIGKILL بيقتل فوراً ومينفعش يتعمله handle', 'SIGTERM can be handled for a graceful shutdown; SIGKILL kills immediately and cannot be handled'),
        t('SIGKILL بيعمل restart', 'SIGKILL restarts the process'),
        t('SIGTERM للـ root بس', 'SIGTERM is root-only'),
      ],
      answer: 1,
      explanation: t('الـ graceful shutdown بيعتمد على handling لـ SIGTERM. الـ SIGKILL آخر حل.', 'Graceful shutdown relies on handling SIGTERM. SIGKILL is the last resort.'),
      difficulty: 'beginner',
    },
    {
      q: t('الـ permissions `640` على `.env` معناها إيه؟', 'What do permissions `640` on `.env` mean?'),
      options: [
        t('الكل يقرا', 'Everyone can read'),
        t('الـ owner يقرا ويكتب، الـ group يقرا، الباقي ولا حاجة', 'Owner reads and writes, group reads, others nothing'),
        t('الـ owner ينفذ بس', 'Owner can only execute'),
        t('الـ group يكتب', 'Group can write'),
      ],
      answer: 1,
      explanation: t('6 = 4+2 (rw)، 4 = r، 0 = مفيش.', '6 = 4+2 (rw), 4 = r, 0 = none.'),
      difficulty: 'beginner',
    },
    {
      q: t('التطبيق بيقع كل كام ساعة من غير أي error في الـ app logs. أنهي أمر يفيدك أكتر؟', 'The app dies every few hours with no error in its logs. Which command helps most?'),
      options: ['`ls -la`', '`dmesg -T | grep -i oom`', '`chmod 777`', '`ufw status`'],
      answer: 1,
      explanation: t('الـ OOM killer بيقتل الـ process من غير ما التطبيق يلحق يكتب حاجة، وأثره بيبان في kernel log.', 'The OOM killer kills the process before the app can log anything; the trace appears in the kernel log.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اكتب systemd unit لتطبيق Node', 'Write a systemd unit for a Node app'),
      difficulty: 'beginner',
      requirements: [
        t('التطبيق في `/srv/shop/current` والـ entry `dist/server.js`', 'The app lives in `/srv/shop/current` with entry `dist/server.js`'),
        t('يشتغل بـ user اسمه `shop` ويقرا env من `/etc/shop.env`', 'Runs as user `shop` and reads env from `/etc/shop.env`'),
        t('يعيد التشغيل لو وقع، ويدي 20 ثانية للـ graceful shutdown', 'Restarts on failure and allows 20 seconds for graceful shutdown'),
      ],
      hints: [t('استخدم `Restart=on-failure` و `TimeoutStopSec`.', 'Use `Restart=on-failure` and `TimeoutStopSec`.')],
      expected: t('`systemctl status shop` يبين active (running) و enabled.', '`systemctl status shop` shows active (running) and enabled.'),
      solution: {
        lang: 'ini',
        code: `[Unit]
Description=Shop API
After=network.target

[Service]
User=shop
WorkingDirectory=/srv/shop/current
EnvironmentFile=/etc/shop.env
ExecStart=/usr/bin/node dist/server.js
Restart=on-failure
RestartSec=2
KillSignal=SIGTERM
TimeoutStopSec=20

[Install]
WantedBy=multi-user.target`,
      },
      explanation: t('بعدها `systemctl daemon-reload` ثم `systemctl enable --now shop`. الـ WantedBy بيخليه يشتغل مع الـ boot.', 'Then `systemctl daemon-reload` and `systemctl enable --now shop`. WantedBy makes it start on boot.'),
    },
    {
      title: t('Runbook لـ "No space left on device"', 'Runbook for "No space left on device"'),
      difficulty: 'intermediate',
      requirements: [
        t('اكتب الأوامر اللي تحدد مين واكل المساحة', 'Write the commands that find what is using the disk'),
        t('نضف بأمان من غير ما تمسح data مهمة', 'Clean up safely without deleting important data'),
        t('امنع المشكلة تتكرر', 'Prevent recurrence'),
      ],
      solution: {
        lang: 'bash',
        code: `df -h
sudo du -xh / --max-depth=2 2>/dev/null | sort -h | tail -20
sudo journalctl --vacuum-size=500M
sudo docker system prune -af --filter "until=168h"
# ملف log مفتوح ومتمسح لسه واكل مساحة؟
sudo lsof +L1
# منع التكرار
echo "SystemMaxUse=1G" | sudo tee -a /etc/systemd/journald.conf
sudo systemctl restart systemd-journald`,
      },
      explanation: t('`lsof +L1` بيكشف files اتمسحت بس process لسه ماسكاها فالمساحة متحررتش — لازم restart للـ process أو truncate بدل delete.', '`lsof +L1` reveals files that were deleted but are still held open, so their space is not freed — restart the process or truncate instead of deleting.'),
    },
  ],
  interview: [
    {
      q: t('اشرح إيه اللي بيحصل من ساعة ما تكتب `systemctl restart api` لحد ما التطبيق يرجع.', 'Explain what happens from `systemctl restart api` until the app is back.'),
      a: t(
        'systemd بيبعت `KillSignal` (SIGTERM) للـ main PID، التطبيق المفروض يبطل يقبل connections ويخلص الشغال ويقفل الـ DB pool. لو مخلصش خلال `TimeoutStopSec` بيتبعت SIGKILL. بعدها systemd يشغل `ExecStart` تاني بنفس الـ User والـ env. خلال الفترة دي الـ requests بتفشل — عشان كده zero-downtime محتاج أكتر من instance أو socket handoff.',
        'systemd sends `KillSignal` (SIGTERM) to the main PID; the app should stop accepting connections, finish in-flight work and close its DB pool. If it does not exit within `TimeoutStopSec`, SIGKILL is sent. systemd then runs `ExecStart` again with the same user and env. Requests fail during this gap — which is why zero-downtime needs multiple instances or socket handoff.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إزاي تعمل restart من غير downtime على سيرفر واحد؟', 'How would you restart with zero downtime on a single server?')],
    },
    {
      q: t('الموقع بيرجع 502 فجأة. امشي معايا في الـ debugging.', 'The site suddenly returns 502. Walk me through debugging it.'),
      a: t(
        '502 يعني Nginx وصل للـ upstream ومخدش رد سليم. (1) `tail /var/log/nginx/error.log` — هتلاقي `connect() failed (111: Connection refused)` أو `upstream prematurely closed`. (2) `ss -tlnp` هل التطبيق بيسمع على الـ port اللي في `proxy_pass`؟ (3) `systemctl status`/`journalctl` للتطبيق — crash؟ (4) `dmesg` لو OOM. (5) جرب `curl 127.0.0.1:PORT` من السيرفر.',
        '502 means Nginx reached the upstream but got no valid response. (1) `tail /var/log/nginx/error.log` — look for `connect() failed (111: Connection refused)` or `upstream prematurely closed`. (2) `ss -tlnp` — is the app listening on the port in `proxy_pass`? (3) `systemctl status`/`journalctl` for the app — did it crash? (4) `dmesg` for OOM. (5) Try `curl 127.0.0.1:PORT` on the server.',
      ),
      level: 'mid',
      kind: 'debugging',
      mistakes: [t('إنك تعمل restart لكل حاجة قبل ما تقرا الـ logs فتضيع الدليل.', 'Restarting everything before reading logs, destroying the evidence.')],
    },
    {
      q: t('ليه منشغلش التطبيق بـ root؟', 'Why not run the app as root?'),
      a: t(
        'لو فيه ثغرة (RCE) في التطبيق أو dependency، المهاجم بياخد صلاحيات الـ process. بـ root يعني الجهاز كله. بـ user محدود بيبقى محبوس في ملفات التطبيق. مبدأ least privilege. لو محتاج port أقل من 1024 خلي Nginx يمسكه أو استخدم `CAP_NET_BIND_SERVICE`.',
        'If the app or a dependency has an RCE vulnerability, the attacker gains the process\'s privileges. As root that means the whole machine; as a restricted user they are confined to the app\'s files. This is least privilege. If you need a port below 1024, let Nginx own it or grant `CAP_NET_BIND_SERVICE`.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['infra-nginx-reverse-proxy', 'infra-deploy-node', 'security', 'web'],
  realWorld: [
    t('أغلب حوادث الـ production الصغيرة سببها disk اتملى من logs أو OOM killer — مش bugs في الكود.', 'Most small production incidents are caused by a disk full of logs or the OOM killer — not code bugs.'),
    t('شركات كتير بتبني الـ servers بـ cloud-init أو Ansible أو Terraform عشان أي سيرفر يتبني من الصفر في دقايق.', 'Many companies build servers with cloud-init, Ansible or Terraform so any server can be rebuilt from scratch in minutes.'),
    t('الـ containers في Kubernetes بتستقبل نفس SIGTERM اللي systemd بيبعته — نفس المفاهيم بالظبط.', 'Containers in Kubernetes receive the same SIGTERM systemd sends — exactly the same concepts.'),
  ],
};
export default lesson;
