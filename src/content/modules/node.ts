import type { ModuleContent } from '../types';
import part1 from './node/part1';
import part2 from './node/part2';
import part3 from './node/part3';

const mod: ModuleContent = {
  id: 'node',
  lessons: [...part1, ...part2, ...part3],
};
export default mod;
