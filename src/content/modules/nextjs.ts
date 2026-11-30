import { lessons as basics } from './nextjs/basics';
import { lessons as rendering } from './nextjs/rendering';
import { lessons as production } from './nextjs/production';
import { lessons as seo } from './nextjs/seo';
import { lessons as assets } from './nextjs/assets';
import { lessons as auth } from './nextjs/auth';
import { lessons as deployment } from './nextjs/deployment';
import { lessons as pagesRouter } from './nextjs/pages-router';
import type { ModuleContent } from '../types';

const mod: ModuleContent = {
  id: 'nextjs',
  lessons: [...basics, ...rendering, ...production, ...seo, ...assets, ...auth, ...deployment, ...pagesRouter],
};
export default mod;
