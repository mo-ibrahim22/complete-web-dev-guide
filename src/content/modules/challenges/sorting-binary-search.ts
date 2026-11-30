import { t, p, code, table, tip, warn, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'challenges-sorting-binary-search',
    title: t('تحديات الـ Sorting والـ Binary Search', 'Sorting and Binary Search Challenges'),
    summary: t(
      'إزاي `Array.prototype.sort` شغال فعلًا وفخاخه، merge sort كمثال divide & conquer، والـ binary search template اللي مابيغلطش — بما فيه "binary search on the answer".',
      'How `Array.prototype.sort` really works and its traps, merge sort as divide & conquer, and a binary search template that does not break — including "binary search on the answer".',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['challenges-big-o', 'challenges-two-pointers-sliding-window'],
    objectives: [
      t('تستخدم `sort` بـ comparator صح وتعرف إنه stable', 'Use `sort` with a correct comparator and know it is stable'),
      t('تكتب merge sort وتشرح ليه O(n log n)', 'Write merge sort and explain why it is O(n log n)'),
      t('تكتب binary search بـ lower-bound template من غير off-by-one', 'Write binary search with a lower-bound template, free of off-by-one bugs'),
      t('تتعرف على مسائل "binary search on the answer"', 'Recognize "binary search on the answer" problems'),
    ],
    sections: [
      sec('js-sort', t('`sort` في JS: الفخاخ', '`sort` in JS: the traps'), [
        p(
          "أول فخ: `sort()` من غير comparator بيحوّل كل حاجة لـ **string** ويرتبها أبجديًا. فـ `[10, 9, 1].sort()` بتطلع `[1, 10, 9]`. تاني فخ: `sort` بيعدّل الـ array نفسه (in-place). من ES2019 الـ sort مضمون **stable** (العناصر المتساوية بتحافظ على ترتيبها)، وفي ES2023 جه `toSorted()` اللي بيرجع نسخة جديدة.",
          'Trap one: `sort()` without a comparator converts everything to **strings** and sorts lexicographically, so `[10, 9, 1].sort()` yields `[1, 10, 9]`. Trap two: `sort` mutates the array in place. Since ES2019 sort is guaranteed **stable** (equal elements keep their order), and ES2023 added `toSorted()` which returns a new array.',
        ),
        code('javascript', `
          console.log([10, 9, 1].sort());                 // string compare!
          console.log([10, 9, 1].sort((a, b) => a - b));  // numeric

          const users = [
            { name: 'Mona', age: 30 }, { name: 'Ali', age: 25 }, { name: 'Omar', age: 30 },
          ];
          // Multi-key: age asc, then name asc
          const sorted = users.toSorted((a, b) => a.age - b.age || a.name.localeCompare(b.name));
          console.log(sorted.map(u => u.name).join(','));
        `, {
          notes: [
            ['2', 'الـ comparator بيرجع رقم سالب لو `a` قبل `b`، موجب لو بعده، وصفر لو متساويين.', 'The comparator returns negative if `a` goes first, positive if after, zero if equal.'],
            ['9', '`||` بيروح للمفتاح التاني لما الأول يطلع 0.', '`||` falls through to the second key when the first returns 0.'],
          ],
          output: '[1, 10, 9]\n[1, 9, 10]\nAli,Mona,Omar',
        }),
        mistake(
          'comparator بيرجع boolean زي `(a, b) => a > b`. الـ `false` بيتحول لـ 0 (يعني "متساويين") والنتيجة بتبقى غلط بشكل عشوائي حسب الـ engine.',
          'A comparator returning a boolean like `(a, b) => a > b`. `false` becomes 0 ("equal") and the result is wrong in engine-dependent ways.',
        ),
      ]),
      sec('merge-sort', t('Merge sort: divide & conquer', 'Merge sort: divide & conquer'), [
        p(
          "الـ merge sort بيقسم الـ array نصين، يرتب كل نص recursively، ويدمجهم في O(n). عدد المستويات log n وكل مستوى شغله n ⇒ **O(n log n)** دايمًا (حتى أسوأ حالة)، و stable، بس محتاج O(n) memory إضافية. V8 بيستخدم **TimSort** (hybrid من merge sort و insertion sort) وبيطلع ممتاز على data متربة جزئيًا.",
          'Merge sort splits the array in half, sorts each half recursively, and merges them in O(n). There are log n levels with n work each => **O(n log n)** always (even worst case), and it is stable, but needs O(n) extra memory. V8 uses **TimSort** (a merge/insertion sort hybrid) which excels on partially sorted data.',
        ),
        code('javascript', `
          function mergeSort(a) {
            if (a.length <= 1) return a;
            const mid = a.length >> 1;
            const L = mergeSort(a.slice(0, mid)), R = mergeSort(a.slice(mid));
            const out = [];
            let i = 0, j = 0;
            while (i < L.length && j < R.length) out.push(L[i] <= R[j] ? L[i++] : R[j++]);
            return out.concat(L.slice(i), R.slice(j));
          }
          console.log(mergeSort([5, 2, 9, 1, 5, 6]));
        `, {
          notes: [['7', '`<=` (مش `<`) هو اللي بيخلي الـ sort stable.', '`<=` (not `<`) is what keeps the sort stable.']],
          output: '[1, 2, 5, 5, 6, 9]',
        }),
        table(
          [t('الخوارزمية', 'Algorithm'), t('المتوسط', 'Average'), t('الأسوأ', 'Worst'), 'Space', 'Stable'],
          ['Merge sort', 'O(n log n)', 'O(n log n)', 'O(n)', t('أيوه', 'Yes')],
          ['Quick sort', 'O(n log n)', 'O(n²)', 'O(log n)', t('لأ', 'No')],
          ['Heap sort', 'O(n log n)', 'O(n log n)', 'O(1)', t('لأ', 'No')],
          ['Counting sort', 'O(n + k)', 'O(n + k)', 'O(k)', t('أيوه', 'Yes')],
          ['TimSort (V8)', 'O(n log n)', 'O(n log n)', 'O(n)', t('أيوه', 'Yes')],
        ),
        tip(
          'لو القيم أرقام صحيحة في range صغير (أعمار، درجات 0–100)، الـ counting sort بيكسر حاجز الـ O(n log n).',
          'If values are integers in a small range (ages, scores 0–100), counting sort beats the O(n log n) barrier.',
        ),
      ]),
      sec('binary-search', t('Binary search template', 'The binary search template'), [
        p(
          "الـ binary search بيشتغل على أي حاجة **monotonic**: مش لازم array مترتب، يكفي إن فيه شرط بيبقى `false false false true true`. إحنا بندور على **أول `true`**. ده الـ lower-bound template، ولو حفظته مش هتقع في off-by-one تاني: `lo` و `hi` نص-مفتوح `[lo, hi)`، والـ loop لحد ما يتقابلوا.",
          'Binary search works on anything **monotonic**: not just sorted arrays, but any predicate shaped `false false false true true`. We look for the **first `true`**. This is the lower-bound template, and once memorized you stop making off-by-one errors: a half-open range `[lo, hi)`, looping until they meet.',
        ),
        code('javascript', `
          // First index i where pred(i) is true, or hi if none
          function lowerBound(lo, hi, pred) {
            while (lo < hi) {
              const mid = lo + ((hi - lo) >> 1);
              if (pred(mid)) hi = mid;     // mid might be the answer — keep it
              else lo = mid + 1;           // mid is definitely not
            }
            return lo;
          }
          const a = [1, 3, 3, 3, 7, 9];
          const first3 = lowerBound(0, a.length, i => a[i] >= 3);
          const after3 = lowerBound(0, a.length, i => a[i] > 3);
          console.log(first3, after3, 'count of 3 =', after3 - first3);
        `, {
          notes: [
            ['4', 'طريقة آمنة لحساب الـ mid؛ في لغات تانية `(lo+hi)/2` بيعمل overflow.', 'Overflow-safe midpoint; in other languages `(lo+hi)/2` can overflow.'],
            ['5-6', 'كل iteration بتصغّر الـ range أكيد، فمفيش infinite loop.', 'Every iteration strictly shrinks the range, so there is no infinite loop.'],
          ],
          output: '1 4 count of 3 = 3',
        }),
        p(
          "**Binary search on the answer**: لما السؤال \"أقل قيمة X بحيث الشرط يتحقق\" والشرط monotonic في X. مثال: \"أقل سرعة أكل للموز تخلّص في h ساعة\" (Koko). بدل ما ندور في array بندور في الـ range بتاع الإجابات الممكنة.",
          '**Binary search on the answer**: when the question is "the minimum X such that a condition holds" and the condition is monotonic in X. Example: "the minimum banana-eating speed to finish within h hours" (Koko). Instead of searching an array, we search the range of possible answers.',
        ),
        code('javascript', `
          function minEatingSpeed(piles, h) {
            const hoursAt = k => piles.reduce((s, p) => s + Math.ceil(p / k), 0);
            return lowerBound(1, Math.max(...piles) + 1, k => hoursAt(k) <= h);
          }
          console.log(minEatingSpeed([3, 6, 7, 11], 8));
        `, { output: '4' }),
        warn(
          'الـ binary search على array مش متربة بيرجع نتيجة غلط **من غير error**. لو الـ data جاية من API اتأكد من الترتيب أو رتبها.',
          'Binary search on an unsorted array returns a wrong answer **without any error**. If data comes from an API, verify or enforce the order.',
        ),
        best(
          'استخدم template واحد بس (lower bound) وحوّل أي سؤال ليه: "آخر عنصر <= x" = `lowerBound(a[i] > x) - 1`.',
          'Stick to one template (lower bound) and translate every question to it: "last element <= x" = `lowerBound(a[i] > x) - 1`.',
        ),
      ]),
      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          js: `function lowerBound(lo, hi, pred) {
  let steps = 0;
  while (lo < hi) {
    steps++;
    const mid = lo + ((hi - lo) >> 1);
    if (pred(mid)) hi = mid; else lo = mid + 1;
  }
  return [lo, steps];
}
const n = 1_000_000;
const arr = Array.from({ length: n }, (_, i) => i * 2);
const target = 777_778;
const [idx, steps] = lowerBound(0, n, i => arr[i] >= target);
console.log('index', idx, 'value', arr[idx], 'found in', steps, 'steps (log2 n ≈ 20)');
console.log('linear scan would take', idx + 1, 'steps');`,
        }),
      ]),
    ],
    quiz: [
      {
        q: t('`[10, 2, 33, 4].sort()` بيرجع إيه؟', 'What does `[10, 2, 33, 4].sort()` return?'),
        options: ['[2, 4, 10, 33]', '[33, 10, 4, 2]', '[10, 2, 33, 4]', '[2, 10, 33, 4]'],
        answer: 2,
        explanation: t('كـ strings: "10" < "2" < "33" < "4"، فالترتيب الناتج `[10, 2, 33, 4]`.', 'As strings: "10" < "2" < "33" < "4", so the result is `[10, 2, 33, 4]`.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه أسوأ حالة للـ quick sort ولما بتحصل إمتى؟', 'What is quick sort\'s worst case and when does it occur?'),
        options: [t('O(n log n) دايمًا', 'Always O(n log n)'), t('O(n²) لما الـ pivot يبقى أصغر/أكبر عنصر كل مرة', 'O(n²) when the pivot is always the min/max'), 'O(n)', 'O(log n)'],
        answer: 1,
        explanation: t('الـ partition بيبقى غير متوازن تمامًا، فعمق الـ recursion n. الـ random pivot بيحل ده عمليًا.', 'Partitions become fully unbalanced, so recursion depth is n. A random pivot fixes this in practice.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في `lowerBound`، ليه `hi = mid` مش `hi = mid - 1`؟', 'In `lowerBound`, why `hi = mid` instead of `hi = mid - 1`?'),
        options: [t('غلطة', 'It is a bug'), t('لأن `mid` نفسه ممكن يكون الإجابة', 'Because `mid` itself may be the answer'), t('عشان السرعة', 'For speed'), t('عشان الأرقام السالبة', 'For negative numbers')],
        answer: 1,
        explanation: t('الـ pred(mid) كان true، فـ mid مرشح؛ مانقدرش نستبعده.', 'pred(mid) was true, so mid is a candidate; we cannot discard it.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Search in Rotated Sorted Array', 'Search in Rotated Sorted Array'),
        difficulty: 'intermediate',
        requirements: [
          t('array مترتب واتلف عند نقطة مجهولة (`[4,5,6,7,0,1,2]`). رجّع index الـ target أو -1.', 'A sorted array rotated at an unknown pivot (`[4,5,6,7,0,1,2]`). Return the target\'s index or -1.'),
          t('O(log n).', 'O(log n).'),
        ],
        hints: [t('في كل خطوة، نص واحد على الأقل متربّ. اعرف أنهي نص وشوف الـ target جواه ولا لأ.', 'At each step at least one half is sorted. Identify which, and check whether the target lies in it.')],
        expected: t('`([4,5,6,7,0,1,2], 0)` ⇒ 4، `([4,5,6,7,0,1,2], 3)` ⇒ -1', '`([4,5,6,7,0,1,2], 0)` => 4, `([4,5,6,7,0,1,2], 3)` => -1'),
        solution: { lang: 'typescript', code: `function search(nums: number[], target: number): number {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] === target) return mid;
    if (nums[lo] <= nums[mid]) {                 // left half sorted
      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;
      else lo = mid + 1;
    } else {                                      // right half sorted
      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return -1;
}
// Time O(log n), Space O(1)` },
        explanation: t('النص المتربّ بيدينا range أكيد نقدر نقارن بيه. لو الـ target مش فيه، يبقى في النص التاني.', 'The sorted half gives a guaranteed range to compare against. If the target is not in it, it is in the other half.'),
      },
      {
        title: t('Merge Intervals', 'Merge Intervals'),
        difficulty: 'intermediate',
        requirements: [t('ادمج أي intervals متداخلة: `[[1,3],[2,6],[8,10]]` ⇒ `[[1,6],[8,10]]`.', 'Merge overlapping intervals: `[[1,3],[2,6],[8,10]]` => `[[1,6],[8,10]]`.')],
        hints: [t('رتّب بالـ start الأول، وبعدين قارن كل interval بآخر واحد في الناتج.', 'Sort by start first, then compare each interval with the last one in the output.')],
        expected: t('`[[1,4],[4,5]]` ⇒ `[[1,5]]`', '`[[1,4],[4,5]]` => `[[1,5]]`'),
        solution: { lang: 'javascript', code: `function merge(intervals) {
  const sorted = intervals.toSorted((a, b) => a[0] - b[0]);
  const out = [];
  for (const [s, e] of sorted) {
    const last = out.at(-1);
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else out.push([s, e]);
  }
  return out;
}
// Time O(n log n) for the sort, Space O(n)` },
        explanation: t('بعد الترتيب، التداخل ممكن يحصل بس مع آخر interval اتضاف. `Math.max` ضروري لـ `[[1,10],[2,3]]`.', 'After sorting, overlap can only happen with the last added interval. `Math.max` is needed for `[[1,10],[2,3]]`.'),
      },
    ],
    interview: [
      {
        q: t('إمتى تفضّل ترتب الـ data وتعمل binary search، وإمتى hash map؟', 'When would you sort + binary search versus use a hash map?'),
        a: t('الـ hash map O(1) للـ exact match. الـ sorted array بيكسب في الـ **range queries** ("كل الطلبات بين تاريخين")، "أقرب قيمة"، والـ memory الأقل، ولو الـ data بتتقري كتير ونادرًا بتتغير.', 'A hash map gives O(1) exact matches. A sorted array wins for **range queries** ("all orders between two dates"), "nearest value", lower memory, and read-heavy data that rarely changes.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('يعني إيه stable sort ومهم ليه في الـ UI؟', 'What is a stable sort and why does it matter in a UI?'),
        a: t('العناصر المتساوية بتفضل بنفس ترتيبها الأصلي. في جدول بتسورت بالاسم وبعدين بالقسم، الـ stability بتخلي الأسماء جوه كل قسم مترتبة. `Array.prototype.sort` stable من ES2019.', 'Equal elements keep their original order. In a table sorted by name and then by department, stability keeps names ordered within each department. `Array.prototype.sort` is stable since ES2019.'),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['challenges-big-o', 'challenges-two-pointers-sliding-window', 'challenges-recursion-backtracking', 'js-basics'],
    realWorld: [
      t('`git bisect` هو binary search على الـ commits عشان تلاقي أول commit دخّل bug.', '`git bisect` is binary search over commits to find the first one that introduced a bug.'),
      t('الـ database B-tree indexes بتعمل نفس فكرة الـ binary search على الـ disk.', 'Database B-tree indexes apply the same binary search idea on disk.'),
    ],
  },
];
export default lessons;
