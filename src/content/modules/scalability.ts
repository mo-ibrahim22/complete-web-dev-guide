import type { ModuleContent } from '../types';
import core from './scalability/core';
import apis from './scalability/apis';

const mod: ModuleContent = {
  id: 'scalability',
  lessons: [...core, ...apis],
};
export default mod;
