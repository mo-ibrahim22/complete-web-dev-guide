import type { ModuleContent } from '../types';
import cachingFundamentals from './caching-messaging/caching-fundamentals';
import redis from './caching-messaging/redis';
import cacheAside from './caching-messaging/cache-aside';

const mod: ModuleContent = {
  id: 'caching-messaging',
  lessons: [...cachingFundamentals, ...redis, ...cacheAside],
};
export default mod;
