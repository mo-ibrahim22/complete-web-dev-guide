import type { ModuleContent } from '../types';
import fundamentals from './responsive/fundamentals';
import mediaQueries from './responsive/media-queries';

const mod: ModuleContent = {
  id: 'responsive',
  lessons: [fundamentals, mediaQueries],
};
export default mod;
