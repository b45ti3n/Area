import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Switch } from 'react-aria-components';
import type { Catalog } from '../../services';
import type { WorkflowsApi, WorkflowSummary } from '../../workflows';
import { useWorkflowsErrorMessage } from '../../workflows/useWorkflowMessages';
import { FormAlert } from '../FormAlert';

const runTone = {
  never: 'text-muted',
  queued: 'text-muted',
  running: 'text-primary',
  succeeded: 'text-success',
  failed: 'text-danger',
} as const;

/**
 * One workflow of the list: a tile that opens the builder, with a switch to
 * enable or disable it.
 *
 * @param workflow The workflow, from `GET /workflows`.
 * @param catalog For the names of its services and trigger.
 * @param api The workflows API to call.
 * @param onChanged Called after a change, to reload the list.
 */
export function WorkflowCard({
  workflow,
  catalog,
  api,
  onChanged,
}: {
  workflow: WorkflowSummary;
  catalog: Catalog;
  api: WorkflowsApi;
  onChanged: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const serviceName = (id: string) =>
    catalog.services.find((s) => s.id === id)?.name ?? id;
  const errorMessage = useWorkflowsErrorMessage(serviceName);
  const [enabled, setEnabled] = useState(workflow.enabled);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const triggerService = catalog.services.find(
    (s) => s.id === workflow.trigger.service,
  );
  const triggerName =
    triggerService?.actions.find((a) => a.id === workflow.trigger.action)
      ?.name ?? workflow.trigger.action;
  const run = workflow.lastRun?.status ?? 'never';
  const titleId = `workflow-${workflow.id}`;

  const toggle = async (next: boolean) => {
    setBusy(true);
    setError(null);
    setEnabled(next);
    try {
      await api.setEnabled(workflow.id, next);
      await onChanged();
    } catch (caught) {
      setEnabled(!next);
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article
      aria-labelledby={titleId}
      className="group relative flex min-h-48 flex-col gap-3 rounded-lg bg-surface p-5 text-text shadow-sm transition-colors has-[a:hover]:bg-accent has-[a:hover]:text-accent-text"
    >
      <h2 id={titleId} className="pr-16 text-lg font-medium">
        <Link
          to="/workflows/$workflowId"
          params={{ workflowId: workflow.id }}
          className="rounded-sm outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus"
        >
          {workflow.name}
        </Link>
      </h2>

      <p className="text-sm">
        <span className="font-medium">
          {triggerService?.name ?? workflow.trigger.service}
        </span>
        {' · '}
        {triggerName}
      </p>

      <ul
        className="flex flex-wrap gap-1.5"
        aria-label={t('workflows.reactionsCount', {
          count: workflow.services.length,
        })}
      >
        {workflow.services.map((id) => (
          <li
            key={id}
            className="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-medium text-text"
          >
            {serviceName(id)}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-1 text-xs">
        <p className={`flex items-center gap-2 ${runTone[run]}`}>
          <span aria-hidden="true" className="size-2 rounded-full bg-current" />
          {t(`workflows.lastRun.${run}`)}
        </p>
        {workflow.blockedBy.length > 0 && (
          <p className="text-danger">
            {t('workflows.blocked', {
              services: workflow.blockedBy.map(serviceName).join(', '),
            })}
          </p>
        )}
      </div>

      {error && <FormAlert>{error}</FormAlert>}

      {/* Above the card's link, so it stays clickable. */}
      <Switch
        isSelected={enabled}
        isDisabled={busy}
        onChange={(next) => void toggle(next)}
        aria-label={t('workflows.enabledLabel', { name: workflow.name })}
        className="group/switch absolute top-5 right-5 z-10 flex items-center outline-none data-[disabled]:opacity-50"
      >
        <span className="flex h-6 w-11 items-center rounded-full border border-border bg-subtle p-0.5 transition-colors group-data-[focus-visible]/switch:outline-2 group-data-[focus-visible]/switch:outline-offset-2 group-data-[focus-visible]/switch:outline-focus group-data-[selected]/switch:border-success group-data-[selected]/switch:bg-success">
          <span className="size-4.5 rounded-full bg-surface shadow transition-transform group-data-[selected]/switch:translate-x-5" />
        </span>
      </Switch>
    </article>
  );
}
