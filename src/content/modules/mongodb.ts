import type { ModuleContent } from '../types';
import part1 from './mongodb/part1';
import part2 from './mongodb/part2';

const mod: ModuleContent = {
  id: 'mongodb',
  lessons: [...part1, ...part2],
};
export default mod;
