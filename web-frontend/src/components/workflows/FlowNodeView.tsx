import { Handle, Position, type NodeProps } from '@xyflow/react';
import { useTranslation } from 'react-i18next';
import { catalogEntry, type FlowNode } from '../../workflows/graph';
import type { Branch, WorkflowNode } from '../../workflows';
import { useEditor } from './editorContext';
import { CheckIcon, NodeTile } from './nodeIcons';

/**
 * Vertical centre of a node's header, in px. Handles sit there, so edges
 * between nodes on the same row stay straight whatever their body holds.
 */
const HEADER_CENTER = 26;

const handleClass =
  '!size-2.5 !min-w-0 !rounded-full !border-2 !border-flow-node !bg-flow-handle transition-transform hover:!scale-150 hover:!bg-flow-edge';

/** Small "+" after a free output: adds a reaction there. */
function AppendButton({
  nodeId,
  branch,
  label,
  className = '',
}: {
  nodeId: string;
  branch?: Branch;
  label: string;
  className?: string;
}) {
  const { canAppend, append } = useEditor();
  if (!canAppend(nodeId, branch)) return null;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.stopPropagation();
        append(nodeId, branch);
      }}
      className={`nodrag nopan absolute flex size-5 -translate-y-1/2 items-center justify-center rounded-full border border-flow-border bg-flow-node text-sm leading-none text-flow-muted outline-none hover:border-flow-edge hover:text-flow-edge focus-visible:outline-2 focus-visible:outline-focus ${className}`}
    >
      +
    </button>
  );
}

/** Name, subtitle and a short summary of the settings of a node. */
function useNodeText(node: WorkflowNode): {
  title: string;
  subtitle: string;
  summary: string;
} {
  const { t } = useTranslation();
  const { catalog } = useEditor();
  if (node.type === 'condition') {
    const operator = catalog.conditionOperators.find(
      (o) => o.id === node.operator,
    );
    return {
      title: t('workflows.node.condition'),
      subtitle: operator?.name ?? '',
      summary: '',
    };
  }
  const service = catalog.services.find((s) => s.id === node.service);
  const entry = catalogEntry(node, catalog);
  const summary = Object.keys(entry?.params.properties ?? {})
    .map((key) => node.params[key])
    .filter(
      (value): value is string | number =>
        (typeof value === 'string' && value.trim() !== '') ||
        typeof value === 'number',
    )
    .slice(0, 2)
    .join(' · ');
  return {
    title:
      entry?.name ??
      (node.type === 'trigger'
        ? t('workflows.node.chooseTrigger')
        : t('workflows.node.chooseReaction')),
    subtitle: service?.name ?? t(`workflows.node.${node.type}`),
    summary,
  };
}

/** Right of the header: problems after a save attempt, else whether the node is set up. */
function StatusMark({ id }: { id: string }) {
  const { t } = useTranslation();
  const { issueCounts, readyIds } = useEditor();
  const issues = issueCounts.get(id) ?? 0;
  if (issues > 0) {
    return (
      <span className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-flow-danger text-[0.65rem] font-bold text-flow-node">
        <span aria-hidden="true">{issues}</span>
        <span className="sr-only">
          {t('workflows.node.issues', { count: issues })}
        </span>
      </span>
    );
  }
  if (readyIds.has(id)) {
    return (
      <span className="shrink-0 text-flow-edge">
        <CheckIcon />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="size-4 shrink-0 rounded-full border-2 border-flow-muted/50"
    />
  );
}

/**
 * A trigger, reaction or condition on the canvas: a dark card with its
 * service's icon, its name and service, a handle on the left to link into it
 * and one on the right to link out of it (one per branch for a condition).
 */
export function FlowNodeView({ id, data, selected }: NodeProps<FlowNode>) {
  const { t } = useTranslation();
  const { issueCounts } = useEditor();
  const node = data.node;
  const { title, subtitle, summary } = useNodeText(node);
  const hasIssues = (issueCounts.get(id) ?? 0) > 0;
  const isTrigger = node.type === 'trigger';
  const isCondition = node.type === 'condition';

  return (
    <div
      className={[
        'relative w-56 rounded-lg border bg-flow-node text-flow-text shadow-lg shadow-black/40 transition-[border-color,box-shadow]',
        selected
          ? 'border-flow-selected ring-3 ring-flow-selected/25'
          : hasIssues
            ? 'border-flow-danger/70'
            : 'border-flow-border hover:border-flow-muted/60',
      ].join(' ')}
    >
      <div className="flex items-center gap-3 px-3 py-2.5">
        <NodeTile node={node} />
        <div className="min-w-0 flex-1 text-left">
          <p className="truncate text-sm leading-tight font-semibold">
            {title}
          </p>
          <p className="truncate text-xs leading-tight text-flow-muted">
            {subtitle}
          </p>
        </div>
        <StatusMark id={id} />
      </div>

      {summary && (
        <div className="px-3 pb-2.5">
          <p className="truncate rounded-md bg-flow px-2 py-1 font-mono text-xs text-flow-muted">
            {summary}
          </p>
        </div>
      )}

      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Left}
          className={handleClass}
          style={{ top: HEADER_CENTER }}
        />
      )}

      {isCondition ? (
        <div className="border-t border-flow-border py-1">
          {(['then', 'else'] as const).map((branch) => (
            <div
              key={branch}
              className="relative flex h-7 items-center justify-end px-3 text-xs font-medium"
            >
              {t(`workflows.node.${branch}`)}
              <Handle
                id={branch}
                type="source"
                position={Position.Right}
                className={handleClass}
              />
              <AppendButton
                nodeId={id}
                branch={branch}
                label={t('workflows.node.appendBranch', {
                  name: title,
                  branch: t(`workflows.node.${branch}`),
                })}
                className="top-1/2 -right-9"
              />
            </div>
          ))}
        </div>
      ) : (
        <>
          <Handle
            type="source"
            position={Position.Right}
            className={handleClass}
            style={{ top: HEADER_CENTER }}
          />
          <AppendButton
            nodeId={id}
            label={t('workflows.node.append', { name: title })}
            className="top-[26px] -right-9"
          />
        </>
      )}
    </div>
  );
}
