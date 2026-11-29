import type { ModuleContent } from '../types';
import part1 from './js-basics/part1';
import functions from './js-basics/functions';
import part2 from './js-basics/part2';
import part3 from './js-basics/part3';

const mod: ModuleContent = {
  id: 'js-basics',
  lessons: [...part1, ...functions, ...part2, ...part3],
};
export default mod;
