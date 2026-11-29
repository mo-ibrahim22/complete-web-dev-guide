import type { ModuleContent } from '../types';
import part1 from './sql/part1';
import part2 from './sql/part2';

const mod: ModuleContent = {
  id: 'sql',
  lessons: [...part1, ...part2],
};
export default mod;
