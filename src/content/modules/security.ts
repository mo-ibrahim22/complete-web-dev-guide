import type { ModuleContent } from '../types';
import authnAuthz from './security/authn-authz';
import sessionsCookies from './security/sessions-cookies';
import jwt from './security/jwt';
import refreshRotation from './security/refresh-rotation';

const mod: ModuleContent = {
  id: 'security',
  lessons: [authnAuthz, sessionsCookies, jwt, refreshRotation],
};
export default mod;
