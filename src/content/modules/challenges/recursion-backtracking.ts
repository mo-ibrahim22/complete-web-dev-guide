import { t, p, code, diagram, table, tip, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'challenges-recursion-backtracking',
    title: t('تحديات الـ Recursion والـ Backtracking', 'Recursion and Backtracking Challenges'),
    summary: t(
      'إزاي تفكر recursively (base case + خطوة أصغر)، والـ backtracking template (choose → explore → unchoose) لحل subsets و permutations و combination sum.',
      'How to think recursively (base case + smaller step), and the backtracking template (choose → explore → unchoose) for subsets, permutations and combination sum.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['challenges-big-o', 'challenges-stacks-queues'],
    objectives: [
      t('تكتب أي recursion بـ base case واضح و recursive case بيصغّر المسألة', 'Write any recursion with a clear base case and a recursive case that shrinks the problem'),
      t('تحفظ الـ backtracking template وتطبقه على subsets و permutations', 'Memorize the backtracking template and apply it to subsets and permutations'),
      t('تحسب complexity الـ recursion trees (2^n، n!)', 'Compute the complexity of recursion trees (2^n, n!)'),
      t('تعرف امتى تعمل pruning عشان تقطع فروع مالهاش لازمة', 'Know when to prune branches that cannot lead to a solution'),
    ],
    sections: [
      sec('think-recursively', t('إزاي تفكر recursively', 'Thinking recursively'), [
        p(
          "بص، أي recursion صح ليها حاجتين بس: **base case** (أصغر مسألة إجابتها معروفة من غير تفكير) و **recursive case** (حل المسألة بالاعتماد على نسخة *أصغر* منها). السر إنك **تثق** في الـ recursive call: افترض إن `f(n-1)` شغالة صح، وفكر بس إزاي تبني `f(n)` منها. ماتحاولش تتبع كل الـ calls في دماغك.",
          'Every correct recursion has just two parts: a **base case** (the smallest problem whose answer is known outright) and a **recursive case** (solving the problem using a *smaller* version of itself). The trick is to **trust** the recursive call: assume `f(n-1)` works, and think only about building `f(n)` from it. Do not try to trace every call in your head.',
        ),
        code('javascript', `
          // Sum of a nested array: [1, [2, [3, 4]], 5] -> 15
          function deepSum(arr) {
            let total = 0;
            for (const x of arr) {
              total += Array.isArray(x) ? deepSum(x) : x;   // trust the call
            }
            return total;                                    // empty array => 0 (base case)
          }
          console.log(deepSum([1, [2, [3, 4]], 5]));

          // Power in O(log n) by halving the problem
          function pow(x, n) {
            if (n === 0) return 1;
            const half = pow(x, Math.floor(n / 2));
            return n % 2 === 0 ? half * half : half * half * x;
          }
          console.log(pow(2, 10));
        `, {
          notes: [
            ['5', 'الـ nested array أصغر من الأصلي، فالـ recursion أكيد هتخلص.', 'The nested array is smaller than the original, so the recursion must terminate.'],
            ['13-15', 'بنقسم `n` على 2 كل مرة ⇒ عمق الـ recursion O(log n) بدل O(n).', 'Halving `n` each time => recursion depth O(log n) instead of O(n).'],
          ],
          output: '15\n1024',
        }),
        mistake(
          'نسيان الـ base case أو إن الـ recursive call مش بيصغّر المسألة ⇒ `RangeError: Maximum call stack size exceeded`.',
          'Forgetting the base case, or a recursive call that does not shrink the problem => `RangeError: Maximum call stack size exceeded`.',
        ),
        tip(
          'الـ call stack في V8 بيستحمل حوالي 10k frames. لو الـ input ممكن يبقى عمقه أكبر من كده (linked list طويلة مثلًا)، حوّل لـ loop بـ stack صريح زي ما شفنا في [[challenges-stacks-queues]].',
          'V8\'s call stack handles roughly 10k frames. If input depth can exceed that (a long linked list, say), convert to a loop with an explicit stack as seen in [[challenges-stacks-queues]].',
        ),
      ]),
      sec('backtracking-template', t('الـ Backtracking template', 'The backtracking template'), [
        p(
          "الـ backtracking هو recursion بيستكشف **كل الاختيارات** خطوة بخطوة، ولما يوصل لطريق مسدود بيرجع خطوة (**undo**) ويجرب اختيار تاني. زي ما بتدور على مفتاحك: تفتح درج، مش فيه، تقفله وتفتح اللي بعده. الشكل ثابت تقريبًا في كل المسائل: **choose → explore → unchoose**.",
          'Backtracking is recursion that explores **every choice** step by step; when it hits a dead end it steps back (**undo**) and tries another choice. Like searching for your keys: open a drawer, not there, close it and open the next. The shape is nearly identical in every problem: **choose → explore → unchoose**.',
        ),
        code('javascript', `
          function backtrack(path, choices, results) {
            if (isComplete(path)) {
              results.push([...path]);      // COPY — path keeps mutating
              return;
            }
            for (const c of choices) {
              if (!isValid(path, c)) continue;  // prune
              path.push(c);                     // choose
              backtrack(path, choices, results);// explore
              path.pop();                       // unchoose
            }
          }
        `, {
          notes: [
            ['3', 'أشهر bug: تعمل push لـ `path` نفسه، وفي الآخر كل النتائج بتبقى نفس الـ array الفاضي.', 'The most common bug: pushing `path` itself — at the end every result is the same empty array.'],
            ['7', 'الـ pruning هو اللي بيفرق بين solution بتخلص في ms وواحدة بتعمل timeout.', 'Pruning is what separates a solution that finishes in ms from one that times out.'],
          ],
        }),
        diagram(`
          flowchart TD
            R["[]"] --> A["[1]"]
            R --> B["[2]"]
            R --> C["[3]"]
            A --> AB["[1,2]"]
            A --> AC["[1,3]"]
            B --> BC["[2,3]"]
            AB --> ABC["[1,2,3]"]
        `, t('شجرة الـ subsets لـ [1,2,3]: كل node هي subset صحيحة.', 'The subsets tree for [1,2,3]: every node is a valid subset.')),
        code('javascript', `
          function subsets(nums) {
            const res = [];
            const path = [];
            function dfs(start) {
              res.push([...path]);                 // every node is an answer
              for (let i = start; i < nums.length; i++) {
                path.push(nums[i]);
                dfs(i + 1);                        // only move forward => no duplicates
                path.pop();
              }
            }
            dfs(0);
            return res;
          }
          console.log(JSON.stringify(subsets([1, 2, 3])));
        `, {
          notes: [['8', '`i + 1` بيمنع `[2,1]` لو عندنا `[1,2]` خلاص.', '`i + 1` prevents `[2,1]` once `[1,2]` exists.']],
          output: '[[],[1],[1,2],[1,2,3],[1,3],[2],[2,3],[3]]',
        }),
      ]),
      sec('permutations', t('Permutations و pruning', 'Permutations and pruning'), [
        p(
          "في الـ permutations الترتيب بيفرق، فكل خطوة ممكن تختار **أي** عنصر لسه ما اتاخدش. بنستخدم `used` array بدل `start` index. عدد النتائج n! فالـ complexity O(n · n!) — مستحيل تبقى أسرع لأن الـ output نفسه بالحجم ده.",
          'In permutations order matters, so each step may pick **any** element not yet used. We track a `used` array instead of a `start` index. There are n! results, so complexity is O(n · n!) — it cannot be faster since the output itself is that big.',
        ),
        code('javascript', `
          function permute(nums) {
            const res = [], path = [], used = new Array(nums.length).fill(false);
            function dfs() {
              if (path.length === nums.length) { res.push([...path]); return; }
              for (let i = 0; i < nums.length; i++) {
                if (used[i]) continue;
                used[i] = true; path.push(nums[i]);
                dfs();
                used[i] = false; path.pop();
              }
            }
            dfs();
            return res;
          }
          console.log(permute([1, 2, 3]).length);
        `, { output: '6' }),
        table(
          [t('المسألة', 'Problem'), t('عدد النتائج', 'Result count'), t('الـ Time', 'Time'), t('المفتاح', 'Key trick')],
          ['Subsets', '2^n', 'O(n · 2^n)', t('`start` index، كل node إجابة', '`start` index, every node is an answer')],
          ['Permutations', 'n!', 'O(n · n!)', t('`used[]`، الإجابة عند الـ leaf', '`used[]`, answer at the leaf')],
          ['Combination sum', t('متغير', 'Varies'), t('exponential', 'Exponential'), t('sort + break لما المجموع يعدّي', 'Sort + break once sum overshoots')],
          ['N-Queens', t('متغير', 'Varies'), 'O(n!)', t('Sets للأعمدة والـ diagonals', 'Sets for columns and diagonals')],
        ),
        best(
          'رتّب الـ input الأول. ده بيخليك تعمل `break` بدل `continue` لما القيمة تعدّي الـ target، وبيخليك تتخطى الـ duplicates بـ `if (i > start && nums[i] === nums[i-1]) continue`.',
          'Sort the input first. It lets you `break` instead of `continue` once a value exceeds the target, and skip duplicates with `if (i > start && nums[i] === nums[i-1]) continue`.',
        ),
      ]),
      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        p(
          "غيّر الـ `target` والـ `candidates` وشوف عدد الـ calls قبل وبعد الـ pruning.",
          'Change `target` and `candidates` and compare the call count with and without pruning.',
        ),
        playground({
          js: `const candidates = [2, 3, 5, 7];
const target = 12;
let calls = 0;

function combinationSum(nums, target, prune) {
  nums = [...nums].sort((a, b) => a - b);
  const res = [], path = [];
  function dfs(start, remaining) {
    calls++;
    if (remaining === 0) { res.push([...path]); return; }
    for (let i = start; i < nums.length; i++) {
      if (nums[i] > remaining) { if (prune) break; else continue; }
      path.push(nums[i]);
      dfs(i, remaining - nums[i]);   // i, not i+1: reuse allowed
      path.pop();
    }
  }
  dfs(0, target);
  return res;
}

calls = 0;
console.log(JSON.stringify(combinationSum(candidates, target, true)), 'calls with break:', calls);
calls = 0;
combinationSum(candidates, target, false);
console.log('calls with continue:', calls);`,
        }),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنعمل `res.push([...path])` مش `res.push(path)`؟', 'Why `res.push([...path])` rather than `res.push(path)`?'),
        options: [
          t('عشان الأداء', 'For performance'),
          t('لأن `path` بيتعدل بعدين بالـ pop، فلازم snapshot', 'Because `path` is mutated later by pop, so we need a snapshot'),
          t('عشان الـ TypeScript', 'Because of TypeScript'),
          t('مفيش فرق', 'No difference'),
        ],
        answer: 1,
        explanation: t('الـ arrays references؛ من غير copy كل النتائج بتشاور على نفس الـ array اللي في الآخر بيبقى فاضي.', 'Arrays are references; without a copy every result points to the same array, which ends up empty.'),
        difficulty: 'beginner',
      },
      {
        q: t('كام subset لـ array فيه 20 عنصر؟', 'How many subsets does a 20-element array have?'),
        options: ['400', '20!', '2^20 ≈ 1M', '20'],
        answer: 2,
        explanation: t('كل عنصر يا داخل يا لأ ⇒ 2^n.', 'Each element is either in or out => 2^n.'),
        difficulty: 'beginner',
      },
      {
        q: t('في combination sum مع إعادة الاستخدام، الـ recursive call بياخد إيه كـ start؟', 'In combination sum with reuse, what start does the recursive call take?'),
        options: ['0', 'i', 'i + 1', 'start + 1'],
        answer: 1,
        explanation: t('`i` بيسمح نختار نفس العنصر تاني، ومايرجعش لعناصر قبله فمفيش تكرار بترتيب مختلف.', '`i` allows picking the same element again without going back, so no reordered duplicates.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه الـ space complexity لـ recursion عمقها n (من غير الـ output)؟', 'What is the space complexity of a recursion of depth n (excluding output)?'),
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(2^n)'],
        answer: 2,
        explanation: t('كل frame على الـ call stack بياخد مساحة، والعمق n.', 'Every frame on the call stack takes space, and the depth is n.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Generate Parentheses', 'Generate Parentheses'),
        difficulty: 'intermediate',
        requirements: [
          t('رجّع كل تركيبات الأقواس الصحيحة لـ n زوج.', 'Return every valid combination of n pairs of parentheses.'),
          t('ماتولّدش تركيبات غلط وتفلترها بعدين.', 'Do not generate invalid strings and filter later.'),
        ],
        hints: [
          t('تقدر تحط `(` لو `open < n`، و `)` لو `close < open`.', 'You may add `(` if `open < n`, and `)` if `close < open`.'),
        ],
        expected: t('`n = 3` ⇒ `["((()))","(()())","(())()","()(())","()()()"]`', '`n = 3` => `["((()))","(()())","(())()","()(())","()()()"]`'),
        solution: { lang: 'typescript', code: `function generateParenthesis(n: number): string[] {
  const res: string[] = [];
  function dfs(s: string, open: number, close: number): void {
    if (s.length === 2 * n) { res.push(s); return; }
    if (open < n) dfs(s + '(', open + 1, close);
    if (close < open) dfs(s + ')', open, close + 1);
  }
  dfs('', 0, 0);
  return res;
}
// Time: O(4^n / sqrt(n)) — the Catalan number of results, each of length 2n
// Space: O(n) recursion depth` },
        explanation: t('الشرطين هما الـ pruning: أي فرع هيطلع قوس مقفول من غير مفتوح مش بيتولد أصلًا. وبما إن الـ string immutable مش محتاجين undo.', 'The two conditions are the pruning: any branch that would close an unopened bracket is never generated. Strings are immutable, so no explicit undo is needed.'),
      },
      {
        title: t('Word Search في grid', 'Word Search in a grid'),
        difficulty: 'advanced',
        requirements: [
          t('رجّع `true` لو الكلمة موجودة في الـ grid بحروف متجاورة (فوق/تحت/يمين/شمال).', 'Return `true` if the word exists in the grid via adjacent cells (up/down/left/right).'),
          t('نفس الخلية ماتتستخدمش مرتين في نفس الكلمة.', 'The same cell may not be used twice in one word.'),
        ],
        hints: [
          t('علّم الخلية مؤقتًا بـ `#` وأرجعها بعد الـ explore.', 'Temporarily mark the cell with `#` and restore it after exploring.'),
        ],
        expected: t('`[["A","B"],["C","D"]]`، `"ABDC"` ⇒ true، `"ABCD"` ⇒ false', '`[["A","B"],["C","D"]]`, `"ABDC"` => true, `"ABCD"` => false'),
        solution: { lang: 'javascript', code: `function exist(board, word) {
  const R = board.length, C = board[0].length;
  function dfs(r, c, k) {
    if (k === word.length) return true;
    if (r < 0 || c < 0 || r >= R || c >= C || board[r][c] !== word[k]) return false;
    const saved = board[r][c];
    board[r][c] = '#';                         // choose
    const found = dfs(r + 1, c, k + 1) || dfs(r - 1, c, k + 1) ||
                  dfs(r, c + 1, k + 1) || dfs(r, c - 1, k + 1);  // explore
    board[r][c] = saved;                       // unchoose
    return found;
  }
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++)
      if (dfs(r, c, 0)) return true;
  return false;
}
// Time: O(R * C * 3^L) — 3 directions after the first step; Space: O(L) depth` },
        explanation: t('تعديل الـ board in-place بدل `visited` Set بيوفر memory، بس لازم ترجعه — وده بالظبط الـ unchoose.', 'Mutating the board in place instead of a `visited` Set saves memory, but you must restore it — that is exactly the unchoose step.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين recursion و backtracking و DFS؟', 'What is the difference between recursion, backtracking and DFS?'),
        a: t('الـ recursion أسلوب تنفيذ (function بتنادي نفسها). الـ DFS طريقة تمشي بيها graph/tree للعمق الأول. الـ backtracking هو DFS على **شجرة القرارات** مع undo للحالة و pruning للفروع الميتة. كل backtracking هو DFS، بس مش كل DFS backtracking.', 'Recursion is an implementation technique (a function calling itself). DFS is a depth-first way to traverse a graph/tree. Backtracking is DFS over a **decision tree** with state undo and pruning of dead branches. All backtracking is DFS, but not all DFS is backtracking.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('الـ recursion عندك عملت stack overflow على input كبير. تعمل إيه؟', 'Your recursion overflows the stack on large input. What do you do?'),
        a: t('أولًا أتأكد إن مفيش bug في الـ base case. لو العمق حقيقي، أحوّلها لـ loop بـ stack صريح (array). JS مافيهوش tail-call optimization عمليًا (Safari بس)، فماينفعش أعتمد عليه.', 'First confirm the base case is not buggy. If the depth is genuine, convert to a loop with an explicit array stack. JS engines do not practically implement tail-call optimization (only Safari), so you cannot rely on it.'),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('إمتى memoization تحل المشكلة بدل كده؟', 'When does memoization solve it instead?')],
      },
      {
        q: t('اكتب `flatten(arr, depth)` recursively.', 'Write `flatten(arr, depth)` recursively.'),
        a: t('لكل عنصر: لو array و `depth > 0` اعمل spread لـ `flatten(x, depth - 1)`، غير كده push. الـ base case ضمني: array فاضي أو depth = 0. O(total elements).', 'For each element: if it is an array and `depth > 0`, spread `flatten(x, depth - 1)`, otherwise push it. The base case is implicit: empty array or depth 0. O(total elements).'),
        level: 'junior',
        kind: 'coding',
        code: { lang: 'javascript', code: `const flatten = (arr, depth = Infinity) =>
  arr.reduce((acc, x) =>
    Array.isArray(x) && depth > 0 ? acc.concat(flatten(x, depth - 1)) : acc.concat([x]), []);` },
      },
    ],
    related: ['challenges-big-o', 'challenges-stacks-queues', 'challenges-trees-graphs', 'challenges-dynamic-programming', 'js-advanced'],
    realWorld: [
      t('أي tree في الشغل (DOM، file system، nested comments، JSON) بيتعالج recursively.', 'Any tree at work (DOM, file system, nested comments, JSON) is processed recursively.'),
      t('الـ Sudoku solvers والـ schedulers اللي بتوزع مواعيد بقيود بتستخدم backtracking مع pruning.', 'Sudoku solvers and constraint-based schedulers use backtracking with pruning.'),
    ],
  },
];
export default lessons;
