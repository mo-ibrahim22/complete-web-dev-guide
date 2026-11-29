import type { ModuleContent } from '../types';
import part1 from './php-oop/part1';
import part2 from './php-oop/part2';

const mod: ModuleContent = {
  id: 'php-oop',
  lessons: [...part1, ...part2],
};
export default mod;
