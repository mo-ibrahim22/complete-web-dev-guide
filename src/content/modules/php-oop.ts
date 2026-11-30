import type { ModuleContent } from '../types';
import part1 from './php-oop/part1';
import part2 from './php-oop/part2';
import namespaces from './php-oop/namespaces';
import magic from './php-oop/magic';
import enums from './php-oop/enums';

const mod: ModuleContent = {
  id: 'php-oop',
  lessons: [...part1, ...part2, ...namespaces, ...magic, ...enums],
};
export default mod;
