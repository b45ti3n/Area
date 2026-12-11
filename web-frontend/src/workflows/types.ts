/** Canvas position of a node: stored with the definition, ignored by the engine. */
export interface NodeUi {
  x: number;
  y: number;
}

export interface TriggerNode {
  id: 'trigger';
  type: 'trigger';
  service: string;
  action: string;
  params: Record<string, unknown>;
  ui?: NodeUi;
}

export interface ReactionNode {
  id: string;
  type: 'reaction';
  service: string;
  reaction: string;
  params: Record<string, unknown>;
  ui?: NodeUi;
}

export interface ConditionNode {
  id: string;
  type: 'condition';
  left: string;
  operator: string;
  right?: string;
  ui?: NodeUi;
}

export type WorkflowNode = TriggerNode | ReactionNode | ConditionNode;

export type Branch = 'then' | 'else';

export interface WorkflowEdge {
  from: string;
  to: string;
  branch?: Branch;
}

/** A workflow's graph (docs/api.md, section 8). */
export interface WorkflowDefinition {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export type RunStatus = 'queued' | 'running' | 'succeeded' | 'failed';

/** One entry of `GET /workflows`. */
export interface WorkflowSummary {
  id: string;
  name: string;
  enabled: boolean;
  trigger: { service: string; action: string };
  services: string[];
  blockedBy: string[];
  lastRun: { id: string; status: RunStatus; finishedAt: string | null } | null;
  createdAt: string;
  updatedAt: string;
}

/** `GET /workflows/{id}`. */
export interface WorkflowDetail {
  id: string;
  name: string;
  enabled: boolean;
  version: number;
  definition: WorkflowDefinition;
  blockedBy: string[];
  createdAt: string;
  updatedAt: string;
}

/**
 * One problem with a definition: from the server's `422 workflow_invalid`, or
 * from the builder's own checks (which use the same codes where they can).
 */
export interface WorkflowIssue {
  code: string;
  nodeId?: string;
  path?: string;
  params?: Record<string, unknown>;
}
