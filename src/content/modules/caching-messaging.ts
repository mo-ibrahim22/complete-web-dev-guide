import type { ModuleContent } from '../types';
import cachingFundamentals from './caching-messaging/caching-fundamentals';
import redis from './caching-messaging/redis';
import cacheAside from './caching-messaging/cache-aside';
import writeStrategies from './caching-messaging/write-strategies';
import invalidation from './caching-messaging/invalidation';
import stampede from './caching-messaging/stampede';
import httpCdn from './caching-messaging/http-cdn';
import brokers from './caching-messaging/brokers';
import backgroundJobs from './caching-messaging/background-jobs';

const mod: ModuleContent = {
  id: 'caching-messaging',
  // Sub-files export either one Lesson or Lesson[]; flatten both shapes.
  lessons: [cachingFundamentals, redis, cacheAside, writeStrategies, invalidation, stampede, httpCdn, brokers, backgroundJobs].flat(),
};
export default mod;
