import type { ModuleContent } from '../types';
import part1 from './mongodb/part1';
import dataModeling from './mongodb/data-modeling';
import aggregation from './mongodb/aggregation';
import indexes from './mongodb/indexes';

const mod: ModuleContent = {
  id: 'mongodb',
  lessons: [...part1, ...dataModeling, ...aggregation, ...indexes],
};
export default mod;
