import type { WorkflowNode } from './workflow-definition.js';

export type NodeStatus = 'succeeded' | 'failed' | 'skipped';

/**
 * What happened to one node of a run: one `node_runs` row. A skipped node never started,
 * so it has no times, input or output.
 */
export interface NodeResult {
  nodeId: string;
  type: WorkflowNode['type'];
  status: NodeStatus;
  /** A reaction's params after `{{ … }}` substitution, a condition's resolved operands. */
  input?: unknown;
  /** The trigger's payload, a reaction's outputs, a condition's `{ result }`. */
  output?: Record<string, unknown>;
  error?: string;
  startedAt?: Date;
  finishedAt?: Date;
}

export interface RunResult {
  status: 'succeeded' | 'failed';
  /** The node that failed, when the run did. */
  error?: { nodeId: string; message: string };
  /** Every node of the definition, the ones that ran first in execution order, then the skipped ones. */
  nodes: NodeResult[];
}
