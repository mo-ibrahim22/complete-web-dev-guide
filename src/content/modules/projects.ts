import type { ModuleContent } from '../types';
import l_portfolio from './projects/portfolio';
import l_dashboard from './projects/dashboard';
import l_taskManager from './projects/task-manager';
import l_ecommerce from './projects/ecommerce';
import l_laravelApi from './projects/laravel-api';
import l_realtime from './projects/realtime';

const mod: ModuleContent = {
  id: 'projects',
  lessons: [...l_portfolio, ...l_dashboard, ...l_taskManager, ...l_ecommerce, ...l_laravelApi, ...l_realtime],
};
export default mod;
