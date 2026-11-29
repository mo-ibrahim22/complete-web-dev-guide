import type { ModuleContent } from '../types';
import part1 from './db-design/part1';
import part2 from './db-design/part2';

const mod: ModuleContent = {
  id: 'db-design',
  lessons: [...part1, ...part2],
};
export default mod;
