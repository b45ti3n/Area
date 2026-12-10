import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { catalogEntry, type FlowNode } from '../../workflows/graph';
import type { Branch, WorkflowNode } from '../../workflows';
import { HookIcon } from '../Logo';
import { useEditor } from './editorContext';

const sourceHandleClass =
  '!size-3.5 !border-2 !border-canvas !bg-accent hover:!scale-125 transition-transform';

/** The hook other nodes link into, on the left of every node but the trigger. */
function HookHandle() {
  return (
    <Handle
      type="target"
      position={Position.Left}
      className="!-left-5 !flex !h-8 !w-6 !items-center !justify-center !rounded-none !border-0 !bg-transparent"
    >
      <HookIcon className="pointer-events-none h-8 w-auto -rotate-90 text-on-canvas" />
    </Handle>
  );
}

/** n8n-style "+" after a free output: adds a reaction there. */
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
      className={`nodrag nopan absolute flex size-6 items-center justify-center rounded-md border border-on-canvas-muted bg-canvas text-sm leading-none text-on-canvas outline-none hover:border-on-canvas hover:bg-on-canvas hover:text-canvas focus-visible:outline-2 focus-visible:outline-focus ${className}`}
    >
      +
    </button>
  );
}

/** Name and subtitle of a node, from the catalogue. */
function useNodeText(node: WorkflowNode): {
  title: string;
  subtitle: string;
  glyph: ReactNode;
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
      glyph: 'if',
    };
  }
  const service = catalog.services.find((s) => s.id === node.service);
  const entry = catalogEntry(node, catalog);
  return {
    title:
      entry?.name ??
      (node.type === 'trigger'
        ? t('workflows.node.chooseTrigger')
        : t('workflows.node.chooseReaction')),
    subtitle: service?.name ?? '',
    glyph: service ? service.name.charAt(0) : '?',
  };
}

/**
 * A trigger, reaction or condition on the canvas: a turquoise tile with its
 * service's initial, its name below, a hook on the left to link into it and
 * a dot on the right to link out of it (one per branch for a condition).
 */
export function FlowNodeView({ id, data, selected }: NodeProps<FlowNode>) {
  const { t } = useTranslation();
  const { issueCounts } = useEditor();
  const node = data.node;
  const { title, subtitle, glyph } = useNodeText(node);
  const issues = issueCounts.get(id) ?? 0;
  const isTrigger = node.type === 'trigger';
  const isCondition = node.type === 'condition';

  return (
    <div className="flex w-24 flex-col items-center gap-1.5 text-center">
      <div
        className={[
          'relative flex size-20 items-center justify-center text-3xl font-semibold shadow-md transition-[outline]',
          isCondition
            ? 'bg-angel text-sea-bottom'
            : 'bg-turquoise text-sea-bottom',
          isTrigger ? 'rounded-l-[2.5rem] rounded-r-xl' : 'rounded-xl',
          selected ? 'outline-3 outline-offset-3 outline-on-canvas' : '',
          issues > 0 ? 'ring-3 ring-danger' : '',
        ].join(' ')}
      >
        <span
          aria-hidden="true"
          className={isCondition ? 'font-mono text-2xl italic' : ''}
        >
          {glyph}
        </span>
        {isTrigger && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 left-3 text-sm text-accent"
          >
            ⚡
          </span>
        )}
        {issues > 0 && (
          <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-danger text-xs font-bold text-danger-contrast">
            <span aria-hidden="true">{issues}</span>
            <span className="sr-only">
              {t('workflows.node.issues', { count: issues })}
            </span>
          </span>
        )}

        {!isTrigger && <HookHandle />}

        {isCondition ? (
          <>
            {(['then', 'else'] as const).map((branch) => (
              <div
                key={branch}
                className="absolute right-0 flex items-center"
                style={{ top: branch === 'then' ? '30%' : '70%' }}
              >
                <Handle
                  id={branch}
                  type="source"
                  position={Position.Right}
                  className={`${sourceHandleClass} ${branch === 'then' ? '!bg-success' : '!bg-danger'}`}
                />
                <span className="pointer-events-none absolute left-4 -translate-y-1/2 text-[0.65rem] font-semibold whitespace-nowrap text-on-canvas">
                  {t(`workflows.node.${branch}`)}
                </span>
                <AppendButton
                  nodeId={id}
                  branch={branch}
                  label={t('workflows.node.appendBranch', {
                    name: title,
                    branch: t(`workflows.node.${branch}`),
                  })}
                  className="left-14 -translate-y-1/2"
                />
              </div>
            ))}
          </>
        ) : (
          <>
            <Handle
              type="source"
              position={Position.Right}
              className={sourceHandleClass}
            />
            <AppendButton
              nodeId={id}
              label={t('workflows.node.append', { name: title })}
              className="top-1/2 -right-12 -translate-y-1/2"
            />
          </>
        )}
      </div>
      <p className="w-36 text-sm leading-tight font-medium text-on-canvas">
        {title}
      </p>
      {subtitle && (
        <p className="-mt-1 w-36 text-xs leading-tight text-on-canvas-muted">
          {subtitle}
        </p>
      )}
    </div>
  );
}
