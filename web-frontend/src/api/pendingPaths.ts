import type { Catalog, ServiceOption, ServiceState } from '../services/types';
import type {
  WorkflowDefinition,
  WorkflowDetail,
  WorkflowSummary,
} from '../workflows/types';

type NoParams = {
  query?: never;
  header?: never;
  path?: never;
  cookie?: never;
};
type ServiceParams = {
  query?: never;
  header?: never;
  path: { serviceId: string };
  cookie?: never;
};
type OptionsParams = {
  query?: Record<string, string>;
  header?: never;
  path: { serviceId: string; optionsId: string };
  cookie?: never;
};
type WorkflowParams = {
  query?: never;
  header?: never;
  path: { workflowId: string };
  cookie?: never;
};
type Json<T> = {
  headers: { [name: string]: unknown };
  content: { 'application/json': T };
};
type Empty = { headers: { [name: string]: unknown }; content?: never };
type Problem = Json<{ status: number; code: string; title: string }>;

export interface PendingPaths {
  '/catalog': {
    parameters: NoParams;
    get: {
      parameters: NoParams;
      requestBody?: never;
      responses: { 200: Json<Catalog> };
    };
  };
  '/services': {
    parameters: NoParams;
    get: {
      parameters: NoParams;
      requestBody?: never;
      responses: { 200: Json<ServiceState[]>; 404: Problem };
    };
  };
  '/services/{serviceId}/connection/authorize': {
    parameters: ServiceParams;
    post: {
      parameters: ServiceParams;
      requestBody: { content: { 'application/json': { client: 'web' } } };
      responses: {
        200: Json<{ authorizationUrl: string }>;
        404: Problem;
        409: Problem;
      };
    };
  };
  '/services/{serviceId}/options/{optionsId}': {
    parameters: OptionsParams;
    get: {
      parameters: OptionsParams;
      requestBody?: never;
      responses: {
        200: Json<ServiceOption[]>;
        403: Problem;
        404: Problem;
        409: Problem;
        422: Problem;
        502: Problem;
      };
    };
  };
  '/services/{serviceId}/connection': {
    parameters: ServiceParams;
    delete: {
      parameters: ServiceParams;
      requestBody?: never;
      responses: { 204: Empty; 404: Problem };
    };
  };
  '/workflows': {
    parameters: NoParams;
    get: {
      parameters: NoParams;
      requestBody?: never;
      responses: { 200: Json<WorkflowSummary[]> };
    };
    post: {
      parameters: NoParams;
      requestBody: {
        content: {
          'application/json': { name: string; definition: WorkflowDefinition };
        };
      };
      responses: { 201: Json<WorkflowDetail>; 422: Problem };
    };
  };
  '/workflows/{workflowId}': {
    parameters: WorkflowParams;
    get: {
      parameters: WorkflowParams;
      requestBody?: never;
      responses: { 200: Json<WorkflowDetail>; 404: Problem };
    };
    put: {
      parameters: WorkflowParams;
      requestBody: {
        content: {
          'application/json': {
            name: string;
            version: number;
            definition: WorkflowDefinition;
          };
        };
      };
      responses: {
        200: Json<WorkflowDetail>;
        404: Problem;
        409: Problem;
        422: Problem;
      };
    };
    patch: {
      parameters: WorkflowParams;
      requestBody: {
        content: { 'application/json': { enabled?: boolean; name?: string } };
      };
      responses: { 200: Json<WorkflowDetail>; 404: Problem; 409: Problem };
    };
    delete: {
      parameters: WorkflowParams;
      requestBody?: never;
      responses: { 204: Empty; 404: Problem };
    };
  };
}
