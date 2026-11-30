import type { ModuleContent } from '../types';
import l_strategy from './interview-prep/strategy';
import l_webFundamentals from './interview-prep/web-fundamentals';
import l_html from './interview-prep/html';
import l_css from './interview-prep/css';
import l_javascript from './interview-prep/javascript';
import l_typescript from './interview-prep/typescript';
import l_tailwind from './interview-prep/tailwind';
import l_angular from './interview-prep/angular';
import l_rxjs from './interview-prep/rxjs';
import l_react from './interview-prep/react';
import l_nextjs from './interview-prep/nextjs';
import l_node from './interview-prep/node';
import l_express from './interview-prep/express';
import l_nestjs from './interview-prep/nestjs';
import l_php from './interview-prep/php';
import l_laravel from './interview-prep/laravel';
import l_sql from './interview-prep/sql';
import l_mongodb from './interview-prep/mongodb';
import l_dbDesign from './interview-prep/db-design';
import l_softwareEngineering from './interview-prep/software-engineering';
import l_designPatterns from './interview-prep/design-patterns';
import l_apiDesign from './interview-prep/api-design';
import l_backendArchitecture from './interview-prep/backend-architecture';
import l_systemDesign from './interview-prep/system-design';

const mod: ModuleContent = {
  id: 'interview-prep',
  lessons: [...l_strategy, ...l_webFundamentals, ...l_html, ...l_css, ...l_javascript, ...l_typescript, ...l_tailwind, ...l_angular, ...l_rxjs, ...l_react, ...l_nextjs, ...l_node, ...l_express, ...l_nestjs, ...l_php, ...l_laravel, ...l_sql, ...l_mongodb, ...l_dbDesign, ...l_softwareEngineering, ...l_designPatterns, ...l_apiDesign, ...l_backendArchitecture, ...l_systemDesign],
};
export default mod;
