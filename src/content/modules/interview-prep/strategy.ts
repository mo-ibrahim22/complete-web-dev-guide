import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-strategy',
    title: t('إزاي الإنترفيو التقني بيشتغل وإزاي تذاكرله', 'How Technical Interviews Work and How to Prepare'),
    summary: t(
      'مراحل الإنترفيو، خطة مذاكرة واقعية، إزاي تفكر بصوت عالي في الـ coding round، والأسئلة السلوكية بطريقة STAR.',
      'Interview stages, a realistic study plan, thinking out loud in coding rounds, and behavioral answers using STAR.',
    ),
    difficulty: 'beginner',
    minutes: 22,
    group: t('الاستراتيجية', 'Strategy'),
    objectives: [
      t('تعرف مراحل الإنترفيو التقني وكل مرحلة بتقيس إيه', 'Know the stages of a technical interview and what each one measures'),
      t('تعمل خطة مذاكرة مبنية على الـ job description ومستواك', 'Build a study plan based on the job description and your level'),
      t('تحل مسألة coding بإطار ثابت: توضيح، أمثلة، حل، تحليل، اختبار', 'Solve coding problems with a fixed framework: clarify, examples, approach, analyze, test'),
      t('تجاوب الأسئلة السلوكية بـ STAR وبقصص حقيقية', 'Answer behavioral questions with STAR and real stories'),
      t('تتعامل مع "مش عارف" والضغط بشكل احترافي', 'Handle "I don\'t know" and pressure professionally'),
    ],
    sections: [
      sec('stages', t('مراحل الإنترفيو', 'The interview stages'), [
        p(
          'بص، معظم الشركات بتمشي في pipeline شبه ثابت. كل مرحلة بتجاوب سؤال مختلف عنك، فلو فهمت السؤال ده هتعرف تذاكر إيه بالظبط بدل ما تذاكر كل حاجة.',
          'Most companies run a fairly standard pipeline. Each stage answers a different question about you; once you understand that question you know exactly what to prepare instead of studying everything.',
        ),
        diagram(t(`
          flowchart LR
            A["الـ CV / Recruiter call"] --> B["Technical screen أو take-home"]
            B --> C["Coding round"]
            C --> D["Tech deep-dive / framework"]
            D --> E["System design للـ mid والـ senior"]
            E --> F["Behavioral / culture"]
            F --> G["Offer"]
        `, `
          flowchart LR
            A["CV / Recruiter call"] --> B["Technical screen or take-home"]
            B --> C["Coding round"]
            C --> D["Tech deep-dive / framework"]
            D --> E["System design for mid and senior"]
            E --> F["Behavioral / culture"]
            F --> G["Offer"]
        `), t('مش كل شركة بتعمل كل المراحل؛ الشركات الصغيرة بتدمج كذا مرحلة.', 'Not every company runs every stage; smaller companies merge several.')),
        table(
          [t('المرحلة', 'Stage'), t('بيقيسوا إيه', 'What they measure'), t('تذاكر إيه', 'How to prepare')],
          [t('Recruiter call', 'Recruiter call'), t('التواصل، التوقعات، المرتب، الـ fit', 'Communication, expectations, salary, fit'), t('pitch دقيقتين عن نفسك + أسئلة عن الفريق', 'A two-minute pitch about yourself + questions about the team')],
          [t('Take-home', 'Take-home'), t('جودة الكود الحقيقي، الـ structure، الـ tests', 'Real code quality, structure, tests'), t('README واضح، tests، commits نضيفة', 'Clear README, tests, clean commits')],
          [t('Coding round', 'Coding round'), t('حل المشاكل والتواصل تحت ضغط', 'Problem solving and communication under pressure'), t('[[challenges|الـ patterns]] مش حفظ مسائل', '[[challenges|Patterns]], not memorized problems')],
          [t('Tech deep-dive', 'Tech deep-dive'), t('فهمك للأدوات اللي بتستخدمها فعلًا', 'Depth in the tools you actually use'), t('بنوك الأسئلة في الموديول ده', 'The question banks in this module')],
          [t('System design', 'System design'), t('الـ trade-offs والتفكير المعماري', 'Trade-offs and architectural thinking'), t('[[sd-interview]]', '[[sd-interview]]')],
          [t('Behavioral', 'Behavioral'), t('التعاون، الـ ownership، التعامل مع الخلاف', 'Collaboration, ownership, handling conflict'), t('5–6 قصص STAR جاهزة', '5–6 prepared STAR stories')],
        ),
        info(
          'الـ junior غالبًا بيتسأل في الأساسيات والـ coding. الـ mid بيتسأل "ليه" و trade-offs. الـ senior بيتسأل في الـ design والـ leadership. ظبط مذاكرتك على المستوى اللي متقدم له.',
          'Juniors are mostly tested on fundamentals and coding. Mid-levels get "why" and trade-off questions. Seniors get design and leadership. Calibrate your preparation to the level you apply for.',
        ),
      ]),
      sec('study-plan', t('خطة مذاكرة واقعية', 'A realistic study plan'), [
        p(
          'أكبر غلطة إنك تفتح 500 سؤال وتبدأ تحفظ. الأحسن: اقرا الـ job description، طلّع منه الـ stack، واعمل خطة 3–4 أسابيع مركزة.',
          'The biggest mistake is opening 500 questions and memorizing. Instead: read the job description, extract the stack, and build a focused 3–4 week plan.',
        ),
        ol(
          ['الأسبوع 1: الأساسيات — [[js-advanced|JavaScript المتقدمة]] (closures، event loop، this)، HTTP، و SQL.', 'Week 1: fundamentals — [[js-advanced|advanced JavaScript]] (closures, event loop, this), HTTP, and SQL.'],
          ['الأسبوع 2: الـ framework بتاع الوظيفة (React/Angular/NestJS/Laravel) — ادخل في الـ internals مش بس الـ API.', 'Week 2: the job\'s framework (React/Angular/NestJS/Laravel) — go into internals, not just the API.'],
          ['الأسبوع 3: coding patterns — مسألتين في اليوم بتوقيت 30 دقيقة وبصوت عالي.', 'Week 3: coding patterns — two problems a day, timed at 30 minutes, out loud.'],
          ['الأسبوع 4: system design (لو mid+)، قصص STAR، و 2–3 mock interviews مع صاحبك.', 'Week 4: system design (if mid+), STAR stories, and 2–3 mock interviews with a friend.'],
        ),
        tip(
          'استخدم صفحة الـ Interview في الموقع ده: فلتر بالتكنولوجيا والمستوى، وجرّب الـ mock mode. جاوب بصوت عالي قبل ما تفتح الإجابة.',
          'Use the Interview page of this site: filter by technology and level, and try mock mode. Answer out loud before revealing the answer.',
        ),
        best(
          'اعمل ملف "أخطائي" — كل سؤال غلطت فيه اكتب الإجابة الصح بكلامك. راجعه قبل الإنترفيو بيوم.',
          'Keep a "my mistakes" file — for every question you got wrong, write the correct answer in your own words. Review it the day before.',
        ),
      ]),
      sec('coding-framework', t('إطار حل مسائل الـ coding', 'A framework for coding rounds'), [
        p(
          'الـ interviewer مش بيقيم الإجابة النهائية بس؛ بيقيم طريقة تفكيرك. السكوت 10 دقايق وبعدين كود صح أسوأ من حل متوسط بتشرحه خطوة بخطوة.',
          'The interviewer evaluates your thinking, not only the final answer. Ten silent minutes followed by correct code scores worse than a decent solution explained step by step.',
        ),
        ol(
          ['**Clarify**: اسأل عن الـ input (فاضي؟ سالب؟ مكرر؟ حجمه؟) والـ output المطلوب.', '**Clarify**: ask about the input (empty? negative? duplicates? size?) and the expected output.'],
          ['**Examples**: اكتب مثال عادي و edge case بإيدك.', '**Examples**: write a normal example and an edge case by hand.'],
          ['**Brute force**: قول الحل البسيط وتعقيده حتى لو مش هتكتبه.', '**Brute force**: state the naive solution and its complexity even if you will not code it.'],
          ['**Optimize**: دوّر على pattern (hash map، two pointers، sorting...) واشرح ليه أحسن.', '**Optimize**: look for a pattern (hash map, two pointers, sorting...) and explain why it is better.'],
          ['**Code**: أسماء واضحة، functions صغيرة، اتكلم وانت بتكتب.', '**Code**: clear names, small functions, talk while you write.'],
          ['**Test**: امشي على المثال بإيدك، وبعدين الـ edge cases.', '**Test**: dry-run your example by hand, then the edge cases.'],
          ['**Analyze**: Time و Space complexity، وإيه اللي ممكن يتحسن.', '**Analyze**: time and space complexity, and what could still improve.'],
        ),
        code('typescript', `
          // Narrating while coding: "Two Sum"
          // 1) Clarify: exactly one answer? can I use the same index twice? -> one answer, no reuse
          // 2) Brute force: check every pair -> O(n^2)
          // 3) Optimize: remember what I've seen in a Map value -> index -> O(n)
          function twoSum(nums: number[], target: number): [number, number] {
            const seen = new Map<number, number>();
            for (let i = 0; i < nums.length; i++) {
              const need = target - nums[i];
              if (seen.has(need)) return [seen.get(need)!, i];
              seen.set(nums[i], i);
            }
            throw new Error('no solution'); // clarified: should not happen
          }
          console.log(twoSum([2, 7, 11, 15], 9));
        `, {
          notes: [
            [2, 'الأسئلة دي بتبين إنك بتفكر في الـ requirements قبل الكود.', 'These questions show you think about requirements before code.'],
            [9, 'بنشيك قبل ما نضيف عشان منستخدمش نفس العنصر مرتين.', 'We check before inserting so we never reuse the same element.'],
          ],
          output: '[ 0, 1 ]',
        }),
        warn(
          'متبدأش تكتب كود قبل ما الـ interviewer يوافق على الـ approach. قول: "أنا ناوي أعمل كذا بـ O(n)، تمام كده؟"',
          'Do not start coding before the interviewer agrees with the approach. Say: "I plan to do X in O(n) — does that sound good?"',
        ),
      ]),
      sec('behavioral', t('الأسئلة السلوكية و STAR', 'Behavioral questions and STAR'), [
        p(
          'أسئلة زي "احكيلي عن مرة اختلفت فيها مع زميل" مش دردشة. هما بيدوروا على signals: ownership، تعاون، تعلم من الغلط. الـ STAR بيخلي إجابتك مركزة ومش بتلف.',
          'Questions like "tell me about a time you disagreed with a colleague" are not small talk. They look for signals: ownership, collaboration, learning from mistakes. STAR keeps your answer focused.',
        ),
        table(
          [t('الحرف', 'Letter'), t('معناه', 'Meaning'), t('النسبة من الإجابة', 'Share of the answer')],
          ['S — Situation', t('السياق باختصار: فين وإمتى', 'Brief context: where and when'), '10–15%'],
          ['T — Task', t('إيه كانت مسؤوليتك انت', 'What your responsibility was'), '10%'],
          ['A — Action', t('انت عملت إيه بالظبط (قول "أنا" مش "إحنا")', 'What you specifically did (say "I", not "we")'), '50–60%'],
          ['R — Result', t('النتيجة بأرقام لو ممكن + اتعلمت إيه', 'The result, with numbers if possible + what you learned'), '20%'],
        ),
        h('مثال', 'Example'),
        p(
          '**S**: في شركة e-commerce، صفحة الـ checkout كانت بطيئة ونسبة الـ abandonment عالية. **T**: كنت مسؤول عن الـ frontend performance. **A**: عملت profiling بالـ Lighthouse ولقيت bundle 1.8MB؛ عملت code splitting للـ payment SDK و lazy loading للصور، وضفت performance budget في الـ CI. **R**: الـ LCP نزل من 4.1s لـ 1.9s والـ conversion زاد 6%، والـ budget منع regressions بعد كده.',
          '**S**: At an e-commerce company the checkout page was slow and abandonment was high. **T**: I owned frontend performance. **A**: I profiled with Lighthouse and found a 1.8MB bundle; I code-split the payment SDK, lazy-loaded images, and added a performance budget to CI. **R**: LCP dropped from 4.1s to 1.9s, conversion rose 6%, and the budget prevented later regressions.',
        ),
        ul(
          ['جهّز قصص لـ: أصعب bug، خلاف تقني، غلطة عملتها، deadline صعب، حاجة اتعلمتها بسرعة، مبادرة عملتها من نفسك.', 'Prepare stories for: hardest bug, technical disagreement, a mistake you made, a tough deadline, something learned fast, an initiative you took.'],
          ['قصة واحدة ممكن تجاوب كذا سؤال لو غيرت الزاوية.', 'One story can answer several questions if you change the angle.'],
        ),
        mistake(
          'لما تتسأل عن غلطة، متقولش "أنا perfectionist". قول غلطة حقيقية، صغيرة، وركز على اللي اتعلمته والـ process اللي غيرته.',
          'When asked about a mistake, do not say "I am a perfectionist". Give a real, contained mistake and focus on what you learned and the process you changed.',
        ),
      ]),
      sec('communication', t('التواصل و"مش عارف"', 'Communication and "I don\'t know"'), [
        ul(
          ['لو مش عارف: قول "مش متأكد، بس هفكر فيها كده..." وابني من اللي تعرفه. ده أحسن ألف مرة من التأليف.', 'If you do not know: say "I am not sure, but I would reason about it like this..." and build from what you know. Far better than bluffing.'],
          ['لو الـ interviewer ادالك hint، خده واشكره؛ الـ hints جزء طبيعي من الإنترفيو.', 'If the interviewer gives a hint, take it and acknowledge it; hints are a normal part of the interview.'],
          ['اربط الإجابة بتجربة: "في مشروع X استخدمت ده عشان..." بتفرق جامد.', 'Tie answers to experience: "In project X I used this because..." makes a big difference.'],
          ['في الآخر اسأل أسئلة حقيقية: إزاي بتعملوا code review؟ إيه أكبر تحدي تقني عندكم دلوقتي؟', 'At the end ask real questions: how do you do code review? What is your biggest technical challenge right now?'],
        ),
        best(
          'جاوب بطبقات: جملة واحدة تعريف ← ليه موجود ← إزاي بيشتغل ← trade-off أو مثال من الشغل. وقف وسيب الـ interviewer يختار يتعمق فين.',
          'Answer in layers: one-sentence definition → why it exists → how it works → a trade-off or a work example. Then pause and let the interviewer choose where to go deeper.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('في الـ coding round، إيه أول حاجة تعملها بعد ما تسمع المسألة؟', 'In a coding round, what is the first thing to do after hearing the problem?'),
        options: [t('أكتب الحل الأمثل فورًا', 'Write the optimal solution immediately'), t('أسأل أسئلة توضيحية عن الـ input والـ output', 'Ask clarifying questions about input and output'), t('أكتب tests', 'Write tests'), t('أسكت وأفكر لوحدي', 'Think silently alone')],
        answer: 1,
        explanation: t('التوضيح بيمنعك تحل مسألة غلط ويبين إنك بتفكر في الـ requirements.', 'Clarifying prevents solving the wrong problem and shows requirement-driven thinking.'),
        difficulty: 'beginner',
      },
      {
        q: t('في STAR، أكبر جزء من الإجابة المفروض يكون؟', 'In STAR, which part should take most of the answer?'),
        options: ['Situation', 'Task', 'Action', 'Result'],
        answer: 2,
        explanation: t('الـ Action هو اللي بيبين انت عملت إيه بالظبط.', 'The Action shows what you specifically did.'),
        difficulty: 'beginner',
      },
      {
        q: t('اتسألت سؤال مش عارف إجابته. أحسن رد؟', 'You are asked something you do not know. Best response?'),
        options: [t('أألف إجابة بثقة', 'Confidently invent an answer'), t('أقول مش عارف وأسكت', 'Say I do not know and stop'), t('أعترف وأفكر بصوت عالي من اللي أعرفه', 'Admit it and reason out loud from what I know'), t('أغير الموضوع', 'Change the subject')],
        answer: 2,
        explanation: t('الـ interviewers بيقدروا الأمانة والتفكير المنطقي أكتر من الحفظ.', 'Interviewers value honesty and reasoning over memorization.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('جهّز بنك قصص STAR', 'Build your STAR story bank'),
        difficulty: 'beginner',
        requirements: [
          t('اكتب 5 قصص من شغلك أو مشاريعك بصيغة STAR', 'Write 5 stories from your work or projects in STAR format'),
          t('كل قصة فيها نتيجة قابلة للقياس', 'Each story includes a measurable result'),
          t('اربط كل قصة بنوعين أسئلة على الأقل', 'Map each story to at least two question types'),
        ],
        hints: [t('لو مفيش أرقام، استخدم نتيجة نوعية واضحة: "الفريق بقى يعمل release كل أسبوع بدل كل شهر".', 'Without numbers, use a clear qualitative result: "the team moved from monthly to weekly releases".')],
        expected: t('جدول قصص جاهز تراجعه قبل أي إنترفيو.', 'A ready story table to review before any interview.'),
        solution: {
          lang: 'text',
          code: `Story: Checkout performance
S: E-commerce checkout slow, high abandonment
T: I owned frontend performance
A: Profiled, code-split payment SDK, lazy images, CI performance budget
R: LCP 4.1s -> 1.9s, conversion +6%
Answers: "hardest problem", "initiative", "impact you are proud of"

Story: Disagreement on state management
S: Team wanted a global store for everything
T: I was asked to review the proposal
A: Built a small spike comparing server-state cache vs global store, presented data
R: Adopted server-state cache, removed ~40% of boilerplate; kept store for UI state
Answers: "technical disagreement", "influence without authority"`,
        },
        explanation: t('القصص الجاهزة بتشيل التوتر وبتخليك تركز على التفاصيل المهمة بدل ما تفتكر تحت ضغط.', 'Prepared stories remove stress and let you focus on the right details instead of recalling under pressure.'),
      },
    ],
    interview: [
      {
        q: t('عرّفنا بنفسك.', 'Tell me about yourself.'),
        a: t('اعمل pitch من 60–90 ثانية: انت مين دلوقتي (الدور والـ stack)، أهم إنجاز أو اتنين بأرقام، وليه الوظيفة دي بالذات منطقية كخطوة جاية. متحكيش الـ CV من أوله.', 'Give a 60–90 second pitch: who you are now (role and stack), one or two key achievements with numbers, and why this role is the logical next step. Do not narrate your CV from the beginning.'),
        level: 'beginner',
        kind: 'scenario',
        followUps: [t('إيه أكتر مشروع فخور بيه؟', 'Which project are you most proud of?')],
        mistakes: [t('إجابة 5 دقايق عن الطفولة والجامعة', 'A five-minute answer about childhood and university')],
      },
      {
        q: t('احكيلي عن مرة اختلفت فيها مع زميل على قرار تقني.', 'Tell me about a time you disagreed with a colleague on a technical decision.'),
        a: t('استخدم STAR. وضّح إنك فهمت وجهة نظره الأول، واستخدمت data أو prototype صغير بدل الرأي، ووصلتوا لقرار (حتى لو مش رأيك) والتزمت بيه. النتيجة والدرس أهم من مين كسب.', 'Use STAR. Show you understood their view first, used data or a small prototype instead of opinion, reached a decision (even if not yours) and committed to it. The outcome and lesson matter more than who won.'),
        level: 'junior',
        kind: 'scenario',
        followUps: [t('ولو القرار طلع غلط بعد كده؟', 'What if the decision later proved wrong?')],
        mistakes: [t('تصوير الزميل إنه غبي', 'Portraying the colleague as incompetent'), t('مفيش نتيجة واضحة', 'No clear result')],
      },
      {
        q: t('لقيت نفسك مش عارف تكمل حل المسألة في الإنترفيو. تعمل إيه؟', 'You get stuck mid-problem in a coding interview. What do you do?'),
        a: t('قول اللي انت فيه بصوت عالي: "أنا وصلت لكذا، المشكلة في كذا". ارجع لمثال صغير وامشي عليه بإيدك، جرّب patterns معروفة (sorting؟ hash map؟ two pointers؟)، ولو لسه واقف اطلب hint. الـ interviewer عايز يشوف إزاي بتتعامل مع العقبة.', 'Narrate where you are: "I have X, the problem is Y". Go back to a small example and trace it by hand, try known patterns (sort? hash map? two pointers?), and if still stuck ask for a hint. The interviewer wants to see how you handle obstacles.'),
        level: 'junior',
        kind: 'scenario',
        mistakes: [t('السكوت الطويل', 'Long silence'), t('مسح كل الكود والبدء من الصفر من غير شرح', 'Erasing everything and restarting without explanation')],
      },
      {
        q: t('عندك أسئلة لينا؟', 'Do you have any questions for us?'),
        a: t('دايمًا قول أيوه. اسأل عن: شكل الـ onboarding، الـ code review والـ deployment process، أكبر تحدي تقني حالي، وإزاي النجاح بيتقاس في أول 6 شهور. ده بيبين اهتمام حقيقي وبيساعدك تقرر.', 'Always say yes. Ask about onboarding, code review and deployment process, the biggest current technical challenge, and how success is measured in the first six months. It shows genuine interest and helps you decide.'),
        level: 'beginner',
        kind: 'scenario',
      },
    ],
    related: ['challenges', 'sd-interview', 'projects'],
    realWorld: [
      t('نفس إطار حل المسائل بيتطبق في الـ debugging الحقيقي: توضيح، reproduce، فرضية، اختبار.', 'The same problem-solving framework applies to real debugging: clarify, reproduce, hypothesize, test.'),
      t('STAR بيفيدك برضه في الـ performance reviews وكتابة الـ promotion case.', 'STAR also helps in performance reviews and writing a promotion case.'),
    ],
  },
];
export default lessons;
