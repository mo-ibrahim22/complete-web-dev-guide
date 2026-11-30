import type { ModuleContent } from '../types';
import choosingDatabase from './db-design/choosing-database';
import relationalModeling from './db-design/relational-modeling';
import documentModeling from './db-design/document-modeling';

const mod: ModuleContent = {
  id: 'db-design',
  lessons: [choosingDatabase, relationalModeling, documentModeling].flat(),
};
export default mod;
