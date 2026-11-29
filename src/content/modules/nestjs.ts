import type { ModuleContent } from '../types';
import Fundamentals from './nestjs/fundamentals';
import BuildingBlocks from './nestjs/building-blocks';
import Routing from './nestjs/routing';
import Validation from './nestjs/validation';
import Pipeline from './nestjs/pipeline';
import Auth from './nestjs/auth';
import Database from './nestjs/database';
import Config from './nestjs/config';
import Advanced from './nestjs/advanced';
import Queues from './nestjs/queues';
import Realtime from './nestjs/realtime';
import Microservices from './nestjs/microservices';
import Testing from './nestjs/testing';
import Architecture from './nestjs/architecture';
import Deployment from './nestjs/deployment';
import Projects from './nestjs/projects';
import Interview from './nestjs/interview';
import Comparisons from './nestjs/comparisons';

/** NestJS module — lessons are split into one file per section (see docs/SPEC.md addendum). */
const mod: ModuleContent = {
  id: 'nestjs',
  lessons: [...Fundamentals, ...BuildingBlocks, ...Routing, ...Validation, ...Pipeline, ...Auth, ...Database, ...Config, ...Advanced, ...Queues, ...Realtime, ...Microservices, ...Testing, ...Architecture, ...Deployment, ...Projects, ...Interview, ...Comparisons],
};
export default mod;
