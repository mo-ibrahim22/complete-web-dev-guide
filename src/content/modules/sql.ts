import type { ModuleContent } from '../types';
import part1 from './sql/part1';
import part2 from './sql/part2';
import part3 from './sql/part3';
import part4 from './sql/part4';
import part5 from './sql/part5';

const mod: ModuleContent = {
  id: 'sql',
  lessons: [...part1, ...part2, ...part3, ...part4, ...part5],
};
export default mod;
