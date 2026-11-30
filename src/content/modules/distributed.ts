import type { ModuleContent } from '../types';
import l_fundamentals from './distributed/fundamentals';
import l_capPacelc from './distributed/cap-pacelc';
import l_consistencyModels from './distributed/consistency-models';
import l_replication from './distributed/replication';

const mod: ModuleContent = {
  id: 'distributed',
  lessons: [l_fundamentals, l_capPacelc, l_consistencyModels, l_replication],
};
export default mod;
