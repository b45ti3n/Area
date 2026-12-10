import type { ApiClient } from '../api/client';
import type {
  WorkflowDefinition,
  WorkflowDetail,
  WorkflowIssue,
  WorkflowSummary,
} from './types';

export type WorkflowsErrorCode =
  | 'not_found'
  | 'workflow_invalid'
  | 'validation_failed'
  | 'version_conflict'
  | 'connection_required'
  | 'network'
  | 'unknown';

const KNOWN_CODES: readonly WorkflowsErrorCode[] = [
  'not_found',
  'workflow_invalid',
  'validation_failed',
  'version_conflict',
  'connection_required',
];

export class WorkflowsError extends Error {
  readonly code: WorkflowsErrorCode;
  /** With `workflow_invalid`: one entry per problem. */
  readonly issues: WorkflowIssue[];
  /** With `connection_required`: the services to connect first. */
  readonly services: string[];

  constructor(
    code: WorkflowsErrorCode,
    {
      issues = [],
      services = [],
    }: { issues?: WorkflowIssue[]; services?: string[] } = {},
  ) {
    super(code);
    this.name = 'WorkflowsError';
    this.code = code;
    this.issues = issues;
    this.services = services;
  }
}

export interface WorkflowsApi {
  /** GET /workflows: the user's workflows, without their definition. */
  list(): Promise<WorkflowSummary[]>;
  /** GET /workflows/{id}. */
  get(id: string): Promise<WorkflowDetail>;
  /** POST /workflows. A new workflow is disabled. */
  create(name: string, definition: WorkflowDefinition): Promise<WorkflowDetail>;
  /** PUT /workflows/{id}. `version` is the one that was loaded. */
  replace(
    id: string,
    body: { name: string; version: number; definition: WorkflowDefinition },
  ): Promise<WorkflowDetail>;
  /** PATCH /workflows/{id}: enable or disable. */
  setEnabled(id: string, enabled: boolean): Promise<WorkflowDetail>;
  /** DELETE /workflows/{id}. Succeeds if it was already gone. */
  remove(id: string): Promise<void>;
}

/** The error code of anything thrown by a WorkflowsApi call. */
export function workflowsErrorCode(error: unknown): WorkflowsErrorCode {
  return error instanceof WorkflowsError ? error.code : 'unknown';
}

/**
 * Turns a failed openapi-fetch answer into a WorkflowsError.
 *
 * @param response The response, or undefined when the server was unreachable.
 * @param body The parsed error body.
 */
function toWorkflowsError(
  response: Response | undefined,
  body: unknown,
): WorkflowsError {
  if (!response) return new WorkflowsError('network');
  const problem = (body ?? {}) as {
    code?: unknown;
    errors?: unknown;
    services?: unknown;
  };
  const code = (KNOWN_CODES as readonly unknown[]).includes(problem.code)
    ? (problem.code as WorkflowsErrorCode)
    : response.status === 404
      ? 'not_found'
      : 'unknown';
  return new WorkflowsError(code, {
    issues: Array.isArray(problem.errors)
      ? (problem.errors as WorkflowIssue[])
      : [],
    services: Array.isArray(problem.services)
      ? (problem.services as string[])
      : [],
  });
}

/**
 * Runs an openapi-fetch call and returns its data, or throws a WorkflowsError.
 *
 * @param call The request to send.
 */
async function run<T>(
  call: () => Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  let result: { data?: T; error?: unknown; response: Response };
  try {
    result = await call();
  } catch {
    throw toWorkflowsError(undefined, undefined);
  }
  if (!result.response.ok) {
    throw toWorkflowsError(result.response, result.error);
  }
  return result.data as T;
}

/**
 * WorkflowsApi over the server's `/workflows` routes (docs/api.md, section 8).
 *
 * @param client The API client to send requests with.
 */
export function createWorkflowsApi(client: ApiClient): WorkflowsApi {
  const path = (workflowId: string) => ({ params: { path: { workflowId } } });

  return {
    list: () => run(() => client.GET('/workflows')),
    get: (id) => run(() => client.GET('/workflows/{workflowId}', path(id))),
    create: (name, definition) =>
      run(() => client.POST('/workflows', { body: { name, definition } })),
    replace: (id, body) =>
      run(() => client.PUT('/workflows/{workflowId}', { ...path(id), body })),
    setEnabled: (id, enabled) =>
      run(() =>
        client.PATCH('/workflows/{workflowId}', {
          ...path(id),
          body: { enabled },
        }),
      ),
    async remove(id) {
      try {
        await run(() => client.DELETE('/workflows/{workflowId}', path(id)));
      } catch (error) {
        if (workflowsErrorCode(error) !== 'not_found') throw error;
      }
    },
  };
}
