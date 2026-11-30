import type { ModuleContent } from '../types';
import choosingDatabase from './db-design/choosing-database';
import relationalModeling from './db-design/relational-modeling';

const mod: ModuleContent = {
  id: 'db-design',
  lessons: [choosingDatabase, relationalModeling].flat(),
};
export default mod;
