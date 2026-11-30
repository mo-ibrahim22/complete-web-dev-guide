import { t, p, ul, code, table, tip, mistake, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'challenges-arrays-strings',
    title: t('تحديات الـ Arrays والـ Strings', 'Arrays and Strings Challenges'),
    summary: t(
      'أنماط أساسية: prefix sums، in-place manipulation، Kadane، و character counting — مع تحديات بحلول وتحليل.',
      'Core patterns: prefix sums, in-place manipulation, Kadane\'s algorithm and character counting, with solved challenges and analysis.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    group: t('الأنماط الأساسية', 'Core Patterns'),
    prerequisites: ['challenges-big-o'],
    objectives: [
      t('تستخدم الـ prefix sum عشان تجاوب على range queries في O(1)', 'Use prefix sums to answer range queries in O(1)'),
      t('تعدل array in-place بـ write pointer', 'Modify an array in place with a write pointer'),
      t('تطبق Kadane لأكبر subarray sum', 'Apply Kadane for the maximum subarray sum'),
      t('تتعامل مع الـ strings كـ arrays من الحروف وتعرف حدود Unicode', 'Treat strings as character arrays and know Unicode pitfalls'),
    ],
    sections: [
      sec('patterns', t('الأنماط', 'The patterns'), [
        table(
          [t('النمط', 'Pattern'), t('علامته في السؤال', 'Signal in the problem'), t('التعقيد', 'Complexity')],
          ['Prefix sum', t('"مجموع range"، "subarray sum = k"', '"range sum", "subarray sum equals k"'), t('O(n) تجهيز، O(1) سؤال', 'O(n) build, O(1) query')],
          ['Write pointer', t('"in-place"، "شيل العناصر"، "O(1) extra space"', '"in-place", "remove elements", "O(1) extra space"'), 'O(n) / O(1)'],
          ['Kadane', t('"أكبر subarray متصل"', '"maximum contiguous subarray"'), 'O(n) / O(1)'],
          [t('عدّ الحروف', 'Char counting'), t('anagram، palindrome permutation', 'Anagram, palindrome permutation'), 'O(n) / O(k)'],
          [t('عكس in-place', 'In-place reverse'), t('rotate، reverse words', 'Rotate, reverse words'), 'O(n) / O(1)'],
        ),
        code('javascript', `
          // Prefix sum: pre[i] = sum of a[0..i-1]
          const a = [3, 1, 4, 1, 5];
          const pre = [0];
          for (const x of a) pre.push(pre.at(-1) + x);   // [0,3,4,8,9,14]
          const rangeSum = (l, r) => pre[r + 1] - pre[l]; // inclusive l..r
          console.log(rangeSum(1, 3));
        `, {
          notes: [[2, 'الـ 0 في الأول بيشيل الـ edge case بتاع l = 0.', 'The leading 0 removes the l = 0 edge case.']],
          output: '6',
        }),
        code('javascript', `
          // Kadane: best sum of a subarray ending here = max(x, prevBest + x)
          function maxSubArray(nums) {
            let cur = nums[0], best = nums[0];
            for (let i = 1; i < nums.length; i++) {
              cur = Math.max(nums[i], cur + nums[i]);
              best = Math.max(best, cur);
            }
            return best;
          }
          console.log(maxSubArray([-2, 1, -3, 4, -1, 2, 1, -5, 4]));
        `, {
          notes: [[5, 'لو المجموع السابق سالب، أحسن نبدأ من جديد من العنصر الحالي.', 'If the running sum is negative, it is better to restart at the current element.']],
          output: '6',
        }),
        mistake(
          'خلي بالك: `str.length` بيعد UTF-16 code units مش حروف. الإيموجي "😀" طوله 2. لو السؤال فيه Unicode استخدم `[...str]` أو `Intl.Segmenter`.',
          'Careful: `str.length` counts UTF-16 code units, not characters. The emoji "😀" has length 2. For Unicode-heavy input use `[...str]` or `Intl.Segmenter`.',
        ),
      ]),
      sec('playground', t('جرّب', 'Try it'), [
        playground({
          title: t('Prefix sum و Kadane', 'Prefix sum and Kadane'),
          js: `
            const nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4];
            let cur = nums[0], best = nums[0], start = 0, bestRange = [0, 0];
            for (let i = 1; i < nums.length; i++) {
              if (nums[i] > cur + nums[i]) { cur = nums[i]; start = i; } else cur += nums[i];
              if (cur > best) { best = cur; bestRange = [start, i]; }
            }
            console.log('best sum', best, 'range', bestRange, nums.slice(bestRange[0], bestRange[1] + 1));
          `,
        }),
        tip(
          'قبل ما تكتب أي حل، اسأل: الأرقام ممكن تبقى سالبة؟ الـ array ممكن تبقى فاضية؟ مسموح أعدل الـ input؟ الإجابات بتغير الحل.',
          'Before coding, ask: can numbers be negative? Can the array be empty? May I mutate the input? The answers change the solution.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('Kadane بيشتغل صح لو كل الأرقام سالبة؟', 'Does Kadane work when all numbers are negative?'),
        options: [t('أيوه لو بدأنا بـ nums[0] مش 0', 'Yes, if we initialize with nums[0], not 0'), t('لا أبدًا', 'Never'), t('بس لو رتبناها', 'Only if sorted'), t('بس لو n زوجي', 'Only if n is even')],
        answer: 0,
        explanation: t('لو بدأنا best = 0 هيرجع 0 غلط؛ البداية بأول عنصر بترجع أكبر سالب.', 'Starting best at 0 would wrongly return 0; starting with the first element returns the largest negative.'),
        difficulty: 'intermediate',
      },
      {
        q: t('مجموع range في prefix sum `pre` (بـ 0 في الأول) من l لـ r؟', 'Range sum l..r with a prefix array `pre` that starts with 0?'),
        options: ['pre[r] - pre[l]', 'pre[r + 1] - pre[l]', 'pre[r] - pre[l - 1]', 'pre[r + 1] + pre[l]'],
        answer: 1,
        explanation: t('`pre[i]` = مجموع أول i عناصر.', '`pre[i]` is the sum of the first i elements.'),
        difficulty: 'beginner',
      },
      {
        q: t('`"😀".length` في JavaScript؟', '`"😀".length` in JavaScript?'),
        options: ['1', '2', '4', 'undefined'],
        answer: 1,
        explanation: t('الإيموجي ده surrogate pair من 2 UTF-16 units.', 'That emoji is a surrogate pair of two UTF-16 units.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Move Zeroes (in-place)', 'Move Zeroes (in place)'),
        difficulty: 'beginner',
        requirements: [
          t('انقل كل الأصفار لآخر الـ array مع الحفاظ على ترتيب الباقي', 'Move all zeros to the end while keeping the order of other elements'),
          t('من غير array إضافية', 'No extra array'),
        ],
        hints: [t('write pointer بيشاور على المكان اللي هيتحط فيه العنصر الجاي غير الصفر', 'A write pointer marks where the next non-zero goes')],
        expected: t('[0,1,0,3,12] → [1,3,12,0,0]', '[0,1,0,3,12] → [1,3,12,0,0]'),
        solution: {
          lang: 'typescript',
          code: `function moveZeroes(nums: number[]): void {
  let w = 0;
  for (let r = 0; r < nums.length; r++) {
    if (nums[r] !== 0) {
      [nums[w], nums[r]] = [nums[r], nums[w]];
      w++;
    }
  }
}`,
        },
        explanation: t('الـ swap بيحط كل عنصر غير صفري في مكانه والأصفار بتتزق لورا. Time O(n)، Space O(1).', 'Swapping places each non-zero in order and pushes zeros back. Time O(n), Space O(1).'),
      },
      {
        title: t('Valid Anagram', 'Valid Anagram'),
        difficulty: 'beginner',
        requirements: [t('ارجع true لو s و t نفس الحروف بنفس العدد', 'Return true if s and t contain the same letters with the same counts')],
        expected: t('isAnagram("listen","silent") → true', 'isAnagram("listen","silent") → true'),
        solution: {
          lang: 'typescript',
          code: `function isAnagram(s: string, t: string): boolean {
  if (s.length !== t.length) return false;
  const count = new Map<string, number>();
  for (const ch of s) count.set(ch, (count.get(ch) ?? 0) + 1);
  for (const ch of t) {
    const c = count.get(ch);
    if (!c) return false;
    count.set(ch, c - 1);
  }
  return true;
}`,
        },
        explanation: t('عدّ الحروف بدل الترتيب: O(n) بدل O(n log n). Space O(k) حيث k عدد الحروف المختلفة. لو حروف إنجليزي صغيرة بس، array طولها 26 أسرع.', 'Counting beats sorting: O(n) instead of O(n log n). Space O(k) for k distinct characters. For lowercase English only, a 26-length array is faster.'),
      },
      {
        title: t('Product of Array Except Self', 'Product of Array Except Self'),
        difficulty: 'intermediate',
        requirements: [
          t('ارجع array كل عنصر فيها حاصل ضرب كل العناصر ما عدا نفسه', 'Return an array where each element is the product of all others'),
          t('من غير قسمة، و O(n)', 'No division, O(n)'),
        ],
        hints: [t('prefix product من الشمال و suffix product من اليمين', 'A prefix product from the left and a suffix product from the right')],
        expected: t('[1,2,3,4] → [24,12,8,6]', '[1,2,3,4] → [24,12,8,6]'),
        solution: {
          lang: 'typescript',
          code: `function productExceptSelf(nums: number[]): number[] {
  const n = nums.length;
  const out = new Array<number>(n).fill(1);
  let left = 1;
  for (let i = 0; i < n; i++) { out[i] = left; left *= nums[i]; }
  let right = 1;
  for (let i = n - 1; i >= 0; i--) { out[i] *= right; right *= nums[i]; }
  return out;
}`,
        },
        explanation: t('كل خانة = (ضرب اللي على شمالها) × (ضرب اللي على يمينها). Time O(n)، Space O(1) إضافي (الـ output مش بيتحسب).', 'Each slot = (product to its left) × (product to its right). Time O(n), O(1) extra space (output excluded).'),
      },
    ],
    interview: [
      {
        q: t('اشرح Kadane وليه هو صح.', 'Explain Kadane\'s algorithm and why it is correct.'),
        a: t('أحسن subarray بيخلص عند i يا إما بيبدأ من i، يا إما امتداد لأحسن subarray بيخلص عند i-1. فبنحتفظ بـ `cur` ونقارن بـ `best`. ده DP بـ state واحد، Time O(n) و Space O(1).', 'The best subarray ending at i either starts at i or extends the best subarray ending at i-1. We keep `cur` and track `best`. It is a one-state DP: O(n) time, O(1) space.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'javascript', code: 'cur = Math.max(x, cur + x); best = Math.max(best, cur);' },
        followUps: [t('رجّع الـ indices كمان', 'Return the indices as well'), t('ولو الـ array دائرية؟', 'What if the array is circular?')],
        mistakes: [t('تبدأ `best = 0` فتفشل مع الأرقام السالبة كلها', 'Initializing `best = 0`, which fails for all-negative input')],
      },
      {
        q: t('Subarray Sum Equals K: ليه sliding window مش شغال هنا؟', 'Subarray Sum Equals K: why does a sliding window fail here?'),
        a: t('لأن فيه أرقام سالبة، فتوسيع الـ window ممكن يقلل المجموع، والـ window مش monotonic. الحل: prefix sum + hash map بيعد كم مرة شفنا `prefix - k`. O(n).', 'Because negatives exist, expanding the window can decrease the sum, so it is not monotonic. Use prefix sums + a hash map counting occurrences of `prefix - k`. O(n).'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['challenges-big-o', 'challenges-hash-maps', 'challenges-two-pointers-sliding-window'],
    realWorld: [
      t('الـ prefix sums بتستخدم في الـ analytics عشان تجيب إجمالي أي فترة بسرعة (cumulative totals).', 'Prefix sums power analytics queries for totals over arbitrary periods (cumulative totals).'),
      t('التعامل الصح مع Unicode مهم جدًا للأسماء العربية والإيموجي في أي input validation.', 'Correct Unicode handling matters for Arabic names and emoji in input validation.'),
    ],
  },
];
export default lessons;
