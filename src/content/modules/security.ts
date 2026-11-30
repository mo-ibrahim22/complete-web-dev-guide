import type { ModuleContent } from '../types';
import authnAuthz from './security/authn-authz';
import sessionsCookies from './security/sessions-cookies';

const mod: ModuleContent = {
  id: 'security',
  lessons: [authnAuthz, sessionsCookies],
};
export default mod;
