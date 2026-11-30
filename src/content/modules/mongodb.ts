import type { ModuleContent } from '../types';
import part1 from './mongodb/part1';
import dataModeling from './mongodb/data-modeling';
import aggregation from './mongodb/aggregation';
import indexes from './mongodb/indexes';
import transactionsAtomicity from './mongodb/transactions-atomicity';
import replicationSharding from './mongodb/replication-sharding';
import production from './mongodb/production';
import mongooseBasics from './mongodb/mongoose-basics';
import mongooseAdvanced from './mongodb/mongoose-advanced';
import ecommerceDesign from './mongodb/ecommerce-design';

const mod: ModuleContent = {
  id: 'mongodb',
  lessons: [...part1, ...dataModeling, ...aggregation, ...indexes, ...transactionsAtomicity, ...replicationSharding, ...production, ...mongooseBasics, ...mongooseAdvanced, ...ecommerceDesign],
};
export default mod;
