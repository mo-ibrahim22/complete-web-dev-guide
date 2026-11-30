import type { ModuleContent } from '../types';
import core from './express/core';
import api from './express/api';
import production from './express/production';

const mod: ModuleContent = {
  id: 'express',
  lessons: [...core, ...api, ...production],
};
export default mod;
