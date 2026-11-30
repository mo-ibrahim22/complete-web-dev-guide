import type { ModuleContent } from '../types';
import l_fundamentals from './distributed/fundamentals';
import l_capPacelc from './distributed/cap-pacelc';
import l_consistencyModels from './distributed/consistency-models';

const mod: ModuleContent = {
  id: 'distributed',
  lessons: [l_fundamentals, l_capPacelc, l_consistencyModels],
};
export default mod;
