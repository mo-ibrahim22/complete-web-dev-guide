import type { ModuleContent } from '../types';
import part1 from './browser/part1';
import part2 from './browser/part2';

const mod: ModuleContent = {
  id: 'browser',
  lessons: [...part1, ...part2],
};
export default mod;
