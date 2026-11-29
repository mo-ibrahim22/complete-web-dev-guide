import type { ModuleContent } from '../types';
import part1 from './js-advanced/part1';
import part2 from './js-advanced/part2';

const mod: ModuleContent = {
  id: 'js-advanced',
  lessons: [...part1, ...part2],
};
export default mod;
