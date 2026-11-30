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
import projectAuthApi from './laravel/project-auth-api';
import projectEcommerce from './laravel/project-ecommerce';
import projectBlogApi from './laravel/project-blog-api';
import projectRolesPermissions from './laravel/project-roles-permissions';
import projectFileUploads from './laravel/project-file-uploads';
import projectNotifications from './laravel/project-notifications';
import projectBackgroundJobs from './laravel/project-background-jobs';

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
    ...projectAuthApi,
    ...projectEcommerce,
    ...projectBlogApi,
    ...projectRolesPermissions,
    ...projectFileUploads,
    ...projectNotifications,
    ...projectBackgroundJobs,
  ],
};
export default mod;
