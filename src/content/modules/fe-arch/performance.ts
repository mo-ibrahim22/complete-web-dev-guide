import type { Lesson } from '../../types';
import bundleOptimization from './lessons/bundle-optimization';
import renderingOptimization from './lessons/rendering-optimization';
import webVitals from './lessons/web-vitals';
import accessibilitySeo from './lessons/accessibility-seo';
import security from './lessons/security';
import testingStrategies from './lessons/testing-strategies';

export const lessons: Lesson[] = [
  bundleOptimization,
  renderingOptimization,
  webVitals,
  accessibilitySeo,
  security,
  testingStrategies,
];
