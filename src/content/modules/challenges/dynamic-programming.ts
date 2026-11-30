import { t, p, code, diagram, table, tip, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'challenges-dynamic-programming',
    title: t('مقدمة في الـ Dynamic Programming', 'Introduction to Dynamic Programming'),
    summary: t(
      'الـ DP = recursion + memory. إزاي تتعرف على overlapping subproblems، الفرق بين top-down (memoization) و bottom-up (tabulation)، وخطوات ثابتة تحل بيها climbing stairs و coin change و LCS.',
      'DP = recursion + memory. How to recognize overlapping subproblems, top-down (memoization) vs bottom-up (tabulation), and a repeatable recipe for climbing stairs, coin change and LCS.',
    ),
    difficulty: 'advanced',
    minutes: 24,
    prerequisites: ['challenges-recursion-backtracking', 'challenges-hash-maps'],
    objectives: [
      t('تتعرف على مسائل الـ DP من شكل السؤال', 'Recognize DP problems from the shape of the question'),
      t('تحوّل recursion exponential لـ O(n) بالـ memoization', 'Turn exponential recursion into O(n) with memoization'),
      t('تكتب الـ tabulation وتقلل الـ space لـ O(1) لما ينفع', 'Write tabulation and reduce space to O(1) when possible'),
      t('تطبق وصفة الـ 4 خطوات: state، transition، base، order', 'Apply the 4-step recipe: state, transition, base, order'),
    ],
    sections: [
      sec('why', t('ليه الـ recursion العادي بيفشل', 'Why plain recursion fails'), [
        p(
          "بص على `fib(n) = fib(n-1) + fib(n-2)`. الـ recursion المباشر بيحسب `fib(3)` مرات كتير جدًا — الشجرة بتكبر **O(2^n)**. `fib(50)` هتاخد دقايق. المشكلة إن فيه **overlapping subproblems**: نفس السؤال الصغير بيتسأل مرات كتير. الـ DP بيقول: احسب كل subproblem **مرة واحدة** وخزّنه.",
          'Look at `fib(n) = fib(n-1) + fib(n-2)`. Direct recursion computes `fib(3)` a huge number of times — the tree grows as **O(2^n)**. `fib(50)` takes minutes. The issue is **overlapping subproblems**: the same small question is asked over and over. DP says: compute each subproblem **once** and store it.',
        ),
        diagram(`
          flowchart TD
            F5["fib 5"] --> F4["fib 4"]
            F5 --> F3a["fib 3"]
            F4 --> F3b["fib 3"]
            F4 --> F2a["fib 2"]
            F3a --> F2b["fib 2"]
            F3a --> F1a["fib 1"]
            F3b --> F2c["fib 2"]
            F3b --> F1b["fib 1"]
        `, t('`fib 3` و `fib 2` بيتحسبوا أكتر من مرة.', '`fib 3` and `fib 2` are computed more than once.')),
        p(
          "الشرط التاني للـ DP هو **optimal substructure**: الإجابة المثلى للمسألة الكبيرة مبنية من إجابات مثلى لمسائل أصغر. علامات في السؤال: \"عدد الطرق\"، \"أقل/أكبر تكلفة\"، \"ممكن ولا لأ\"، مع اختيارات في كل خطوة.",
          'The second DP condition is **optimal substructure**: the optimal answer to the big problem is built from optimal answers to smaller ones. Signals in the question: "number of ways", "minimum/maximum cost", "is it possible", with choices at each step.',
        ),
      ]),
      sec('top-down-bottom-up', t('Top-down مقابل Bottom-up', 'Top-down vs bottom-up'), [
        code('javascript', `
          // Top-down: recursion + cache (memoization)
          function fibMemo(n, memo = new Map()) {
            if (n <= 1) return n;
            if (memo.has(n)) return memo.get(n);
            const v = fibMemo(n - 1, memo) + fibMemo(n - 2, memo);
            memo.set(n, v);
            return v;
          }

          // Bottom-up: fill a table from the base cases (tabulation)
          function fibTab(n) {
            if (n <= 1) return n;
            let prev = 0, cur = 1;            // only the last two cells are needed
            for (let i = 2; i <= n; i++) [prev, cur] = [cur, prev + cur];
            return cur;
          }
          console.log(fibMemo(50), fibTab(50));
        `, {
          notes: [
            ['4', 'الـ cache hit بيقطع الفرع كله — من 2^n لـ n call.', 'A cache hit prunes the whole branch — from 2^n down to n calls.'],
            ['13-14', 'بما إن كل خلية محتاجة آخر اتنين بس، الـ table كلها بتتحول لـ متغيرين ⇒ O(1) space.', 'Since each cell needs only the last two, the whole table collapses into two variables => O(1) space.'],
          ],
          output: '12586269025 12586269025',
        }),
        table(
          ['', 'Top-down (memo)', 'Bottom-up (tab)'],
          [t('الكتابة', 'Writing it'), t('سهلة: recursion + cache', 'Easy: recursion + cache'), t('محتاج تعرف ترتيب الحساب', 'Requires knowing evaluation order')],
          [t('بيحسب', 'Computes'), t('الـ states اللي محتاجها بس', 'Only states actually needed'), t('كل الـ states', 'Every state')],
          ['Stack overflow', t('ممكن مع n كبير', 'Possible for large n'), t('مستحيل', 'Impossible')],
          [t('تقليل الـ space', 'Space optimization'), t('صعب', 'Hard'), t('سهل (rolling array)', 'Easy (rolling array)')],
        ),
        tip(
          'في الإنترفيو: ابدأ بالـ recursion الواضح، ضيف memo، وبعدين لو فيه وقت حوّل لـ bottom-up وقلل الـ space. كل خطوة بتوري فهم.',
          'In interviews: start with the obvious recursion, add a memo, then if time allows convert to bottom-up and shrink space. Each step demonstrates understanding.',
        ),
      ]),
      sec('recipe', t('وصفة الـ 4 خطوات', 'The 4-step recipe'), [
        p(
          "1) **State**: `dp[i]` معناه إيه بالظبط؟ اكتبها بالكلام. 2) **Transition**: إزاي `dp[i]` بيتحسب من states أصغر؟ 3) **Base cases**. 4) **Order**: املا الـ table بترتيب يضمن إن اللي محتاجه اتحسب. خلينا نطبقها على **Coin Change**: أقل عدد عملات يكوّن `amount`.",
          '1) **State**: what exactly does `dp[i]` mean? Write it in words. 2) **Transition**: how is `dp[i]` computed from smaller states? 3) **Base cases**. 4) **Order**: fill the table so dependencies are ready. Apply it to **Coin Change**: the fewest coins summing to `amount`.',
        ),
        code('javascript', `
          // State: dp[a] = fewest coins to make amount a
          // Transition: dp[a] = 1 + min(dp[a - c]) over coins c <= a
          // Base: dp[0] = 0; Order: a from 1 to amount
          function coinChange(coins, amount) {
            const dp = new Array(amount + 1).fill(Infinity);
            dp[0] = 0;
            for (let a = 1; a <= amount; a++)
              for (const c of coins)
                if (c <= a && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;
            return dp[amount] === Infinity ? -1 : dp[amount];
          }
          console.log(coinChange([1, 5, 10, 25], 63), coinChange([2], 3));
        `, {
          notes: [['5', '`Infinity` معناها "مستحيل لحد دلوقتي" — و `Infinity + 1` لسه `Infinity` فمفيش حالات خاصة.', '`Infinity` means "impossible so far" — and `Infinity + 1` is still `Infinity`, so no special cases.']],
          output: '6 -1',
        }),
        mistake(
          'الـ greedy (خد أكبر عملة الأول) بيبان صح مع `[1,5,10,25]` بس بيفشل مع `[1,3,4]` و amount = 6: الـ greedy يدي 4+1+1 (3 عملات) والصح 3+3 (2).',
          'Greedy (take the largest coin first) looks right for `[1,5,10,25]` but fails for `[1,3,4]` with amount = 6: greedy gives 4+1+1 (3 coins), optimal is 3+3 (2).',
        ),
        p(
          "**2D DP**: لما الـ state محتاج متغيرين، زي **Longest Common Subsequence** بين نصين: `dp[i][j]` = طول الـ LCS لأول i حرف من `a` وأول j من `b`. لو الحرفين زي بعض: `dp[i-1][j-1] + 1`، غير كده `max(dp[i-1][j], dp[i][j-1])`. ده أساس أدوات الـ diff زي `git diff`.",
          '**2D DP**: when the state needs two variables, like the **Longest Common Subsequence** of two strings: `dp[i][j]` = LCS length of the first i chars of `a` and first j of `b`. If the chars match: `dp[i-1][j-1] + 1`, else `max(dp[i-1][j], dp[i][j-1])`. This underlies diff tools like `git diff`.',
        ),
        code('javascript', `
          function lcs(a, b) {
            const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
            for (let i = 1; i <= a.length; i++)
              for (let j = 1; j <= b.length; j++)
                dp[i][j] = a[i - 1] === b[j - 1]
                  ? dp[i - 1][j - 1] + 1
                  : Math.max(dp[i - 1][j], dp[i][j - 1]);
            return dp[a.length][b.length];
          }
          console.log(lcs('abcde', 'ace'));
        `, { output: '3' }),
        best(
          'اكتب تعريف الـ state كـ comment فوق الكود. نص الـ bugs في الـ DP سببها إن تعريف `dp[i]` مش واضح (شامل i ولا لأ؟ index ولا length؟).',
          'Write the state definition as a comment above the code. Half of DP bugs come from a fuzzy `dp[i]` (inclusive of i or not? index or length?).',
        ),
      ]),
      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          js: `let calls = 0;
function fibNaive(n) { calls++; return n <= 1 ? n : fibNaive(n - 1) + fibNaive(n - 2); }
const memo = new Map();
let memoCalls = 0;
function fibMemo(n) {
  memoCalls++;
  if (n <= 1) return n;
  if (memo.has(n)) return memo.get(n);
  const v = fibMemo(n - 1) + fibMemo(n - 2);
  memo.set(n, v);
  return v;
}
const n = 25;  // try 30, then 35 (naive gets slow!)
console.time('naive'); fibNaive(n); console.timeEnd('naive');
console.log('naive calls:', calls);
console.log('memo result:', fibMemo(n), 'memo calls:', memoCalls);`,
        }),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الشرطين اللي لازم يتحققوا عشان DP يفيد؟', 'Which two properties make DP applicable?'),
        options: [
          t('Sorted input و unique values', 'Sorted input and unique values'),
          t('Overlapping subproblems و optimal substructure', 'Overlapping subproblems and optimal substructure'),
          t('Recursion و loops', 'Recursion and loops'),
          t('Graph و tree', 'Graph and tree'),
        ],
        answer: 1,
        explanation: t('من غير overlap الـ memo مش بيوفر حاجة (زي merge sort)، ومن غير optimal substructure مانقدرش نبني الإجابة من الأجزاء.', 'Without overlap a memo saves nothing (like merge sort); without optimal substructure we cannot build the answer from parts.'),
        difficulty: 'intermediate',
      },
      {
        q: t('Climbing stairs (خطوة أو اتنين) لـ n = 5 فيها كام طريقة؟', 'Climbing stairs (1 or 2 steps) for n = 5: how many ways?'),
        options: ['5', '8', '10', '13'],
        answer: 1,
        explanation: t('`ways(n) = ways(n-1) + ways(n-2)` مع ways(1)=1، ways(2)=2 ⇒ 1,2,3,5,8.', '`ways(n) = ways(n-1) + ways(n-2)` with ways(1)=1, ways(2)=2 => 1,2,3,5,8.'),
        difficulty: 'beginner',
      },
      {
        q: t('ميزة الـ bottom-up الأساسية على الـ top-down في JS؟', 'The main advantage of bottom-up over top-down in JS?'),
        options: [t('أسهل في الكتابة', 'Easier to write'), t('مفيش خطر stack overflow وسهل تقلل الـ space', 'No stack overflow risk and easy space reduction'), t('دايمًا بيحسب states أقل', 'Always computes fewer states'), t('مش محتاج base case', 'Needs no base case')],
        answer: 1,
        explanation: t('loops بدل recursion، والـ rolling array بيقلل الـ memory.', 'Loops replace recursion, and a rolling array shrinks memory.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('House Robber', 'House Robber'),
        difficulty: 'intermediate',
        requirements: [
          t('بيوت في صف وكل بيت فيه فلوس. ماينفعش تسرق بيتين جنب بعض. رجّع أكبر مبلغ.', 'Houses in a row, each with money. You cannot rob two adjacent houses. Return the maximum amount.'),
          t('O(n) time و O(1) space.', 'O(n) time and O(1) space.'),
        ],
        hints: [t('`dp[i] = max(dp[i-1], dp[i-2] + nums[i])` — يا تسيب البيت ده يا تاخده وتسيب اللي قبله.', '`dp[i] = max(dp[i-1], dp[i-2] + nums[i])` — skip this house, or take it and skip the previous one.')],
        expected: t('`[2,7,9,3,1]` ⇒ 12 (2 + 9 + 1)', '`[2,7,9,3,1]` => 12 (2 + 9 + 1)'),
        solution: { lang: 'typescript', code: `function rob(nums: number[]): number {
  let skip = 0, take = 0;           // best total up to i-2, up to i-1
  for (const x of nums) {
    [skip, take] = [take, Math.max(take, skip + x)];
  }
  return take;
}
// Time O(n), Space O(1)` },
        explanation: t('نفس شكل fibonacci بالظبط: كل state محتاج آخر اتنين بس، فـ متغيرين كفاية.', 'Exactly the fibonacci shape: each state needs only the last two, so two variables suffice.'),
      },
      {
        title: t('Longest Increasing Subsequence', 'Longest Increasing Subsequence'),
        difficulty: 'advanced',
        requirements: [t('رجّع طول أطول subsequence متزايدة تمامًا.', 'Return the length of the longest strictly increasing subsequence.'), t('ابدأ بـ O(n²) DP، وبعدين حسّنها لـ O(n log n).', 'Start with O(n²) DP, then improve to O(n log n).')],
        hints: [
          t('`dp[i]` = طول أطول LIS بتنتهي عند i.', '`dp[i]` = length of the longest LIS ending at i.'),
          t('للـ O(n log n): احتفظ بـ `tails[k]` = أصغر نهاية لـ subsequence طولها k+1، واستخدم binary search.', 'For O(n log n): keep `tails[k]` = smallest tail of an increasing subsequence of length k+1, and binary search into it.'),
        ],
        expected: t('`[10,9,2,5,3,7,101,18]` ⇒ 4 (2,3,7,18)', '`[10,9,2,5,3,7,101,18]` => 4 (2,3,7,18)'),
        solution: { lang: 'javascript', code: `// O(n^2) DP
function lisQuadratic(nums) {
  const dp = new Array(nums.length).fill(1);
  for (let i = 0; i < nums.length; i++)
    for (let j = 0; j < i; j++)
      if (nums[j] < nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
  return Math.max(0, ...dp);
}

// O(n log n) patience sorting
function lis(nums) {
  const tails = [];
  for (const x of nums) {
    let lo = 0, hi = tails.length;
    while (lo < hi) {                     // first tail >= x
      const mid = (lo + hi) >> 1;
      if (tails[mid] >= x) hi = mid; else lo = mid + 1;
    }
    tails[lo] = x;                        // replace or append
  }
  return tails.length;
}` },
        explanation: t('`tails` مش الـ LIS نفسها، بس طولها صح: تبديل نهاية بأصغر منها بيفتح فرص أكتر للأرقام الجاية. ده بيربط الـ DP بالـ binary search من [[challenges-sorting-binary-search]].', '`tails` is not the LIS itself, but its length is correct: replacing a tail with a smaller value opens more room for future numbers. This ties DP to binary search from [[challenges-sorting-binary-search]].'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين memoization و caching عادي؟', 'What is the difference between memoization and ordinary caching?'),
        a: t('الـ memoization نوع من الـ caching لـ **pure function**: نفس الـ input ⇒ نفس الـ output دايمًا، فالـ cache مش محتاج invalidation. الـ caching العام (HTTP، Redis) بيتعامل مع data بتتغير فمحتاج TTL و invalidation.', 'Memoization is caching for a **pure function**: the same input always yields the same output, so the cache never needs invalidation. General caching (HTTP, Redis) deals with changing data, so it needs TTLs and invalidation.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('تعرف منين إن مسألة DP ولا greedy؟', 'How do you tell whether a problem is DP or greedy?'),
        a: t('جرّب تلاقي counter-example للـ greedy (زي coins `[1,3,4]`). لو الاختيار المحلي الأحسن ممكن يبوظ الإجابة النهائية، يبقى محتاج تجرب كل الاختيارات ⇒ DP. الـ greedy بيشتغل لما تقدر تثبت إن الاختيار المحلي آمن (exchange argument).', 'Try to find a counter-example to greedy (like coins `[1,3,4]`). If the locally best choice can ruin the final answer, you must consider all choices => DP. Greedy works when you can prove the local choice is safe (exchange argument).'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['challenges-recursion-backtracking', 'challenges-sorting-binary-search', 'challenges-hash-maps', 'challenges-trees-graphs'],
    realWorld: [
      t('`git diff` والـ text diffing مبنيين على LCS / edit distance.', '`git diff` and text diffing are built on LCS / edit distance.'),
      t('الـ spell checkers بتستخدم edit distance (Levenshtein) عشان تقترح الكلمة الأقرب.', 'Spell checkers use edit distance (Levenshtein) to suggest the closest word.'),
      t('`useMemo` و `computed` في الـ frameworks هما memoization لـ pure computations.', '`useMemo` and `computed` in frameworks are memoization of pure computations.'),
    ],
  },
];
export default lessons;
