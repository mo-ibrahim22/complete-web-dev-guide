import type { ModuleContent } from '../types';
import part1 from './php-oop/part1';
import part2 from './php-oop/part2';
import namespaces from './php-oop/namespaces';
import magic from './php-oop/magic';
import enums from './php-oop/enums';
import solid from './php-oop/solid';
import di from './php-oop/di';

const mod: ModuleContent = {
  id: 'php-oop',
  lessons: [...part1, ...part2, ...namespaces, ...magic, ...enums, ...solid, ...di],
};
export default mod;
