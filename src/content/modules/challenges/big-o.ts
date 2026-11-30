import { t, p, h, ul, code, diagram, table, tip, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'challenges-big-o',
    title: t('الـ Big-O وتحليل التعقيد', 'Big-O and Complexity Analysis'),
    summary: t(
      'إزاي تقيس سرعة الـ algorithm واستهلاكه للذاكرة من غير ما تشغله، وإزاي تشرح ده في الـ interview.',
      'How to reason about an algorithm\'s time and memory without running it, and how to explain it in an interview.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    group: t('الأساسيات', 'Foundations'),
    prerequisites: ['js-basics'],
    objectives: [
      t('تحسب الـ time والـ space complexity لأي function', 'Compute the time and space complexity of any function'),
      t('تعرف ترتيب الـ complexities الشائعة وأمثلة لكل واحدة', 'Know the common complexity classes and an example of each'),
      t('تفهم الـ amortized complexity وتكلفة الـ built-in methods في JS', 'Understand amortized complexity and the cost of built-in JS methods'),
      t('تستخدم الـ constraints عشان تستنتج الـ complexity المطلوبة', 'Use input constraints to infer the required complexity'),
    ],
    sections: [
      sec('what', t('يعني إيه Big-O؟', 'What is Big-O?'), [
        p(
          'بص، الـ Big-O مش بيقيس الوقت بالثواني. هو بيوصف **إزاي الوقت أو الذاكرة بيكبروا لما الـ input يكبر**. لو عندك طابور في البنك والموظف بيخدم كل واحد في دقيقة، الوقت بيزيد خطيًا مع عدد الناس: O(n). لو كل واحد لازم يسلم على كل اللي في الطابور، ده O(n²).',
          'Big-O does not measure seconds. It describes **how time or memory grows as the input grows**. If a bank teller serves each person in one minute, total time grows linearly with the queue: O(n). If every person must greet everyone else in the queue, that is O(n²).',
        ),
        ul(
          ['بنشيل الثوابت: O(2n) = O(n)', 'Drop constants: O(2n) = O(n)'],
          ['بنشيل الحدود الأصغر: O(n² + n) = O(n²)', 'Drop lower-order terms: O(n² + n) = O(n²)'],
          ['مدخلات مختلفة = متغيرات مختلفة: loop على a جوه loop على b = O(a·b) مش O(n²)', 'Different inputs get different variables: a loop over a inside a loop over b is O(a·b), not O(n²)'],
          ['عادةً بنتكلم عن الـ worst case، وأحيانًا الـ average (زي hash map)', 'We usually discuss the worst case, sometimes the average (e.g. hash maps)'],
        ),
        table(
          [t('الـ Complexity', 'Complexity'), t('الاسم', 'Name'), t('مثال', 'Example'), 'n = 10⁶'],
          ['O(1)', t('ثابت', 'Constant'), t('الوصول لعنصر في array بالـ index', 'Array access by index'), t('فوري', 'Instant')],
          ['O(log n)', t('لوغاريتمي', 'Logarithmic'), 'Binary search', t('~20 خطوة', '~20 steps')],
          ['O(n)', t('خطي', 'Linear'), t('loop واحدة', 'One loop'), t('~10⁶', '~10⁶')],
          ['O(n log n)', t('خطي لوغاريتمي', 'Linearithmic'), 'Merge sort, `Array.prototype.sort`', '~2·10⁷'],
          ['O(n²)', t('تربيعي', 'Quadratic'), t('loopين متداخلين', 'Two nested loops'), t('10¹² — بطيء جدًا', '10¹² — far too slow')],
          ['O(2ⁿ)', t('أُسّي', 'Exponential'), t('كل الـ subsets', 'All subsets'), t('مستحيل', 'Impossible')],
        ),
      ]),
      sec('analyze', t('إزاي تحلل كود', 'How to analyze code'), [
        code('javascript', `
          function hasDuplicate(arr) {            // n = arr.length
            const seen = new Set();               // space O(n) worst case
            for (const x of arr) {                // n iterations
              if (seen.has(x)) return true;       // O(1) average
              seen.add(x);                        // O(1) average
            }
            return false;
          }
          // Time O(n), Space O(n)

          function hasDuplicateNaive(arr) {
            for (let i = 0; i < arr.length; i++)
              for (let j = i + 1; j < arr.length; j++)   // n-1 + n-2 + ... + 1 = n(n-1)/2
                if (arr[i] === arr[j]) return true;
            return false;
          }
          // Time O(n²), Space O(1)
        `, {
          notes: [
            [2, 'الـ Set بيدفع memory عشان يكسب وقت: trade-off كلاسيكي.', 'The Set spends memory to save time: a classic trade-off.'],
            [13, 'مجموع 1+2+...+(n-1) = n(n-1)/2 وده O(n²).', 'The sum 1+2+...+(n-1) = n(n-1)/2, which is O(n²).'],
          ],
        }),
        h('التكلفة المخفية في JavaScript', 'Hidden costs in JavaScript'),
        table(
          [t('العملية', 'Operation'), t('التكلفة', 'Cost'), t('ملاحظة', 'Note')],
          ['arr.push / arr.pop', 'O(1) amortized', ''],
          ['arr.shift / arr.unshift', 'O(n)', t('بيحرك كل العناصر', 'Shifts every element')],
          ['arr.includes / indexOf', 'O(n)', t('جوه loop = O(n²)', 'Inside a loop = O(n²)')],
          ['arr.slice / [...arr]', 'O(k)', t('نسخة جديدة', 'Creates a copy')],
          ['str + str in a loop', t('ممكن O(n²)', 'Can be O(n²)'), t('استخدم array و join', 'Use an array and join')],
          ['Set/Map has/get/set', t('O(1) في المتوسط', 'O(1) average'), ''],
          ['arr.sort()', 'O(n log n)', t('TimSort في V8', 'TimSort in V8')],
        ),
        mistake(
          'أشهر فخ: `arr.includes()` أو `arr.indexOf()` جوه `for`. شكله loop واحدة بس هو O(n²). نفس الحكاية مع `shift()` في BFS.',
          'The most common trap: `arr.includes()` or `arr.indexOf()` inside a `for`. It looks like one loop but it is O(n²). Same story with `shift()` in BFS.',
        ),
      ]),
      sec('recursion-amortized', t('الـ Recursion والـ Amortized', 'Recursion and amortized cost'), [
        p(
          'في الـ recursion، الـ time = عدد الـ calls × الشغل في كل call، والـ space = أقصى عمق للـ call stack. الـ Fibonacci الساذج بيعمل شجرة calls فيها تقريبًا 2ⁿ node.',
          'For recursion, time = number of calls × work per call, and space = the maximum call-stack depth. Naive Fibonacci produces a call tree with roughly 2ⁿ nodes.',
        ),
        diagram(`
          flowchart TB
            F5["fib 5"] --> F4["fib 4"]
            F5 --> F3a["fib 3"]
            F4 --> F3b["fib 3"]
            F4 --> F2a["fib 2"]
            F3a --> F2b["fib 2"]
            F3a --> F1a["fib 1"]
            F3b --> F2c["fib 2"]
            F3b --> F1b["fib 1"]
        `, t('نفس الـ subproblems بتتحسب كذا مرة، وده اللي الـ memoization بيحله.', 'The same subproblems are recomputed repeatedly; memoization fixes this.')),
        p(
          'الـ **amortized** معناها متوسط التكلفة على سلسلة عمليات. الـ `push` أحيانًا بيعمل resize ونسخ O(n)، بس لأن السعة بتتضاعف، متوسط كل push على المدى الطويل O(1).',
          '**Amortized** means average cost over a sequence of operations. `push` occasionally resizes and copies in O(n), but because capacity doubles, the long-run average per push is O(1).',
        ),
        tip(
          'استنتج المطلوب من الـ constraints: n ≤ 20 → ممكن O(2ⁿ). n ≤ 10³ → O(n²) مقبول. n ≤ 10⁵ أو 10⁶ → لازم O(n log n) أو O(n). تقريبًا الـ judge بيعمل ~10⁸ عملية بسيطة في الثانية.',
          'Infer the target from constraints: n ≤ 20 → O(2ⁿ) is fine. n ≤ 10³ → O(n²) is acceptable. n ≤ 10⁵ or 10⁶ → you need O(n log n) or O(n). A judge does roughly 10⁸ simple operations per second.',
        ),
      ]),
      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          title: t('قارن O(n) و O(n²)', 'Compare O(n) and O(n²)'),
          js: `
            const arr = Array.from({ length: 20000 }, (_, i) => i); // no duplicates = worst case
            function naive(a) { for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] === a[j]) return true; return false; }
            function withSet(a) { const s = new Set(); for (const x of a) { if (s.has(x)) return true; s.add(x); } return false; }
            for (const [name, fn] of [['naive O(n^2)', naive], ['Set O(n)', withSet]]) {
              const t0 = performance.now();
              fn(arr);
              console.log(name, (performance.now() - t0).toFixed(1) + ' ms');
            }
          `,
        }),
        best(
          'في الـ interview قول الـ complexity بصوت عالي قبل ما تكتب: "الحل ده O(n²)، أقدر أحسنه لـ O(n) بـ hash set على حساب O(n) memory". ده بيبين إنك بتفكر في الـ trade-offs.',
          'In interviews, state complexity out loud before coding: "This is O(n²); I can get O(n) with a hash set at the cost of O(n) memory." It shows you think in trade-offs.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الـ complexity لـ loop على n جواها `arr.includes(x)` على array طولها n؟', 'What is the complexity of a loop over n that calls `arr.includes(x)` on an n-length array?'),
        options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(1)'],
        answer: 2,
        explanation: t('`includes` نفسها O(n)، وجوه loop بتبقى O(n²).', '`includes` is O(n) by itself; inside a loop it becomes O(n²).'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ space complexity لـ recursion عمقها n من غير data structures إضافية؟', 'Space complexity of a recursion of depth n with no extra structures?'),
        options: ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'],
        answer: 1,
        explanation: t('كل call بياخد stack frame، والعمق n.', 'Each call takes a stack frame and depth is n.'),
        difficulty: 'intermediate',
      },
      {
        q: t('n ≤ 10⁵. أنهي حل غالبًا هيعدي؟', 'n ≤ 10⁵. Which solution likely passes?'),
        options: ['O(2ⁿ)', 'O(n²)', 'O(n log n)', 'O(n³)'],
        answer: 2,
        explanation: t('10⁵ × 17 ≈ 1.7·10⁶ عملية، بينما O(n²) = 10¹⁰.', '10⁵ × 17 ≈ 1.7·10⁶ operations, while O(n²) = 10¹⁰.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('حلّل الـ complexity', 'Analyze the complexity'),
        difficulty: 'beginner',
        requirements: [
          t('احسب الـ time والـ space للـ function `pairsWithSum` تحت', 'Compute the time and space of `pairsWithSum` below'),
          t('اكتب نسخة O(n)', 'Write an O(n) version'),
        ],
        hints: [t('لكل عنصر x، إنت بتدور على target - x', 'For each x you are looking for target - x')],
        expected: t('countPairs([1,5,7,-1,5], 6) → 3', 'countPairs([1,5,7,-1,5], 6) → 3'),
        solution: {
          lang: 'typescript',
          code: `// Original: O(n²) time, O(1) space
function pairsWithSumNaive(a: number[], target: number): number {
  let count = 0;
  for (let i = 0; i < a.length; i++)
    for (let j = i + 1; j < a.length; j++) if (a[i] + a[j] === target) count++;
  return count;
}

// Improved: O(n) time, O(n) space
function countPairs(a: number[], target: number): number {
  const freq = new Map<number, number>();
  let count = 0;
  for (const x of a) {
    count += freq.get(target - x) ?? 0; // pairs with earlier elements
    freq.set(x, (freq.get(x) ?? 0) + 1);
  }
  return count;
}`,
        },
        explanation: t('الـ Map بيحفظ عدد مرات ظهور كل رقم قبل كده، فكل عنصر بيتعالج في O(1). Time O(n)، Space O(n).', 'The Map stores how often each earlier number appeared, so each element is handled in O(1). Time O(n), Space O(n).'),
      },
      {
        title: t('نص بيتبني في loop', 'String built in a loop'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب `repeatJoin(words, n)` اللي ترجع الكلمات مكررة n مرة مفصولة بـ comma', 'Write `repeatJoin(words, n)` returning the words repeated n times, comma-separated'),
          t('تجنب بناء نص بـ `+=` في الـ loop', 'Avoid building the string with `+=` in a loop'),
        ],
        solution: {
          lang: 'javascript',
          code: `function repeatJoin(words, n) {
  const parts = [];
  for (let i = 0; i < n; i++) for (const w of words) parts.push(w);
  return parts.join(',');
}`,
        },
        explanation: t('الـ strings في JS immutable، و`+=` المتكرر ممكن يعمل نسخ متكرر (المحركات الحديثة بتحسن ده بـ ropes بس مش مضمون). الـ `join` مرة واحدة O(total length). Time O(n·k)، Space O(n·k).', 'Strings are immutable; repeated `+=` may copy repeatedly (modern engines optimize with ropes, but it is not guaranteed). A single `join` is O(total length). Time O(n·k), Space O(n·k).'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين Big-O و Big-Θ و Big-Ω؟', 'What is the difference between Big-O, Big-Θ and Big-Ω?'),
        a: t('الـ O حد أعلى، الـ Ω حد أدنى، والـ Θ حد محكم (الاتنين). في الصناعة لما حد يقول O(n) غالبًا يقصد الحد المحكم للـ worst case.', 'O is an upper bound, Ω a lower bound, and Θ a tight bound (both). In industry "O(n)" usually means the tight bound of the worst case.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('ليه الـ hash map O(1) "في المتوسط" مش دايمًا؟', 'Why is a hash map O(1) "on average" and not always?'),
        a: t('لو مفاتيح كتير وقعت في نفس الـ bucket (collisions) الـ lookup بيبقى O(n) في أسوأ حالة. الـ hash function الكويسة والـ resizing بيخلوا المتوسط O(1).', 'If many keys collide into the same bucket, lookup degrades to O(n) worst case. A good hash function and resizing keep the average at O(1).'),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه هو hash flooding attack؟', 'What is a hash-flooding attack?')],
      },
    ],
    related: ['challenges-arrays-strings', 'challenges-hash-maps', 'js-basics'],
    realWorld: [
      t('Endpoint بيعمل `.find()` جوه `.map()` على 10k عنصر ممكن يبطّأ الـ API ثواني؛ تحويله لـ Map بيحله.', 'An endpoint doing `.find()` inside `.map()` over 10k items can take seconds; converting to a Map fixes it.'),
      t('اختيار الـ index في الـ database هو تحويل O(n) scan لـ O(log n) B-tree lookup.', 'Adding a database index turns an O(n) scan into an O(log n) B-tree lookup.'),
    ],
  },
];
export default lessons;
