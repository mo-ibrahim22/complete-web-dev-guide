import type { ModuleContent } from '../types';
import cachingFundamentals from './caching-messaging/caching-fundamentals';
import redis from './caching-messaging/redis';

const mod: ModuleContent = {
  id: 'caching-messaging',
  lessons: [
    cachingFundamentals,
    redis,
  ],
};
export default mod;
