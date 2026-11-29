import type { ModuleContent } from '../types';
import core from './express/core';
import api from './express/api';

const mod: ModuleContent = {
  id: 'express',
  lessons: [...core, ...api],
};
export default mod;
