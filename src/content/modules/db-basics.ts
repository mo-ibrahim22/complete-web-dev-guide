import type { ModuleContent } from '../types';
import part1 from './db-basics/part1';
import part2 from './db-basics/part2';

const mod: ModuleContent = {
  id: 'db-basics',
  lessons: [...part1, ...part2],
};
export default mod;
