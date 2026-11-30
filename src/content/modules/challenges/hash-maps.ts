import { t, p, code, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'challenges-hash-maps',
    title: t('تحديات الـ Hash Maps و Sets', 'Hash Map and Set Challenges'),
    summary: t(
      'إزاي الـ hash map بيحول O(n²) لـ O(n): Two Sum، الـ frequency counting، الـ grouping بـ key، والـ prefix sums مع map.',
      'How a hash map turns O(n²) into O(n): Two Sum, frequency counting, grouping by key, and prefix sums with a map.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    prerequisites: ['challenges-big-o', 'challenges-arrays-strings'],
    objectives: [
      t('تتعرف على المسائل اللي الـ hash map بيحلها ("شفت ده قبل كده؟"، "كام مرة؟")', 'Recognize problems a hash map solves ("have I seen this?", "how many times?")'),
      t('تستخدم `Map` و `Set` في JavaScript صح وتعرف الفرق عن الـ object', 'Use JavaScript `Map` and `Set` correctly and know how they differ from objects'),
      t('تحل مسائل الـ prefix sum + map زي subarray sum = k', 'Solve prefix sum + map problems such as subarray sum = k'),
    ],
    sections: [
      sec('idea', t('الفكرة: تبادل memory بالوقت', 'The idea: trading memory for time'), [
        p(
          "بص، أغلب الـ brute force solutions فيها loop جوه loop عشان تدور على حاجة. الـ hash map بيخلي الـ lookup **O(1) في المتوسط**، فبدل ما تدور تاني، **تفتكر** اللي شفته. التمن O(n) memory. زي الكاشير اللي بدل ما يدور في الدرج على كل منتج، عنده دفتر مكتوب فيه كل كود وسعره. راجع [[challenges-big-o]].",
          'Most brute-force solutions have a loop inside a loop to search for something. A hash map makes lookups **O(1) on average**, so instead of searching again, you **remember** what you saw. The cost is O(n) memory. Review [[challenges-big-o]].',
        ),
        table(
          [t('السؤال في المسألة', 'Question in the problem'), t('الأداة', 'Tool')],
          [t('شفت القيمة دي قبل كده؟', 'Have I seen this value before?'), '`Set`'],
          [t('كام مرة ظهرت؟', 'How many times did it appear?'), '`Map<value, count>`'],
          [t('فين ظهرت (index)؟', 'Where did it appear (index)?'), '`Map<value, index>`'],
          [t('جمّع العناصر اللي ليها نفس الصفة', 'Group items sharing a property'), '`Map<key, item[]>`'],
        ),
        mistake(
          'استخدام plain object كـ map مع keys من اليوزر: `obj["__proto__"]` و `obj["constructor"]` بيعملوا مشاكل، والـ keys بتتحول strings. `Map` بيحافظ على نوع الـ key وترتيب الإضافة.',
          'Using a plain object as a map with user-supplied keys: `obj["__proto__"]` and `obj["constructor"]` cause trouble, and keys are coerced to strings. `Map` preserves key types and insertion order.',
        ),
      ]),
      sec('two-sum', t('Two Sum: المثال الكلاسيكي', 'Two Sum: the classic example'), [
        p(
          "المطلوب: indices لعنصرين مجموعهم `target`. الـ brute force O(n²). الـ insight: لما أكون عند `x`، أنا محتاج `target - x` — **شفته قبل كده؟** ده سؤال map.",
          'Goal: indices of two elements summing to `target`. Brute force is O(n²). The insight: at `x`, I need `target - x` — **have I seen it?** That is a map question.',
        ),
        code('javascript', `
          function twoSum(nums, target) {
            const seen = new Map();             // value -> index
            for (let i = 0; i < nums.length; i++) {
              const need = target - nums[i];
              if (seen.has(need)) return [seen.get(need), i];
              seen.set(nums[i], i);
            }
            return [];
          }
          console.log(twoSum([2, 7, 11, 15], 9));
          console.log(twoSum([3, 3], 6));
        `, {
          notes: [
            ['5', 'بنشيك **قبل** ما نضيف العنصر الحالي، فمش هنستخدم نفس العنصر مرتين.', 'We check **before** inserting the current element, so the same element is never used twice.'],
          ],
          output: '[0, 1]\n[0, 1]',
        }),
        tip(
          'قول الـ complexity دايمًا: O(n) time و O(n) space. ولو الـ array مترتب، اذكر إن two pointers بيحلها في O(1) space — [[challenges-two-pointers-sliding-window]].',
          'Always state complexity: O(n) time and O(n) space. If the array is sorted, mention two pointers solves it in O(1) space — [[challenges-two-pointers-sliding-window]].',
        ),
      ]),
      sec('prefix', t('Prefix sum + map', 'Prefix sum + map'), [
        p(
          "مسألة: كام subarray مجموعها = k (والأرقام ممكن تبقى سالبة، فالـ sliding window مش هينفع). لو `prefix[j] - prefix[i] = k` يبقى الـ subarray من i+1 لـ j مجموعه k. يعني عند كل j بنسأل: **كام مرة شفت prefix قيمته `prefix[j] - k`؟**",
          'Problem: count subarrays summing to k (numbers can be negative, so a sliding window will not work). If `prefix[j] - prefix[i] = k`, the subarray from i+1 to j sums to k. So at each j we ask: **how many times have I seen a prefix equal to `prefix[j] - k`?**',
        ),
        code('javascript', `
          function subarraySum(nums, k) {
            const count = new Map([[0, 1]]);    // empty prefix
            let sum = 0, result = 0;
            for (const n of nums) {
              sum += n;
              result += count.get(sum - k) ?? 0;
              count.set(sum, (count.get(sum) ?? 0) + 1);
            }
            return result;
          }
          console.log(subarraySum([1, 1, 1], 2));
          console.log(subarraySum([3, 4, -7, 3, 1, 3, 1, -4], 7));
        `, {
          notes: [
            ['2', 'الـ `[0, 1]` بيمثل الـ prefix الفاضي عشان subarrays بتبدأ من index 0 تتحسب.', '`[0, 1]` represents the empty prefix so subarrays starting at index 0 are counted.'],
          ],
          output: '2\n4',
        }),
        best(
          'لما تشوف "subarray" + "sum/count" + أرقام سالبة ممكنة ⇒ فكّر في prefix sum + hash map فورًا.',
          'When you see "subarray" + "sum/count" + possible negatives => think prefix sum + hash map immediately.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الـ time complexity لـ Two Sum بالـ hash map؟', 'What is the time complexity of Two Sum with a hash map?'),
        options: ['O(n²)', 'O(n log n)', 'O(n)', 'O(1)'],
        answer: 2,
        explanation: t('loop واحد، وكل lookup/insert O(1) في المتوسط.', 'One loop, with O(1) average lookups/inserts.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `Map` أحسن من `{}` كـ hash map في JS؟', 'Why is `Map` better than `{}` as a hash map in JS?'),
        options: [
          t('أسرع دايمًا بـ 10 مرات', 'Always 10x faster'),
          t('بيحافظ على نوع الـ key ومفيش prototype keys ولا مشاكل `__proto__`', 'Preserves key types with no prototype keys or `__proto__` issues'),
          t('بيدعم JSON مباشرة', 'Supports JSON directly'),
          t('مفيش فرق', 'No difference'),
        ],
        answer: 1,
        explanation: t('في object، `1` و `"1"` نفس الـ key، والـ inherited properties ممكن تعمل bugs.', 'In an object, `1` and `"1"` are the same key, and inherited properties can cause bugs.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه بنحط `[0, 1]` في الـ map في subarraySum؟', 'Why seed the map with `[0, 1]` in subarraySum?'),
        options: [t('عشان نحسب الـ subarrays اللي بتبدأ من أول الـ array', 'To count subarrays starting at the beginning of the array'), t('optimization بس', 'Just an optimization'), t('عشان الأرقام السالبة', 'For negative numbers'), t('عشان نتجنب division by zero', 'To avoid division by zero')],
        answer: 0,
        explanation: t('لو `sum === k` عند j، محتاجين prefix = 0 قبل البداية.', 'If `sum === k` at j, we need a prefix of 0 before the start.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Group Anagrams', 'Group Anagrams'),
        difficulty: 'beginner',
        requirements: [t('جمّع الكلمات اللي هي anagrams لبعض في arrays.', 'Group words that are anagrams of each other into arrays.'), t('الترتيب مش مهم.', 'Order does not matter.')],
        hints: [t('إيه الـ key اللي بيبقى واحد لكل الـ anagrams؟ الكلمة مترتبة حروفها، أو عدد كل حرف.', 'What key is identical for all anagrams? The word with sorted letters, or a letter-count signature.')],
        expected: t("`['eat','tea','tan','ate','nat','bat']` ⇒ `[['eat','tea','ate'],['tan','nat'],['bat']]`", "`['eat','tea','tan','ate','nat','bat']` => `[['eat','tea','ate'],['tan','nat'],['bat']]`"),
        solution: { lang: 'javascript', code: `function groupAnagrams(words) {
  const groups = new Map();
  for (const w of words) {
    const key = [...w].sort().join('');   // O(m log m) per word
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  return [...groups.values()];
}
// Time: O(n * m log m), Space: O(n * m)  (n words, max length m)
// Faster key for lowercase a-z: 26 counts joined -> O(n * m)` },
        explanation: t('ده نمط "group by key": المهارة كلها في اختيار key بيمثل الـ equivalence class.', 'This is the "group by key" pattern: the skill is choosing a key that represents the equivalence class.'),
      },
      {
        title: t('أول حرف مش متكرر', 'First non-repeating character'),
        difficulty: 'beginner',
        requirements: [t('رجع index أول حرف ظهر مرة واحدة بس، أو -1.', 'Return the index of the first character appearing exactly once, or -1.')],
        hints: [t('pass أول للعد، pass تاني للبحث.', 'First pass counts, second pass searches.')],
        expected: t("`'leetcode'` ⇒ 0، `'loveleetcode'` ⇒ 2، `'aabb'` ⇒ -1", "`'leetcode'` => 0, `'loveleetcode'` => 2, `'aabb'` => -1"),
        solution: { lang: 'javascript', code: `function firstUniqChar(s) {
  const freq = new Map();
  for (const ch of s) freq.set(ch, (freq.get(ch) ?? 0) + 1);
  for (let i = 0; i < s.length; i++) if (freq.get(s[i]) === 1) return i;
  return -1;
}
// Time: O(n), Space: O(k) where k = alphabet size` },
        explanation: t('Two passes لسه O(n). الـ space محدود بحجم الـ alphabet فممكن يتقال O(1) لـ a-z.', 'Two passes are still O(n). Space is bounded by the alphabet size, so O(1) for a-z.'),
      },
      {
        title: t('Longest Consecutive Sequence في O(n)', 'Longest Consecutive Sequence in O(n)'),
        difficulty: 'intermediate',
        requirements: [t('أطول سلسلة أرقام متتالية (مش لازم متجاورة في الـ array).', 'Longest run of consecutive integers (not necessarily adjacent in the array).'), t('ممنوع الـ sort (O(n log n)).', 'No sorting (O(n log n)).')],
        hints: [t('حط كل حاجة في Set. ابدأ العد بس من الأرقام اللي `n - 1` مش موجود قبلها.', 'Put everything in a Set. Only start counting from numbers whose `n - 1` is absent.')],
        expected: t('`[100, 4, 200, 1, 3, 2]` ⇒ 4 (1,2,3,4)', '`[100, 4, 200, 1, 3, 2]` => 4 (1,2,3,4)'),
        solution: { lang: 'javascript', code: `function longestConsecutive(nums) {
  const set = new Set(nums);
  let best = 0;
  for (const n of set) {
    if (set.has(n - 1)) continue;        // not a sequence start
    let len = 1;
    while (set.has(n + len)) len++;
    best = Math.max(best, len);
  }
  return best;
}
// Time: O(n) - each number is visited by the inner while at most once overall` },
        explanation: t('الشرط `!set.has(n - 1)` هو اللي بيخلي الإجمالي O(n): كل سلسلة بتتعد مرة واحدة من بدايتها.', 'The `!set.has(n - 1)` check makes the total O(n): each sequence is counted once, from its start.'),
      },
    ],
    interview: [
      {
        q: t('الـ hash map lookup دايمًا O(1)؟', 'Is a hash map lookup always O(1)?'),
        a: t('في **المتوسط** أيوه. في أسوأ حالة (collisions كتير) ممكن O(n) لو الـ buckets linked lists، أو O(log n) زي Java 8+ اللي بتحول الـ bucket لـ tree. وفيه تكلفة الـ resize (amortized O(1)) وتكلفة hashing الـ key نفسه (string طويل = O(length)).', 'On **average**, yes. In the worst case (many collisions) it can be O(n) with linked-list buckets, or O(log n) as in Java 8+, which treeifies buckets. There is also resize cost (amortized O(1)) and the cost of hashing the key itself (a long string = O(length)).'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('محتاج تعمل dedupe لـ array of objects بالـ id مع الحفاظ على الترتيب.', 'Dedupe an array of objects by id while preserving order.'),
        a: t('`Set` للـ ids اللي اتشافت + filter: `const seen = new Set(); arr.filter(o => !seen.has(o.id) && seen.add(o.id))`. O(n). أو `[...new Map(arr.map(o => [o.id, o])).values()]` بس دي بتحتفظ بـ **آخر** نسخة في مكان أول ظهور.', 'A `Set` of seen ids + filter: `const seen = new Set(); arr.filter(o => !seen.has(o.id) && seen.add(o.id))`. O(n). Or `[...new Map(arr.map(o => [o.id, o])).values()]`, which keeps the **last** copy at the first occurrence\'s position.'),
        level: 'junior',
        kind: 'coding',
      },
    ],
    related: ['challenges-big-o', 'challenges-arrays-strings', 'challenges-two-pointers-sliding-window', 'js-basics'],
    realWorld: [
      t('الـ caching، الـ dedup للـ events، والـ indexing في الذاكرة كلها hash maps.', 'Caching, event dedup and in-memory indexing are all hash maps.'),
      t('الـ grouping بـ key هو نفس اللي بيعمله `GROUP BY` في SQL و `Object.groupBy` في JS الحديثة.', 'Grouping by key is what SQL `GROUP BY` and modern JS `Object.groupBy` do.'),
    ],
  },
];
export default lessons;
