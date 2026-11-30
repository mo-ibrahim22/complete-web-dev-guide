import { t, p, code, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'challenges-stacks-queues',
    title: t('تحديات الـ Stacks و Queues', 'Stack and Queue Challenges'),
    summary: t(
      'الـ stack للـ matching والـ undo والـ monotonic stack ("أقرب عنصر أكبر")، والـ queue للـ BFS والـ sliding window maximum بالـ deque.',
      'Stacks for matching, undo and monotonic stacks ("next greater element"), and queues for BFS and sliding window maximum with a deque.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['challenges-big-o', 'challenges-arrays-strings'],
    objectives: [
      t('تستخدم الـ stack لمسائل الـ nesting والـ matching', 'Use a stack for nesting and matching problems'),
      t('تفهم الـ monotonic stack وتحل بيه "next greater" في O(n)', 'Understand monotonic stacks and solve "next greater" in O(n)'),
      t('تعرف ليه `array.shift()` بطيء وتعمل queue كفء في JS', 'Know why `array.shift()` is slow and build an efficient queue in JS'),
    ],
    sections: [
      sec('stack', t('الـ Stack: آخر واحد داخل أول واحد خارج', 'The stack: last in, first out'), [
        p(
          "الـ stack زي رصة الأطباق: بتحط فوق وبتشيل من فوق. في JS الـ array بـ `push`/`pop` هو stack كفء (O(1) amortized). أي مسألة فيها **nesting** (أقواس، HTML tags، function calls) أو **رجوع لآخر حالة** (undo، back button، DFS) غالبًا stack.",
          'A stack is like a pile of plates: push on top, pop from the top. In JS an array with `push`/`pop` is an efficient stack (O(1) amortized). Any problem involving **nesting** (brackets, HTML tags, function calls) or **returning to the latest state** (undo, back button, DFS) is usually a stack.',
        ),
        code('javascript', `
          function isValid(s) {
            const pairs = { ')': '(', ']': '[', '}': '{' };
            const stack = [];
            for (const ch of s) {
              if (ch === '(' || ch === '[' || ch === '{') stack.push(ch);
              else if (stack.pop() !== pairs[ch]) return false;
            }
            return stack.length === 0;
          }
          console.log(isValid('{[()]}'), isValid('([)]'), isValid('(('));
        `, {
          notes: [
            ['8', 'لازم الـ stack يفضى في الآخر — `((` مفيهوش mismatch بس مش مقفول.', 'The stack must be empty at the end — `((` has no mismatch but is not closed.'],
          ],
          output: 'true false false',
        }),
      ]),
      sec('monotonic', t('الـ Monotonic stack', 'The monotonic stack'), [
        p(
          "سؤال \"لكل عنصر، إيه أقرب عنصر **أكبر** منه على اليمين؟\" بالـ brute force O(n²). الـ monotonic stack بيحتفظ بـ indices لعناصر **لسه مالقيتش إجابتها**، مترتبة تنازليًا. لما ييجي عنصر أكبر، بيـ pop كل اللي أصغر منه ويديهم الإجابة. كل index بيدخل ويخرج مرة ⇒ O(n).",
          'The question "for each element, what is the nearest **greater** element to the right?" is O(n²) brute force. A monotonic stack keeps indices of elements **still awaiting an answer**, in decreasing order. When a larger element arrives, it pops every smaller one and gives them their answer. Each index is pushed and popped once => O(n).',
        ),
        code('javascript', `
          // Daily temperatures: days to wait for a warmer day
          function dailyTemperatures(temps) {
            const ans = new Array(temps.length).fill(0);
            const stack = [];                       // indices, temps decreasing
            for (let i = 0; i < temps.length; i++) {
              while (stack.length && temps[i] > temps[stack.at(-1)]) {
                const j = stack.pop();
                ans[j] = i - j;
              }
              stack.push(i);
            }
            return ans;
          }
          console.log(dailyTemperatures([73, 74, 75, 71, 69, 72, 76, 73]));
        `, { output: '[1, 1, 4, 2, 1, 1, 0, 0]' }),
        tip(
          'كلمات الإشارة: "next greater/smaller"، "previous greater"، "span"، "largest rectangle in histogram". كلها monotonic stack.',
          'Signal phrases: "next greater/smaller", "previous greater", "span", "largest rectangle in histogram". All monotonic stack.',
        ),
      ]),
      sec('queue', t('الـ Queue والـ Deque', 'Queues and deques'), [
        p(
          "الـ queue زي طابور البنك: أول واحد جه أول واحد يتخدم (FIFO). أساسي في **BFS** (هنشوفه في [[challenges-trees-graphs]]) وفي الـ task scheduling. خلي بالك: `array.shift()` في JS **O(n)** لأنه بيزحزح كل العناصر. لـ queues كبيرة استخدم head index أو linked list.",
          'A queue is like a bank line: first come, first served (FIFO). It is central to **BFS** (see [[challenges-trees-graphs]]) and task scheduling. Watch out: `array.shift()` in JS is **O(n)** because it shifts every element. For large queues use a head index or a linked list.',
        ),
        code('javascript', `
          class Queue {
            #items = []; #head = 0;
            enqueue(x) { this.#items.push(x); }
            dequeue() {
              if (this.#head >= this.#items.length) return undefined;
              const x = this.#items[this.#head++];
              if (this.#head > 1024 && this.#head * 2 > this.#items.length) {
                this.#items = this.#items.slice(this.#head);   // compact occasionally
                this.#head = 0;
              }
              return x;
            }
            get size() { return this.#items.length - this.#head; }
          }
        `, {
          notes: [
            ['7-10', 'بنضغط الـ array من وقت للتاني عشان الـ memory ماتفضلش محجوزة — amortized O(1).', 'Compact the array occasionally so memory is not held forever — amortized O(1).'],
          ],
        }),
        p(
          "الـ **monotonic deque** بيحل \"أكبر عنصر في كل window بحجم k\" في O(n): الـ deque فيه indices قيمهم تنازلية؛ الأول دايمًا هو الـ max. بنشيل من الآخر أي حاجة أصغر من الجديد، ومن الأول أي index خرج برا الـ window.",
          'A **monotonic deque** solves "maximum of every window of size k" in O(n): the deque holds indices with decreasing values; the front is always the max. Pop from the back anything smaller than the new element, and from the front any index outside the window.',
        ),
        table(
          [t('الهيكل', 'Structure'), t('العمليات', 'Operations'), t('استخدامات', 'Uses')],
          ['Stack', 'push/pop O(1)', t('أقواس، undo، DFS، monotonic', 'Brackets, undo, DFS, monotonic')],
          ['Queue', 'enqueue/dequeue O(1)', t('BFS، scheduling، buffering', 'BFS, scheduling, buffering')],
          ['Deque', t('الطرفين O(1)', 'Both ends O(1)'), t('sliding window max', 'Sliding window max')],
          ['Priority queue', 'push/pop O(log n)', t('top-k، Dijkstra', 'Top-k, Dijkstra')],
        ),
        mistake(
          'استخدام `shift()` في BFS على graph بمليون node ⇒ O(n²) فعليًا والـ solution تعمل timeout.',
          'Using `shift()` in BFS on a million-node graph => effectively O(n²) and the solution times out.',
        ),
        best(
          'في الإنترفيو، قول إن `shift` O(n) واستخدم index pointer — ده بيوري إنك فاهم الـ runtime مش بس الـ algorithm.',
          'In interviews, mention `shift` is O(n) and use an index pointer — it shows you understand the runtime, not just the algorithm.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه complexity الـ monotonic stack لـ next greater element؟', 'What is the complexity of the monotonic stack for next greater element?'),
        options: ['O(n²)', 'O(n log n)', 'O(n)', 'O(log n)'],
        answer: 2,
        explanation: t('كل index بيتعمله push مرة و pop مرة بالكتير.', 'Each index is pushed once and popped at most once.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `array.shift()` مش مناسب لـ queue كبير؟', 'Why is `array.shift()` unsuitable for a large queue?'),
        options: [t('بيرمي error', 'It throws'), t('O(n) لأنه بيعيد ترقيم كل العناصر', 'O(n) because it reindexes every element'), t('مش بيرجع قيمة', 'It returns nothing'), t('بيعكس الترتيب', 'It reverses the order')],
        answer: 1,
        explanation: t('الـ engines ممكن تحسنه أحيانًا بس مفيش ضمان؛ اعتبره O(n).', 'Engines sometimes optimize it, but there is no guarantee; treat it as O(n).'),
        difficulty: 'beginner',
      },
      {
        q: t('`isValid("(]")` بترجع إيه؟', 'What does `isValid("(]")` return?'),
        options: ['true', 'false', 'undefined', 'error'],
        answer: 1,
        explanation: t('الـ pop بيرجع `(` والمتوقع لـ `]` هو `[`.', 'pop returns `(` while `]` expects `[`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Min Stack', 'Min Stack'),
        difficulty: 'intermediate',
        requirements: [t('stack بيدعم `push` و `pop` و `top` و `getMin` كلهم O(1).', 'A stack supporting `push`, `pop`, `top` and `getMin`, all O(1).')],
        hints: [t('خزّن مع كل عنصر الـ min لحد اللحظة دي.', 'Store, with each element, the minimum so far.')],
        expected: t('push(5), push(2), push(7) ⇒ getMin()=2؛ pop(), pop() ⇒ getMin()=5', 'push(5), push(2), push(7) => getMin()=2; pop(), pop() => getMin()=5'),
        solution: { lang: 'javascript', code: `class MinStack {
  #s = [];   // [value, minSoFar]
  push(x) {
    const min = this.#s.length ? Math.min(x, this.#s.at(-1)[1]) : x;
    this.#s.push([x, min]);
  }
  pop() { return this.#s.pop()?.[0]; }
  top() { return this.#s.at(-1)?.[0]; }
  getMin() { return this.#s.at(-1)?.[1]; }
}
// All operations O(1), extra space O(n)` },
        explanation: t('كل entry شايل "الـ min لو الـ stack وقف هنا"، فالـ pop بيرجعنا تلقائيًا للـ min القديم.', 'Each entry stores "the min if the stack ended here", so popping restores the previous min automatically.'),
      },
      {
        title: t('Evaluate Reverse Polish Notation', 'Evaluate Reverse Polish Notation'),
        difficulty: 'beginner',
        requirements: [t('احسب expression مكتوب postfix: `["2","1","+","3","*"]`.', 'Evaluate a postfix expression: `["2","1","+","3","*"]`.'), t('القسمة بتقرب ناحية الصفر.', 'Division truncates toward zero.')],
        hints: [t('أرقام ⇒ push. operator ⇒ pop اتنين (خلي بالك من الترتيب).', 'Numbers => push. Operator => pop two (mind the order).')],
        expected: t('`["2","1","+","3","*"]` ⇒ 9', '`["2","1","+","3","*"]` => 9'),
        solution: { lang: 'javascript', code: `function evalRPN(tokens) {
  const ops = {
    '+': (a, b) => a + b,
    '-': (a, b) => a - b,
    '*': (a, b) => a * b,
    '/': (a, b) => Math.trunc(a / b),
  };
  const st = [];
  for (const tok of tokens) {
    if (tok in ops) {
      const b = st.pop(), a = st.pop();   // b is the right operand
      st.push(ops[tok](a, b));
    } else st.push(Number(tok));
  }
  return st.pop();
}
// O(n) time, O(n) space` },
        explanation: t('أول pop هو الـ operand اليمين؛ عكسهم بيبوظ الطرح والقسمة.', 'The first pop is the right operand; swapping them breaks subtraction and division.'),
      },
      {
        title: t('Sliding Window Maximum', 'Sliding Window Maximum'),
        difficulty: 'advanced',
        requirements: [t('رجع أكبر عنصر في كل window بحجم k في O(n).', 'Return the maximum of every window of size k in O(n).')],
        hints: [t('Deque من indices قيمهم تنازلية.', 'A deque of indices with decreasing values.')],
        expected: t('`([1,3,-1,-3,5,3,6,7], 3)` ⇒ `[3,3,5,5,6,7]`', '`([1,3,-1,-3,5,3,6,7], 3)` => `[3,3,5,5,6,7]`'),
        solution: { lang: 'javascript', code: `function maxSlidingWindow(nums, k) {
  const dq = [];      // indices; nums[dq] decreasing
  let head = 0;       // dq front pointer (avoid shift)
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    if (head < dq.length && dq[head] <= i - k) head++;              // left the window
    while (dq.length > head && nums[dq.at(-1)] <= nums[i]) dq.pop(); // useless now
    dq.push(i);
    if (i >= k - 1) out.push(nums[dq[head]]);
  }
  return out;
}
// O(n): each index pushed/popped once` },
        explanation: t('أي عنصر أصغر من الجديد وقبله مستحيل يبقى max تاني (الجديد أكبر وهيعيش أطول)، فبنرميه.', 'Any element smaller than the new one and before it can never be the max again (the new one is larger and lives longer), so we discard it.'),
      },
    ],
    interview: [
      {
        q: t('اعمل queue باستخدام 2 stacks. إيه الـ complexity؟', 'Implement a queue with two stacks. What is the complexity?'),
        a: t('`in` stack للـ enqueue، و `out` stack للـ dequeue. لما `out` يفضى، انقل كل `in` ليه (بيتعكس الترتيب). كل عنصر بيتنقل مرة واحدة ⇒ **amortized O(1)** للعمليتين.', 'An `in` stack for enqueue and an `out` stack for dequeue. When `out` is empty, move everything from `in` (reversing order). Each element moves once => **amortized O(1)** for both.'),
        level: 'junior',
        kind: 'coding',
      },
      {
        q: t('الـ call stack في JS علاقته إيه بالـ stack data structure؟', 'How does the JS call stack relate to the stack data structure?'),
        a: t('كل function call بيعمل push لـ frame (local variables، return address)، والـ return بيعمل pop. الـ recursion العميق بيملا الـ stack ⇒ `RangeError: Maximum call stack size exceeded`. الحل: تحويل الـ recursion لـ loop بـ stack صريح.', 'Each call pushes a frame (locals, return address) and each return pops it. Deep recursion fills it => `RangeError: Maximum call stack size exceeded`. The fix: convert recursion into a loop with an explicit stack.'),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['challenges-big-o', 'challenges-recursion-backtracking', 'challenges-trees-graphs', 'js-advanced'],
    realWorld: [
      t('الـ undo/redo في المحررات = اتنين stacks. والـ browser history نفس الفكرة.', 'Undo/redo in editors = two stacks. Browser history follows the same idea.'),
      t('الـ job queues (BullMQ، SQS) والـ event loop task queue هما FIFO queues.', 'Job queues (BullMQ, SQS) and the event loop task queue are FIFO queues.'),
    ],
  },
];
export default lessons;
