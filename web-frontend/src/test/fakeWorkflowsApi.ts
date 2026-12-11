import { vi } from 'vitest';
import type { WorkflowsApi } from '../workflows/api';
import type { WorkflowDetail, WorkflowSummary } from '../workflows/types';

export type FakeWorkflowsApi = {
  [K in keyof WorkflowsApi]: ReturnType<typeof vi.fn<WorkflowsApi[K]>>;
};

export const testWorkflow: WorkflowDetail = {
  id: 'wf-1',
  name: 'Mail digest',
  enabled: false,
  version: 2,
  definition: {
    nodes: [
      {
        id: 'trigger',
        type: 'trigger',
        service: 'gmail',
        action: 'new_email',
        params: {},
        ui: { x: 0, y: 0 },
      },
      {
        id: 'node_1',
        type: 'reaction',
        service: 'gmail',
        reaction: 'send_email',
        params: {
          to: 'me@example.com',
          subject: '{{ trigger.subject }}',
          body: 'Hi',
        },
        ui: { x: 240, y: 0 },
      },
    ],
    edges: [{ from: 'trigger', to: 'node_1' }],
  },
  blockedBy: [],
  createdAt: '2026-12-07T13:00:00Z',
  updatedAt: '2026-12-07T13:10:00Z',
};

export const testSummary: WorkflowSummary = {
  id: 'wf-1',
  name: 'Mail digest',
  enabled: false,
  trigger: { service: 'gmail', action: 'new_email' },
  services: ['gmail'],
  blockedBy: [],
  lastRun: null,
  createdAt: '2026-12-07T13:00:00Z',
  updatedAt: '2026-12-07T13:10:00Z',
};

/**
 * A WorkflowsApi for tests: no workflows, `get` returns `testWorkflow`,
 * writes echo back a workflow, and every method is a spy.
 *
 * @param overrides Methods to replace.
 */
export function createFakeWorkflowsApi(
  overrides: Partial<FakeWorkflowsApi> = {},
): FakeWorkflowsApi {
  return {
    list: vi.fn<WorkflowsApi['list']>(() => Promise.resolve([])),
    get: vi.fn<WorkflowsApi['get']>(() => Promise.resolve(testWorkflow)),
    create: vi.fn<WorkflowsApi['create']>((name, definition) =>
      Promise.resolve({
        ...testWorkflow,
        id: 'wf-new',
        version: 1,
        name,
        definition,
      }),
    ),
    replace: vi.fn<WorkflowsApi['replace']>((id, body) =>
      Promise.resolve({
        ...testWorkflow,
        ...body,
        id,
        version: body.version + 1,
      }),
    ),
    setEnabled: vi.fn<WorkflowsApi['setEnabled']>((id, enabled) =>
      Promise.resolve({ ...testWorkflow, id, enabled }),
    ),
    remove: vi.fn<WorkflowsApi['remove']>(() => Promise.resolve()),
    ...overrides,
  };
}
