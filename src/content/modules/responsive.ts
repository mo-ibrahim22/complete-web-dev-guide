import type { ModuleContent } from '../types';
import fundamentals from './responsive/fundamentals';
import mediaQueries from './responsive/media-queries';
import typography from './responsive/typography';

const mod: ModuleContent = {
  id: 'responsive',
  lessons: [fundamentals, mediaQueries, typography],
};
export default mod;
