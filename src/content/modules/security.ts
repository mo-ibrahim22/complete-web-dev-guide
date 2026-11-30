import type { ModuleContent } from '../types';
import authnAuthz from './security/authn-authz';
import sessionsCookies from './security/sessions-cookies';
import jwt from './security/jwt';
import refreshRotation from './security/refresh-rotation';
import passwordHashing from './security/password-hashing';
import oauth2Pkce from './security/oauth2-pkce';
import oidc from './security/oidc';
import rbacPermissions from './security/rbac-permissions';
import encryption from './security/encryption';
import sqlInjection from './security/sql-injection';
import xss from './security/xss';
import csrfCors from './security/csrf-cors';
import rateLimiting from './security/rate-limiting';
import fileUploads from './security/file-uploads';
import owaspTop10 from './security/owasp-top10';

const mod: ModuleContent = {
  id: 'security',
  lessons: [
    authnAuthz, sessionsCookies, jwt, refreshRotation, passwordHashing, rbacPermissions, encryption,
    sqlInjection, xss, csrfCors, rateLimiting, fileUploads, oauth2Pkce, oidc, owaspTop10,
  ],
};
export default mod;
