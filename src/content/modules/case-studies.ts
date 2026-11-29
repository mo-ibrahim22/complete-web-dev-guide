import type { ModuleContent } from '../types';
import l_urlShortener from './case-studies/url-shortener';
import l_ecommerce from './case-studies/ecommerce';
import l_chat from './case-studies/chat';
import l_authSystem from './case-studies/auth-system';
import l_notifications from './case-studies/notifications';
import l_fileStorage from './case-studies/file-storage';
import l_foodDelivery from './case-studies/food-delivery';
import l_socialFeed from './case-studies/social-feed';
import l_videoStreaming from './case-studies/video-streaming';
import l_booking from './case-studies/booking';

const mod: ModuleContent = {
  id: 'case-studies',
  lessons: [...l_urlShortener, ...l_ecommerce, ...l_chat, ...l_authSystem, ...l_notifications, ...l_fileStorage, ...l_foodDelivery, ...l_socialFeed, ...l_videoStreaming, ...l_booking],
};
export default mod;
