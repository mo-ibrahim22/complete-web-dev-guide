import type { ModuleContent } from '../types';
import fundamentals from './laravel/fundamentals';
import routing from './laravel/routing';
import blade from './laravel/blade';
import database from './laravel/database';
import eloquent from './laravel/eloquent';
import api from './laravel/api';
import auth from './laravel/auth';
import advanced from './laravel/advanced';
import advancedServices from './laravel/advanced-services';
import architecture from './laravel/architecture';
import security from './laravel/security';
import performance from './laravel/performance';
import deployment from './laravel/deployment';
import projectsA from './laravel/projects-a';
import projectsB from './laravel/projects-b';
import projectsC from './laravel/projects-c';

const mod: ModuleContent = {
  id: 'laravel',
  lessons: [
    ...fundamentals,
    ...routing,
    ...blade,
    ...database,
    ...eloquent,
    ...api,
    ...auth,
    ...advanced,
    ...advancedServices,
    ...architecture,
    ...security,
    ...performance,
    ...deployment,
    ...projectsA,
    ...projectsB,
    ...projectsC,
  ],
};
export default mod;
