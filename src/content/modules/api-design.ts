import type { ModuleContent } from '../types';
import restFundamentals from './api-design/rest-fundamentals';
import restGraphqlGrpc from './api-design/rest-graphql-grpc';
import validationErrors from './api-design/validation-errors';

const mod: ModuleContent = {
  id: 'api-design',
  lessons: [
    restFundamentals,
    restGraphqlGrpc,
    validationErrors,
  ],
};
export default mod;
