import type { ModuleContent } from '../types';
import part1 from './git/part1';
import part2 from './git/part2';

const mod: ModuleContent = {
  id: 'git',
  lessons: [...part1, ...part2],
};
export default mod;
