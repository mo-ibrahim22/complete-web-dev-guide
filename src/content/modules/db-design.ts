import type { ModuleContent } from '../types';
import choosingDatabase from './db-design/choosing-database';
import relationalModeling from './db-design/relational-modeling';
import documentModeling from './db-design/document-modeling';
import indexingStrategies from './db-design/indexing-strategies';
import queryOptimization from './db-design/query-optimization';
import transactionsConcurrency from './db-design/transactions-concurrency';
import scaling from './db-design/scaling';

const mod: ModuleContent = {
  id: 'db-design',
  lessons: [choosingDatabase, relationalModeling, documentModeling, indexingStrategies, queryOptimization, transactionsConcurrency, scaling].flat(),
};
export default mod;
