import type { ModuleContent } from '../types';
import caching from './caching-messaging/caching';
import messaging from './caching-messaging/messaging';

const mod: ModuleContent = {
  id: 'caching-messaging',
  lessons: [...caching, ...messaging],
};
export default mod;
