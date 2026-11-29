import type { ModuleContent } from '../types';
import foundations from './sd-basics/foundations';
import method from './sd-basics/method';

const mod: ModuleContent = {
  id: 'sd-basics',
  lessons: [...foundations, ...method],
};
export default mod;
