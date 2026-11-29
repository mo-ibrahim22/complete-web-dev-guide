import type { ModuleContent } from '../types';
import theory from './distributed/theory';
import patterns from './distributed/patterns';

const mod: ModuleContent = {
  id: 'distributed',
  lessons: [...theory, ...patterns],
};
export default mod;
