import type { ModuleContent } from '../types';
import l_fundamentals from './distributed/fundamentals';
import l_capPacelc from './distributed/cap-pacelc';
import l_consistencyModels from './distributed/consistency-models';
import l_replication from './distributed/replication';
import l_sharding from './distributed/sharding';
import l_serviceDiscovery from './distributed/service-discovery';
import l_resilience from './distributed/resilience';
import l_transactions from './distributed/transactions';
import l_observability from './distributed/observability';

const mod: ModuleContent = {
  id: 'distributed',
  lessons: [l_fundamentals, l_capPacelc, l_consistencyModels, l_replication, l_sharding, l_serviceDiscovery, l_resilience, l_transactions, l_observability],
};
export default mod;
