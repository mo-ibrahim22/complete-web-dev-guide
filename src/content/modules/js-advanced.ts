import type { ModuleContent } from '../types';
import part1 from './js-advanced/part1';
import hoistingClosures from './js-advanced/hoisting-closures';
import part2 from './js-advanced/part2';
import classesMemory from './js-advanced/classes-memory';

const mod: ModuleContent = {
  id: 'js-advanced',
  // execution context, scope → hoisting, closures → this, HOFs, prototypes → classes, memory
  lessons: [...part1, ...hoistingClosures, ...part2, ...classesMemory],
};
export default mod;
