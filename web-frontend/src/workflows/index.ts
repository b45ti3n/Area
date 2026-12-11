import { api } from '../api/client';
import { createWorkflowsApi } from './api';

export {
  createWorkflowsApi,
  WorkflowsError,
  workflowsErrorCode,
  type WorkflowsApi,
  type WorkflowsErrorCode,
} from './api';
export type * from './types';

export const workflows = createWorkflowsApi(api);
