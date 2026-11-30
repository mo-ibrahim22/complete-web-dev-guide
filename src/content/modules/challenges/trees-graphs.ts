import { t, p, code, diagram, table, tip, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'challenges-trees-graphs',
    title: t('تحديات الـ Trees والـ Graphs (BFS/DFS)', 'Tree and Graph Challenges (BFS/DFS)'),
    summary: t(
      'تمثيل الـ trees والـ graphs في JS، الـ DFS (recursive و iterative) والـ BFS بالـ queue، shortest path في graph مش weighted، ومسائل islands و topological sort.',
      'Representing trees and graphs in JS, DFS (recursive and iterative) and BFS with a queue, shortest paths in unweighted graphs, and island and topological-sort problems.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    prerequisites: ['challenges-recursion-backtracking', 'challenges-stacks-queues', 'challenges-hash-maps'],
    objectives: [
      t('تمثل graph كـ adjacency list وتعمل traversal بـ DFS و BFS', 'Represent a graph as an adjacency list and traverse it with DFS and BFS'),
      t('تختار بين BFS و DFS حسب السؤال', 'Choose between BFS and DFS based on the question'),
      t('تحل مسائل الـ tree الكلاسيكية (depth، level order، validate BST)', 'Solve classic tree problems (depth, level order, validate BST)'),
      t('تعمل topological sort وتكتشف cycles', 'Perform a topological sort and detect cycles'),
    ],
    sections: [
      sec('representation', t('التمثيل', 'Representation'), [
        p(
          "الـ tree هو graph من غير cycles وكل node ليها parent واحد. في JS بنمثل الـ binary tree بـ objects `{ val, left, right }`. الـ graph العام بنمثله **adjacency list**: `Map` من الـ node لـ array جيرانها — O(V + E) memory، أحسن بكتير من الـ matrix (O(V²)) للـ graphs الـ sparse زي الـ social networks.",
          'A tree is a graph with no cycles where every node has one parent. In JS a binary tree is `{ val, left, right }` objects. A general graph is an **adjacency list**: a `Map` from node to its neighbors array — O(V + E) memory, far better than a matrix (O(V²)) for sparse graphs like social networks.',
        ),
        code('javascript', `
          // Build an undirected graph from an edge list
          function buildGraph(edges) {
            const g = new Map();
            for (const [a, b] of edges) {
              if (!g.has(a)) g.set(a, []);
              if (!g.has(b)) g.set(b, []);
              g.get(a).push(b);
              g.get(b).push(a);       // omit for a directed graph
            }
            return g;
          }
          const g = buildGraph([['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['D', 'E']]);
          console.log([...g.get('D')]);
        `, { output: "['B', 'C', 'E']" }),
        diagram(`
          flowchart LR
            A --- B
            A --- C
            B --- D
            C --- D
            D --- E
        `, t('الـ graph اللي بنيناه.', 'The graph we built.')),
      ]),
      sec('dfs-bfs', t('DFS مقابل BFS', 'DFS vs BFS'), [
        p(
          "الـ **DFS** بيغوص لآخر فرع قبل ما يرجع (stack أو recursion). الـ **BFS** بيمشي طبقة طبقة (queue) زي الموجة لما ترمي حجر في المية — عشان كده أول مرة يوصل لـ node بيبقى بـ **أقصر عدد خطوات**. في الاتنين لازم `visited` Set في الـ graphs عشان الـ cycles.",
          '**DFS** dives to the end of a branch before backing up (stack or recursion). **BFS** expands layer by layer (queue) like ripples from a stone in water — so the first time it reaches a node is via the **fewest edges**. Both need a `visited` Set in graphs because of cycles.',
        ),
        code('javascript', `
          function bfsShortest(g, start, goal) {
            const dist = new Map([[start, 0]]);
            const queue = [start];
            for (let head = 0; head < queue.length; head++) {   // index, not shift()
              const node = queue[head];
              if (node === goal) return dist.get(node);
              for (const nb of g.get(node) ?? []) {
                if (!dist.has(nb)) {               // mark when ENQUEUED
                  dist.set(nb, dist.get(node) + 1);
                  queue.push(nb);
                }
              }
            }
            return -1;
          }

          function dfs(g, node, visited = new Set(), order = []) {
            visited.add(node);
            order.push(node);
            for (const nb of g.get(node) ?? []) if (!visited.has(nb)) dfs(g, nb, visited, order);
            return order;
          }
          console.log(bfsShortest(g, 'A', 'E'), dfs(g, 'A').join('->'));
        `, {
          notes: [
            ['4', 'الـ head pointer بيخلي الـ dequeue O(1) — `shift()` كان هيبقى O(n).', 'The head pointer makes dequeue O(1) — `shift()` would be O(n).'],
            ['8', 'لو علّمت الـ node وقت الـ dequeue بدل الـ enqueue، هتدخل الـ queue كذا مرة.', 'Marking at dequeue instead of enqueue lets a node enter the queue several times.'],
          ],
          output: '3 A->B->D->C->E',
        }),
        table(
          [t('السؤال', 'Question'), t('استخدم', 'Use'), t('ليه', 'Why')],
          [t('أقصر مسار (من غير أوزان)', 'Shortest path (unweighted)'), 'BFS', t('الطبقات = عدد الخطوات', 'Layers = number of steps')],
          [t('أقصر مسار بأوزان', 'Shortest path (weighted)'), 'Dijkstra', t('BFS بـ priority queue', 'BFS with a priority queue')],
          [t('كل المسارات / backtracking', 'All paths / backtracking'), 'DFS', t('بيستكشف فرع كامل', 'Explores a full branch')],
          [t('عدد الـ components / islands', 'Count components / islands'), t('أي واحد', 'Either'), t('المهم visited', 'Visited is what matters')],
          [t('ترتيب dependencies', 'Dependency order'), t('Topological sort', 'Topological sort'), t('DAG بس', 'DAG only')],
          ['Level order', 'BFS', t('طبقة طبقة بطبيعته', 'Naturally layer by layer')],
        ),
        tip(
          'الـ complexity للاتنين O(V + E): كل node بتتزار مرة وكل edge بيتشاف مرة (أو مرتين لو undirected).',
          'Both run in O(V + E): each node is visited once and each edge examined once (twice if undirected).',
        ),
      ]),
      sec('trees', t('مسائل الـ Trees الكلاسيكية', 'Classic tree problems'), [
        p(
          "معظم مسائل الـ binary tree بتتحل بـ recursion بيرجع قيمة من الـ subtrees: \"أنا أعرف الإجابة للشمال واليمين، أحسب إجابتي\". ده post-order. أما لو محتاج تبعت معلومة من فوق لتحت (زي الـ range المسموح في BST)، بتبعتها كـ parameter.",
          'Most binary tree problems are solved by recursion returning values from subtrees: "I know the answer for left and right, compute mine". That is post-order. When information must flow top-down (like the allowed range in a BST), pass it as a parameter.',
        ),
        code('javascript', `
          const node = (val, left = null, right = null) => ({ val, left, right });
          const root = node(5, node(3, node(1), node(4)), node(8, null, node(9)));

          const maxDepth = n => n ? 1 + Math.max(maxDepth(n.left), maxDepth(n.right)) : 0;

          function isValidBST(n, lo = -Infinity, hi = Infinity) {
            if (!n) return true;
            if (n.val <= lo || n.val >= hi) return false;
            return isValidBST(n.left, lo, n.val) && isValidBST(n.right, n.val, hi);
          }

          function levelOrder(root) {
            const out = [];
            let level = root ? [root] : [];
            while (level.length) {
              out.push(level.map(n => n.val));
              level = level.flatMap(n => [n.left, n.right].filter(Boolean));
            }
            return out;
          }
          console.log(maxDepth(root), isValidBST(root), JSON.stringify(levelOrder(root)));
        `, {
          notes: [
            ['6-9', 'مقارنة الـ node بأولادها المباشرين بس غلط — لازم الـ range كله من الأجداد.', 'Comparing a node only with its direct children is wrong — the whole range from ancestors matters.'],
            ['15-18', 'BFS بـ "level" arrays بدل queue واحد بيسهّل تجميع كل مستوى.', 'BFS with per-level arrays instead of a single queue makes grouping by level easy.'],
          ],
          output: '3 true [[5],[3,8],[1,4,9]]',
        }),
        mistake(
          'في الـ grid problems، نسيان الـ bounds check قبل ما تقرا `grid[r][c]` ⇒ `TypeError: Cannot read properties of undefined` لما `r` يطلع برا.',
          'In grid problems, forgetting the bounds check before reading `grid[r][c]` => `TypeError: Cannot read properties of undefined` when `r` goes out of range.',
        ),
      ]),
      sec('topo', t('Topological sort', 'Topological sort'), [
        p(
          "لو عندك tasks ليها dependencies (زي `npm` packages أو مواد الكلية اللي محتاجة prerequisites)، الـ topological sort بيديك ترتيب تنفذ فيه كل task بعد اللي بتعتمد عليه. **Kahn's algorithm**: ابدأ بكل node الـ in-degree بتاعها 0، وكل ما تشيل واحدة قلل in-degree جيرانها. لو في الآخر ماخلصتش كل الـ nodes يبقى فيه **cycle**.",
          'When tasks have dependencies (like `npm` packages or university courses with prerequisites), a topological sort gives an order where each task runs after what it depends on. **Kahn\'s algorithm**: start with all nodes of in-degree 0; each time you remove one, decrement its neighbors\' in-degree. If not every node is output, there is a **cycle**.',
        ),
        code('javascript', `
          function topoSort(n, deps) {            // deps: [course, prereq]
            const adj = Array.from({ length: n }, () => []);
            const indeg = new Array(n).fill(0);
            for (const [c, pre] of deps) { adj[pre].push(c); indeg[c]++; }
            const q = [];
            indeg.forEach((d, i) => d === 0 && q.push(i));
            for (let h = 0; h < q.length; h++)
              for (const nb of adj[q[h]]) if (--indeg[nb] === 0) q.push(nb);
            return q.length === n ? q : null;     // null => cycle
          }
          console.log(topoSort(4, [[1, 0], [2, 0], [3, 1], [3, 2]]), topoSort(2, [[0, 1], [1, 0]]));
        `, { output: '[0, 1, 2, 3] null' }),
        best(
          'قبل ما تكتب كود، قول بصوت عالي: "ده graph؟ directed؟ weighted؟ فيه cycles؟". الإجابات دي بتحدد الخوارزمية.',
          'Before coding, say out loud: "Is this a graph? Directed? Weighted? Can it have cycles?". Those answers pick the algorithm.',
        ),
      ]),
      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          js: `// Count islands: '1' = land. Change the grid and rerun.
const grid = [
  '11000',
  '11000',
  '00100',
  '00011',
].map(r => r.split(''));

function numIslands(grid) {
  const R = grid.length, C = grid[0].length;
  let count = 0;
  const sink = (r, c) => {
    if (r < 0 || c < 0 || r >= R || c >= C || grid[r][c] !== '1') return;
    grid[r][c] = '0';
    sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1);
  };
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++)
      if (grid[r][c] === '1') { count++; sink(r, c); }
  return count;
}
console.log('islands:', numIslands(grid));`,
        }),
      ]),
    ],
    quiz: [
      {
        q: t('محتاج أقل عدد خطوات للحصان في الشطرنج من خانة لخانة. تستخدم إيه؟', 'You need the fewest knight moves between two chess squares. What do you use?'),
        options: ['DFS', 'BFS', 'Binary search', 'Topological sort'],
        answer: 1,
        explanation: t('كل الحركات بنفس الوزن، فالـ BFS بيلاقي أقصر مسار.', 'All moves weigh the same, so BFS finds the shortest path.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه BST validation بمقارنة الـ node بأولادها بس غلط؟', 'Why is validating a BST by comparing a node only with its children wrong?'),
        options: [
          t('بطيء', 'It is slow'),
          t('node عميقة ممكن تكسر قيد جد بعيد', 'A deep node can violate a distant ancestor\'s constraint'),
          t('مش بيشتغل على trees فاضية', 'It fails on empty trees'),
          t('صح عادي', 'It is fine'),
        ],
        answer: 1,
        explanation: t('مثال: 5 → left 3 → right 6. الـ 6 أكبر من 3 بس لازم تبقى أصغر من 5.', 'Example: 5 → left 3 → right 6. 6 is greater than 3 but must be less than 5.'),
        difficulty: 'intermediate',
      },
      {
        q: t('Kahn\'s algorithm طلع عدد nodes أقل من n. ده معناه إيه؟', 'Kahn\'s algorithm output fewer than n nodes. What does that mean?'),
        options: [t('الـ graph disconnected', 'The graph is disconnected'), t('فيه cycle', 'There is a cycle'), t('فيه bug', 'There is a bug'), t('الـ graph undirected', 'The graph is undirected')],
        answer: 1,
        explanation: t('الـ nodes اللي في cycle عمر الـ in-degree بتاعها ما بيوصل 0.', 'Nodes in a cycle never reach in-degree 0.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Lowest Common Ancestor في BST', 'Lowest Common Ancestor in a BST'),
        difficulty: 'intermediate',
        requirements: [t('رجّع أقرب جد مشترك لـ node `p` و `q` في BST.', 'Return the lowest common ancestor of nodes `p` and `q` in a BST.'), t('O(h) time, O(1) space.', 'O(h) time, O(1) space.')],
        hints: [t('لو الاتنين أصغر من الـ node روح شمال، لو الاتنين أكبر روح يمين، غير كده انت وصلت.', 'If both are smaller go left, if both larger go right, otherwise you have arrived.')],
        expected: t('في الـ tree `5(3(1,4),8(_,9))`: LCA(1,4)=3، LCA(1,9)=5', 'In tree `5(3(1,4),8(_,9))`: LCA(1,4)=3, LCA(1,9)=5'),
        solution: { lang: 'typescript', code: `interface TreeNode { val: number; left: TreeNode | null; right: TreeNode | null }

function lca(root: TreeNode | null, p: number, q: number): TreeNode | null {
  let n = root;
  while (n) {
    if (p < n.val && q < n.val) n = n.left;
    else if (p > n.val && q > n.val) n = n.right;
    else return n;            // split point (or equal to p/q)
  }
  return null;
}
// Time O(h) — O(log n) balanced, O(n) skewed; Space O(1)` },
        explanation: t('أول node الـ p و q بيتفرقوا عندها هي الـ LCA، وخاصية الـ BST بتقولنا نروح فين من غير ما نزور الـ subtree كله.', 'The first node where p and q diverge is the LCA, and the BST property tells us where to go without visiting whole subtrees.'),
      },
      {
        title: t('Rotting Oranges (multi-source BFS)', 'Rotting Oranges (multi-source BFS)'),
        difficulty: 'advanced',
        requirements: [
          t('grid: 0 فاضي، 1 برتقانة سليمة، 2 بايظة. كل دقيقة البايظة بتبوّظ جيرانها الأربعة.', 'Grid: 0 empty, 1 fresh orange, 2 rotten. Each minute rotten ones rot their 4 neighbors.'),
          t('رجّع عدد الدقايق لحد ما كله يبوظ، أو -1 لو مستحيل.', 'Return the minutes until all are rotten, or -1 if impossible.'),
        ],
        hints: [t('حط **كل** البايظين في الـ queue من الأول. كل level = دقيقة.', 'Put **all** rotten oranges in the queue at the start. Each level = one minute.')],
        expected: t('`[[2,1,1],[1,1,0],[0,1,1]]` ⇒ 4', '`[[2,1,1],[1,1,0],[0,1,1]]` => 4'),
        solution: { lang: 'javascript', code: `function orangesRotting(grid) {
  const R = grid.length, C = grid[0].length;
  let level = [], fresh = 0, minutes = 0;
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      if (grid[r][c] === 2) level.push([r, c]);
      else if (grid[r][c] === 1) fresh++;
    }
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (level.length && fresh) {
    const next = [];
    for (const [r, c] of level)
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (grid[nr]?.[nc] === 1) { grid[nr][nc] = 2; fresh--; next.push([nr, nc]); }
      }
    level = next;
    minutes++;
  }
  return fresh === 0 ? minutes : -1;
}
// Time O(R*C), Space O(R*C)` },
        explanation: t('الـ multi-source BFS هو كأن فيه node وهمية متوصلة بكل المصادر. `?.` بيعمل bounds check مختصر للصفوف.', 'Multi-source BFS is like a virtual node connected to every source. `?.` gives a compact bounds check for rows.'),
      },
    ],
    interview: [
      {
        q: t('Recursive DFS ولا iterative؟', 'Recursive or iterative DFS?'),
        a: t('الـ recursive أوضح وأقصر، بس على graph عمقه ممكن يوصل 100k (linked-list-shaped) هيعمل stack overflow في JS. الـ iterative بـ stack صريح آمن. في الإنترفيو اكتب recursive واذكر الـ trade-off.', 'Recursive is clearer and shorter, but on a graph whose depth can reach 100k (linked-list shaped) it overflows the JS stack. Iterative with an explicit stack is safe. In interviews, write recursive and mention the trade-off.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('الـ DOM tree: اكتب function تلاقي كل العناصر اللي ليها attribute معين من غير `querySelectorAll`.', 'DOM tree: write a function finding all elements with a given attribute without `querySelectorAll`.'),
        a: t('DFS على `element.children`: لو `el.hasAttribute(name)` ضيفه، وبعدين recurse على كل child. O(n) على عدد العناصر. ده بالظبط اللي الـ browser بيعمله داخليًا مع optimizations.', 'DFS over `element.children`: if `el.hasAttribute(name)` collect it, then recurse into each child. O(n) in the number of elements. That is essentially what the browser does internally, with optimizations.'),
        level: 'junior',
        kind: 'coding',
        code: { lang: 'javascript', code: `function findByAttr(root, name, out = []) {
  if (root.hasAttribute?.(name)) out.push(root);
  for (const child of root.children) findByAttr(child, name, out);
  return out;
}` },
      },
      {
        q: t('إزاي تكتشف circular dependency بين modules؟', 'How would you detect a circular dependency between modules?'),
        a: t('الـ modules nodes والـ imports edges في directed graph. إما Kahn\'s (لو مافضيش كله ⇒ cycle) أو DFS بـ 3 ألوان: white/gray/black؛ لو قابلت gray node يبقى back edge = cycle. أدوات زي madge بتعمل كده.', 'Modules are nodes and imports are edges in a directed graph. Use Kahn\'s (if not all nodes are emitted => cycle) or three-color DFS: white/gray/black; meeting a gray node is a back edge = cycle. Tools like madge do exactly this.'),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['challenges-recursion-backtracking', 'challenges-stacks-queues', 'challenges-hash-maps', 'challenges-dynamic-programming', 'browser-dom'],
    realWorld: [
      t('الـ bundlers (Vite، webpack) بيبنوا dependency graph ويعملوا topological ordering.', 'Bundlers (Vite, webpack) build a dependency graph and order modules topologically.'),
      t('"أصدقاء الأصدقاء" في أي social app = BFS لحد depth 2.', '"Friends of friends" in any social app = BFS to depth 2.'),
    ],
  },
];
export default lessons;
