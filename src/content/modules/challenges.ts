import type { ModuleContent } from '../types';
import l_bigO from './challenges/big-o';
import l_arraysStrings from './challenges/arrays-strings';
import l_hashMaps from './challenges/hash-maps';
import l_twoPointersSlidingWindow from './challenges/two-pointers-sliding-window';
import l_stacksQueues from './challenges/stacks-queues';
import l_recursionBacktracking from './challenges/recursion-backtracking';
import l_sortingBinarySearch from './challenges/sorting-binary-search';
import l_treesGraphs from './challenges/trees-graphs';
import l_dynamicProgramming from './challenges/dynamic-programming';
import l_frontend from './challenges/frontend';
import l_debugging from './challenges/debugging';

const mod: ModuleContent = {
  id: 'challenges',
  lessons: [...l_bigO, ...l_arraysStrings, ...l_hashMaps, ...l_twoPointersSlidingWindow, ...l_stacksQueues, ...l_recursionBacktracking, ...l_sortingBinarySearch, ...l_treesGraphs, ...l_dynamicProgramming, ...l_frontend, ...l_debugging],
};
export default mod;
