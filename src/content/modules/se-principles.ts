import type { ModuleContent } from '../types';
import cleanCode from './se-principles/clean-code';
import dryKissYagni from './se-principles/dry-kiss-yagni';
import separationOfConcerns from './se-principles/separation-of-concerns';
import solid from './se-principles/solid';
import refactoring from './se-principles/refactoring';
import codeReviews from './se-principles/code-reviews';
import sdlcAgile from './se-principles/sdlc-agile';

const mod: ModuleContent = {
  id: 'se-principles',
  lessons: [cleanCode, dryKissYagni, separationOfConcerns, solid, refactoring, codeReviews, sdlcAgile],
};
export default mod;
