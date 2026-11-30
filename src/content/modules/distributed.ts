import type { ModuleContent } from '../types';
import l_fundamentals from './distributed/fundamentals';
import l_capPacelc from './distributed/cap-pacelc';

const mod: ModuleContent = {
  id: 'distributed',
  lessons: [l_fundamentals, l_capPacelc],
};
export default mod;
