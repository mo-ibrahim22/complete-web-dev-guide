import type { ModuleContent } from '../types';
import restFundamentals from './api-design/rest-fundamentals';
import restGraphqlGrpc from './api-design/rest-graphql-grpc';
import validationErrors from './api-design/validation-errors';
import paginationFiltering from './api-design/pagination-filtering';

import versioningContracts from './api-design/versioning-contracts';
import fetchAxiosHttpClient from './api-design/fetch-axios-httpclient';
import interceptorsAuthFlow from './api-design/interceptors-auth-flow';
import reactTanstackQuery from './api-design/react-tanstack-query';
import fileUploads from './api-design/file-uploads';
import websocketsRealtime from './api-design/websockets-realtime';
import angularExpressNestjs from './api-design/angular-express-nestjs';
import reactLaravel from './api-design/react-laravel';
import nextjsIntegration from './api-design/nextjs-integration';
const mod: ModuleContent = {
  id: 'api-design',
  lessons: [
    restFundamentals,
    restGraphqlGrpc,
    validationErrors,
    paginationFiltering,
    versioningContracts,
    fetchAxiosHttpClient,
    interceptorsAuthFlow,
    reactTanstackQuery,
    fileUploads,
    websocketsRealtime,
    angularExpressNestjs,
    reactLaravel,
    nextjsIntegration,
  ],
};
export default mod;
