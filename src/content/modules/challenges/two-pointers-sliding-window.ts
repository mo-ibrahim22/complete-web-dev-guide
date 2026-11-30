import { t, p, code, table, tip, mistake, best, diagram, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'challenges-two-pointers-sliding-window',
    title: t('تحديات Two Pointers و Sliding Window', 'Two Pointers and Sliding Window Challenges'),
    summary: t(
      'نمطين بيحولوا nested loops لـ loop واحد: pointers من الطرفين على data مترتبة، وwindow بيكبر ويصغر على subarrays و substrings.',
      'Two patterns that turn nested loops into a single pass: pointers from both ends on sorted data, and a window that grows and shrinks over subarrays and substrings.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['challenges-arrays-strings', 'challenges-hash-maps'],
    objectives: [
      t('تتعرف على المسائل اللي بتتحل بـ two pointers (sorted، palindrome، in-place)', 'Recognize two-pointer problems (sorted, palindrome, in-place)'),
      t('تكتب sliding window بحجم ثابت ومتغير بـ template واحد', 'Write fixed and variable sliding windows from one template'),
      t('تعرف إمتى الـ window مش هينفع (أرقام سالبة) وتروح لـ prefix sums', 'Know when a window fails (negative numbers) and switch to prefix sums'),
    ],
    sections: [
      sec('two-pointers', t('Two pointers من الطرفين', 'Two pointers from both ends'), [
        p(
          "لما الـ array **مترتب**، pointer في الأول وواحد في الآخر. لو المجموع صغير، حرك الشمال يمين (عايز أكبر)؛ لو كبير، حرك اليمين شمال. كل خطوة بتستبعد عنصر بشكل نهائي، فالإجمالي O(n) و O(1) memory — أحسن من الـ hash map في [[challenges-hash-maps]] من ناحية الـ space.",
          'When the array is **sorted**, place one pointer at the start and one at the end. If the sum is too small, move left rightwards (you need bigger); if too big, move right leftwards. Each step permanently eliminates one element, so the total is O(n) with O(1) memory — better than the hash map approach in [[challenges-hash-maps]] on space.',
        ),
        code('javascript', `
          function twoSumSorted(nums, target) {
            let l = 0, r = nums.length - 1;
            while (l < r) {
              const s = nums[l] + nums[r];
              if (s === target) return [l, r];
              if (s < target) l++; else r--;
            }
            return [-1, -1];
          }
          console.log(twoSumSorted([1, 3, 4, 6, 8, 11], 10));
        `, { output: '[2, 3]' }),
        code('javascript', `
          // Valid palindrome ignoring non-alphanumerics and case
          function isPalindrome(s) {
            const ok = c => /[a-z0-9]/i.test(c);
            let l = 0, r = s.length - 1;
            while (l < r) {
              if (!ok(s[l])) { l++; continue; }
              if (!ok(s[r])) { r--; continue; }
              if (s[l].toLowerCase() !== s[r].toLowerCase()) return false;
              l++; r--;
            }
            return true;
          }
          console.log(isPalindrome('A man, a plan, a canal: Panama'));
        `, { output: 'true' }),
        p(
          "نوع تاني: **fast/slow pointers** في نفس الاتجاه — للـ in-place (شيل الـ duplicates من array مترتب) أو لاكتشاف cycle في linked list (Floyd).",
          'Another variant: **fast/slow pointers** in the same direction — for in-place work (removing duplicates from a sorted array) or cycle detection in a linked list (Floyd).',
        ),
      ]),
      sec('window', t('الـ Sliding window', 'The sliding window'), [
        p(
          "الـ window هو subarray متصل `[l, r]`. الـ `r` بيتحرك دايمًا لقدام ويضيف عنصر؛ ولما الـ window يبقى **invalid**، الـ `l` يتحرك لقدام ويشيل عناصر لحد ما يرجع valid. كل عنصر بيدخل مرة ويخرج مرة ⇒ O(n) رغم الـ while جوه الـ for.",
          'The window is a contiguous subarray `[l, r]`. `r` always advances and adds an element; when the window becomes **invalid**, `l` advances, removing elements until it is valid again. Each element enters once and leaves once => O(n) despite the while inside the for.',
        ),
        diagram(`
          flowchart LR
            A["r++ : add nums[r]"] --> B{"window valid?"}
            B -- no --> C["remove nums[l], l++"] --> B
            B -- yes --> D["update best answer"] --> A
        `),
        code('javascript', `
          // Longest substring without repeating characters
          function lengthOfLongestSubstring(s) {
            const lastSeen = new Map();     // char -> last index
            let l = 0, best = 0;
            for (let r = 0; r < s.length; r++) {
              const c = s[r];
              if (lastSeen.has(c) && lastSeen.get(c) >= l) {
                l = lastSeen.get(c) + 1;    // jump past the duplicate
              }
              lastSeen.set(c, r);
              best = Math.max(best, r - l + 1);
            }
            return best;
          }
          console.log(lengthOfLongestSubstring('abcabcbb'));
          console.log(lengthOfLongestSubstring('pwwkew'));
        `, {
          notes: [
            ['7', 'الشرط `>= l` مهم: الحرف ممكن يكون اتشاف قبل كده بس برا الـ window الحالي.', 'The `>= l` check matters: the char may have been seen before but outside the current window.'],
          ],
          output: '3\n3',
        }),
        table(
          [t('النوع', 'Type'), t('مثال', 'Example'), t('شرط الـ shrink', 'Shrink condition')],
          [t('حجم ثابت k', 'Fixed size k'), t('أكبر مجموع لـ k عناصر', 'Max sum of k elements'), '`r - l + 1 > k`'],
          [t('متغير: أطول valid', 'Variable: longest valid'), t('أطول substring من غير تكرار', 'Longest substring without repeats'), t('لما يبقى فيه تكرار', 'When a repeat appears')],
          [t('متغير: أقصر valid', 'Variable: shortest valid'), t('أقصر subarray مجموعه ≥ target', 'Shortest subarray with sum ≥ target'), t('طول ما هو valid، صغّر وسجل', 'While valid, shrink and record')],
        ),
        mistake(
          'Sliding window على مجموع مع أرقام **سالبة**: لما تضيف عنصر المجموع ممكن يقل، فقرار الـ shrink مابقاش صح. استخدم prefix sum + hash map بدلها.',
          'A sliding window on sums with **negative** numbers: adding an element can decrease the sum, so the shrink decision breaks. Use prefix sum + hash map instead.',
        ),
        best(
          'قبل ما تكتب، قول بصوت عالي: "إيه اللي بيخلي الـ window invalid؟" و "إمتى بسجل الإجابة؟". الإجابتين دول هما الـ template كله.',
          'Before coding, say aloud: "What makes the window invalid?" and "When do I record the answer?". Those two answers are the whole template.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه sliding window على substring بيبقى O(n) مع إن فيه while جوه for؟', 'Why is a substring sliding window O(n) despite a while inside a for?'),
        options: [t('كل عنصر بيدخل ويخرج من الـ window مرة واحدة بس', 'Each element enters and leaves the window once'), t('الـ while مش بتشتغل غالبًا', 'The while rarely runs'), t('الـ Map بيخليه أسرع', 'The Map makes it faster'), t('هو فعلا O(n²)', 'It is actually O(n²)')],
        answer: 0,
        explanation: t('الـ l و r الاتنين بيتحركوا لقدام بس، كل واحد n خطوة بالكتير ⇒ 2n.', 'Both l and r only move forward, at most n steps each => 2n.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إمتى two pointers من الطرفين بيشتغل لـ Two Sum؟', 'When do two pointers from both ends work for Two Sum?'),
        options: [t('دايمًا', 'Always'), t('لما الـ array مترتب', 'When the array is sorted'), t('لما مفيش duplicates', 'When there are no duplicates'), t('لما الأرقام موجبة', 'When numbers are positive')],
        answer: 1,
        explanation: t('الترتيب هو اللي بيضمن إن تحريك pointer بيزود أو يقلل المجموع بشكل متوقع.', 'Sorting guarantees that moving a pointer predictably increases or decreases the sum.'),
        difficulty: 'beginner',
      },
      {
        q: t('أقصر subarray مجموعه ≥ 7 في [2,3,1,2,4,3]؟', 'Shortest subarray with sum ≥ 7 in [2,3,1,2,4,3]?'),
        options: ['1', '2', '3', '4'],
        answer: 1,
        explanation: t('[4,3] مجموعه 7 وطوله 2.', '[4,3] sums to 7 with length 2.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Minimum Size Subarray Sum', 'Minimum Size Subarray Sum'),
        difficulty: 'intermediate',
        requirements: [t('أرقام موجبة و target. رجع أقل طول subarray مجموعه ≥ target، أو 0.', 'Positive numbers and a target. Return the minimal length of a subarray with sum ≥ target, or 0.')],
        hints: [t('Variable window: كبّر بـ r، وطول ما المجموع ≥ target سجل وصغّر بـ l.', 'Variable window: grow with r; while sum ≥ target, record and shrink with l.')],
        expected: t('`(7, [2,3,1,2,4,3])` ⇒ 2', '`(7, [2,3,1,2,4,3])` => 2'),
        solution: { lang: 'javascript', code: `function minSubArrayLen(target, nums) {
  let l = 0, sum = 0, best = Infinity;
  for (let r = 0; r < nums.length; r++) {
    sum += nums[r];
    while (sum >= target) {
      best = Math.min(best, r - l + 1);
      sum -= nums[l++];
    }
  }
  return best === Infinity ? 0 : best;
}
// Time O(n), Space O(1)` },
        explanation: t('ده نمط "أقصر valid": بنسجل الإجابة **جوه** الـ while قبل ما نصغّر.', 'This is the "shortest valid" pattern: record the answer **inside** the while before shrinking.'),
      },
      {
        title: t('Container With Most Water', 'Container With Most Water'),
        difficulty: 'intermediate',
        requirements: [t('`height[i]` ارتفاع خط عند i. لاقي خطين مع محور x يشيلوا أكبر كمية مية.', '`height[i]` is a line height at i. Find two lines that, with the x-axis, hold the most water.')],
        hints: [t('ابدأ بالطرفين. حرك دايمًا الأقصر — ليه؟', 'Start at both ends. Always move the shorter one — why?')],
        expected: t('`[1,8,6,2,5,4,8,3,7]` ⇒ 49', '`[1,8,6,2,5,4,8,3,7]` => 49'),
        solution: { lang: 'javascript', code: `function maxArea(h) {
  let l = 0, r = h.length - 1, best = 0;
  while (l < r) {
    best = Math.max(best, Math.min(h[l], h[r]) * (r - l));
    if (h[l] < h[r]) l++; else r--;
  }
  return best;
}
// Time O(n), Space O(1)` },
        explanation: t('المساحة محكومة بالأقصر. لو حركت الأطول، العرض يقل والارتفاع مش هيزيد عن الأقصر ⇒ مستحيل تتحسن؛ فتحريك الأقصر هو الأمل الوحيد.', 'Area is bounded by the shorter line. Moving the taller one shrinks width while height cannot exceed the shorter => it can never improve, so moving the shorter is the only hope.'),
      },
      {
        title: t('Longest Repeating Character Replacement', 'Longest Repeating Character Replacement'),
        difficulty: 'advanced',
        requirements: [t('تقدر تغير k حروف بالكتير. رجع أطول substring كل حروفه متشابهة بعد التغيير.', 'You may change at most k characters. Return the longest substring of identical letters after changes.')],
        hints: [t('الـ window valid لو `windowLen - maxFreq <= k`.', 'The window is valid if `windowLen - maxFreq <= k`.')],
        expected: t("`('AABABBA', 1)` ⇒ 4", "`('AABABBA', 1)` => 4"),
        solution: { lang: 'javascript', code: `function characterReplacement(s, k) {
  const freq = new Map();
  let l = 0, maxFreq = 0, best = 0;
  for (let r = 0; r < s.length; r++) {
    freq.set(s[r], (freq.get(s[r]) ?? 0) + 1);
    maxFreq = Math.max(maxFreq, freq.get(s[r]));
    while (r - l + 1 - maxFreq > k) {
      freq.set(s[l], freq.get(s[l]) - 1);
      l++;
    }
    best = Math.max(best, r - l + 1);
  }
  return best;
}
// Time O(n), Space O(26)` },
        explanation: t('ملاحظة ذكية: مش محتاجين نقلل `maxFreq` لما نشيل؛ القيمة القديمة بتخلي الـ window مايصغرش غلط، والإجابة بتتحسن بس لما maxFreq يزيد فعلا.', 'A subtle point: we never need to decrease `maxFreq` when shrinking; the stale value only prevents wrongful shrinking, and the answer improves only when maxFreq genuinely grows.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تعرف إن المسألة sliding window؟', 'How do you recognize a sliding window problem?'),
        a: t('كلمات زي "contiguous subarray/substring" مع "longest/shortest/max/count" وشرط ممكن تحدثه incrementally لما تضيف أو تشيل عنصر. لو الشرط مش monotonic (أرقام سالبة في مجموع)، الـ window مش هينفع.', 'Words like "contiguous subarray/substring" with "longest/shortest/max/count", and a condition you can update incrementally when adding or removing an element. If the condition is not monotonic (negative numbers in a sum), a window will not work.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('3Sum: لاقي كل الـ triplets مجموعها صفر من غير تكرار.', '3Sum: find all unique triplets summing to zero.'),
        a: t('Sort (O(n log n))، وبعدين لكل i اعمل two pointers على الباقي (O(n)) ⇒ O(n²). تجاهل التكرار: skip لو `nums[i] === nums[i-1]`، وبعد ما تلاقي triplet حرك l و r فوق القيم المتكررة.', 'Sort (O(n log n)), then for each i run two pointers on the rest (O(n)) => O(n²). Skip duplicates: continue if `nums[i] === nums[i-1]`, and after a match advance l and r past repeated values.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'javascript', code: `function threeSum(nums) {
  nums.sort((a, b) => a - b);
  const res = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) continue;
    let l = i + 1, r = nums.length - 1;
    while (l < r) {
      const s = nums[i] + nums[l] + nums[r];
      if (s < 0) l++;
      else if (s > 0) r--;
      else {
        res.push([nums[i], nums[l], nums[r]]);
        while (l < r && nums[l] === nums[l + 1]) l++;
        while (l < r && nums[r] === nums[r - 1]) r--;
        l++; r--;
      }
    }
  }
  return res;
}` },
      },
    ],
    related: ['challenges-arrays-strings', 'challenges-hash-maps', 'challenges-sorting-binary-search'],
    realWorld: [
      t('الـ rate limiters بالـ sliding window log/counter بتستخدم نفس الفكرة على timestamps.', 'Sliding-window rate limiters apply the same idea to timestamps.'),
      t('الـ moving averages في الـ monitoring dashboards هي fixed-size window.', 'Moving averages on monitoring dashboards are fixed-size windows.'),
    ],
  },
];
export default lessons;
