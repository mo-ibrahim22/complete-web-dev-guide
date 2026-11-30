import type { ModuleContent } from '../types';
import part1 from './browser/part1';
import part2 from './browser/part2';
import part3 from './browser/part3';

const mod: ModuleContent = {
  id: 'browser',
  lessons: [...part1, ...part2, ...part3],
};
export default mod;
