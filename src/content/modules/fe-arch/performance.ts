import type { Lesson } from '../../types';
import bundleOptimization from './lessons/bundle-optimization';
import renderingOptimization from './lessons/rendering-optimization';

export const lessons: Lesson[] = [  bundleOptimization,
  renderingOptimization,
];
