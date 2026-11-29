import type { ModuleContent } from '../types';
import { lessons as basics } from './typescript/basics';
import { lessons as advanced } from './typescript/advanced';
import { lessons as typeLevel } from './typescript/type-level';
import { lessons as tooling } from './typescript/tooling';

const mod: ModuleContent = {
  id: 'typescript',
  lessons: [...basics, ...advanced, ...typeLevel, ...tooling],
};
export default mod;
