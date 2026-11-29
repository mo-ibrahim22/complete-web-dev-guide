import type { ModuleContent } from '../types';
import l_framework from './sd-interview/framework';
import l_estimation from './sd-interview/estimation';
import l_tradeoffsPitfalls from './sd-interview/tradeoffs-pitfalls';
import l_rateLimiterKvStore from './sd-interview/rate-limiter-kv-store';
import l_newsFeed from './sd-interview/news-feed';
import l_chatNotifications from './sd-interview/chat-notifications';
import l_webCrawler from './sd-interview/web-crawler';
import l_typeahead from './sd-interview/typeahead';
import l_rideSharing from './sd-interview/ride-sharing';

const mod: ModuleContent = {
  id: 'sd-interview',
  lessons: [...l_framework, ...l_estimation, ...l_tradeoffsPitfalls, ...l_rateLimiterKvStore, ...l_newsFeed, ...l_chatNotifications, ...l_webCrawler, ...l_typeahead, ...l_rideSharing],
};
export default mod;
