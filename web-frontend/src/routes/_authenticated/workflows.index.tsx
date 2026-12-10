import {
  createFileRoute,
  Link,
  useRouter,
  type ErrorComponentProps,
} from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { FormAlert } from '../../components/FormAlert';
import { Button } from '../../components/ui/Button';
import { WorkflowCard } from '../../components/workflows/WorkflowCard';
import i18n from '../../i18n';
import { useReloadOnLanguageChange } from '../../i18n/useReloadOnLanguageChange';
import { useWorkflowsErrorMessage } from '../../workflows/useWorkflowMessages';

export const Route = createFileRoute('/_authenticated/workflows/')({
  loader: async ({ context }) => {
    const [catalog, list] = await Promise.all([
      context.services.catalog(i18n.resolvedLanguage ?? 'en'),
      context.workflows.list(),
    ]);
    return { catalog, list };
  },
  component: WorkflowsPage,
  errorComponent: WorkflowsLoadError,
});

/** The user's workflows as tiles. Opening one leads to the builder. */
function WorkflowsPage() {
  const { t } = useTranslation();
  const { catalog, list } = Route.useLoaderData();
  const { workflows } = Route.useRouteContext();
  const router = useRouter();
  useReloadOnLanguageChange();

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">{t('workflows.title')}</h1>
      <p className="mb-6 text-on-canvas-muted">
        {list.length === 0 ? t('workflows.empty') : t('workflows.intro')}
      </p>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {list.map((workflow) => (
          <WorkflowCard
            key={workflow.id}
            workflow={workflow}
            catalog={catalog}
            api={workflows}
            onChanged={() => router.invalidate()}
          />
        ))}
        <Link
          to="/workflows/new"
          className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-on-canvas-muted p-5 text-center text-on-canvas transition-colors outline-none hover:border-on-canvas hover:bg-on-canvas/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span aria-hidden="true" className="text-4xl leading-none">
            +
          </span>
          <span className="text-lg font-medium">{t('workflows.new')}</span>
          <span className="text-sm text-on-canvas-muted">
            {t('workflows.newHint')}
          </span>
        </Link>
      </div>
    </>
  );
}

/**
 * Shown when the list can't be loaded, with a button to try again.
 *
 * @param error What the loader threw.
 */
function WorkflowsLoadError({ error }: ErrorComponentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const errorMessage = useWorkflowsErrorMessage();
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">{t('workflows.title')}</h1>
      <div className="max-w-xl rounded-md bg-surface p-4 text-text">
        <FormAlert>
          {t('workflows.loadFailed')} {errorMessage(error)}
        </FormAlert>
        <Button onPress={() => void router.invalidate()}>
          {t('workflows.retry')}
        </Button>
      </div>
    </>
  );
}
