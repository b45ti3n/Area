import { Inject, Injectable } from '@nestjs/common';
import {
  DATABASE,
  type Database,
  nodeRuns,
  runs,
  workflows,
} from '@app/database';
import { and, asc, desc, eq, lt, or, type SQL } from 'drizzle-orm';

export type RunStatus = 'pending' | 'running' | 'succeeded' | 'failed';

/** One run in the history list. */
export interface RunSummary {
  id: string;
  workflowId: string;
  workflowName: string;
  status: RunStatus;
  errorNodeId: string | null;
  errorMessage: string | null;
  queuedAt: Date;
  startedAt: Date | null;
  finishedAt: Date | null;
}

/** The result of one node of a run. */
export interface NodeRunRow {
  nodeId: string;
  nodeType: string;
  status: string;
  input: unknown;
  output: unknown;
  error: string | null;
  startedAt: Date | null;
  finishedAt: Date | null;
}

export interface RunDetailRow extends RunSummary {
  triggerPayload: unknown;
  nodes: NodeRunRow[];
}

/** Where a page of the history starts: the last run of the previous page. */
export interface RunsPosition {
  queuedAt: Date;
  id: string;
}

export interface RunsQuery {
  workflowId?: string;
  status?: RunStatus;
  limit: number;
  after?: RunsPosition;
}

/**
 * Reads the runs written by the worker. `runs` has no user: every query joins `workflows`
 * and keeps the user's own, so a user never sees another user's runs.
 */
@Injectable()
export class RunsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  private readonly summary = {
    id: runs.id,
    workflowId: runs.workflowId,
    workflowName: workflows.name,
    status: runs.status,
    errorNodeId: runs.errorNodeId,
    errorMessage: runs.errorMessage,
    queuedAt: runs.queuedAt,
    startedAt: runs.startedAt,
    finishedAt: runs.finishedAt,
  };

  /**
   * The user's runs, newest first. Returns at most `limit` runs, starting after `after`.
   * Runs queued at the same moment are ordered by id, so no run is skipped or shown twice
   * between two pages.
   */
  async list(userId: string, query: RunsQuery): Promise<RunSummary[]> {
    const filters: (SQL | undefined)[] = [eq(workflows.userId, userId)];
    if (query.workflowId) filters.push(eq(runs.workflowId, query.workflowId));
    if (query.status) filters.push(eq(runs.status, query.status));
    if (query.after) {
      filters.push(
        or(
          lt(runs.queuedAt, query.after.queuedAt),
          and(
            eq(runs.queuedAt, query.after.queuedAt),
            lt(runs.id, query.after.id),
          ),
        ),
      );
    }

    const rows = await this.db
      .select(this.summary)
      .from(runs)
      .innerJoin(workflows, eq(workflows.id, runs.workflowId))
      .where(and(...filters))
      .orderBy(desc(runs.queuedAt), desc(runs.id))
      .limit(query.limit);
    return rows as RunSummary[];
  }

  /** One of the user's runs with the result of each node, in execution order. */
  async find(userId: string, runId: string): Promise<RunDetailRow | undefined> {
    const [run] = await this.db
      .select({ ...this.summary, triggerPayload: runs.triggerPayload })
      .from(runs)
      .innerJoin(workflows, eq(workflows.id, runs.workflowId))
      .where(and(eq(runs.id, runId), eq(workflows.userId, userId)));
    if (!run) return undefined;

    const nodes = await this.db
      .select({
        nodeId: nodeRuns.nodeId,
        nodeType: nodeRuns.nodeType,
        status: nodeRuns.status,
        input: nodeRuns.input,
        output: nodeRuns.output,
        error: nodeRuns.error,
        startedAt: nodeRuns.startedAt,
        finishedAt: nodeRuns.finishedAt,
      })
      .from(nodeRuns)
      .where(eq(nodeRuns.runId, runId))
      .orderBy(asc(nodeRuns.seq));
    return {
      ...(run as RunSummary),
      triggerPayload: run.triggerPayload,
      nodes,
    };
  }
}
