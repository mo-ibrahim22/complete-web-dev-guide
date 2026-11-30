import type { ModuleContent } from '../types';
import authnAuthz from './security/authn-authz';

const mod: ModuleContent = {
  id: 'security',
  lessons: [authnAuthz],
};
export default mod;
