import type { ModuleContent } from '../types';
import fundamentals from './responsive/fundamentals';
import mediaQueries from './responsive/media-queries';
import layouts from './responsive/layouts';
import typography from './responsive/typography';
import images from './responsive/images';
import containerQueries from './responsive/container-queries';
import testing from './responsive/testing';

const mod: ModuleContent = {
  id: 'responsive',
  lessons: [fundamentals, mediaQueries, layouts, typography, images, containerQueries, testing],
};
export default mod;
