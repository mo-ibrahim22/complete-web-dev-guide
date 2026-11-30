import type { Lesson } from '../../types';
import bundleOptimization from './lessons/bundle-optimization';
import renderingOptimization from './lessons/rendering-optimization';
import webVitals from './lessons/web-vitals';

export const lessons: Lesson[] = [  bundleOptimization,
  renderingOptimization,
  webVitals,
];
