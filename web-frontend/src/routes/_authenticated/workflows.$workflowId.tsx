import {
  createFileRoute,
  Link,
  useRouter,
  type ErrorComponentProps,
} from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { FormAlert } from '../../components/FormAlert';
import { Button } from '../../components/ui/Button';
import { WorkflowEditor } from '../../components/workflows/WorkflowEditor';
import i18n from '../../i18n';
import { workflowsErrorCode } from '../../workflows';
import { useWorkflowsErrorMessage } from '../../workflows/useWorkflowMessages';

export const Route = createFileRoute('/_authenticated/workflows/$workflowId')({
  staticData: { fullBleed: true },
  loader: async ({ context, params }) => {
    const [catalog, workflow] = await Promise.all([
      context.services.catalog(i18n.resolvedLanguage ?? 'en'),
      context.workflows.get(params.workflowId),
    ]);
    return { catalog, workflow };
  },
  component: EditWorkflowPage,
  errorComponent: WorkflowLoadError,
});

/** The builder on a saved workflow. */
function EditWorkflowPage() {
  const { catalog, workflow } = Route.useLoaderData();
  const { workflows } = Route.useRouteContext();
  // A newer version from the server (after a conflict) starts the builder again.
  return (
    <WorkflowEditor
      key={`${workflow.id}:${workflow.version}`}
      catalog={catalog}
      api={workflows}
      workflow={workflow}
    />
  );
}

/**
 * Shown when the workflow can't be loaded: gone, or the server is unreachable.
 *
 * @param error What the loader threw.
 */
function WorkflowLoadError({ error }: ErrorComponentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const errorMessage = useWorkflowsErrorMessage();
  const gone = workflowsErrorCode(error) === 'not_found';
  return (
    <div className="p-4 md:p-10">
      <div className="max-w-xl rounded-md bg-surface p-4 text-text">
        <FormAlert>
          {gone ? errorMessage(error) : t('workflows.editor.loadFailed')}
        </FormAlert>
        <div className="flex gap-2">
          {!gone && (
            <Button onPress={() => void router.invalidate()}>
              {t('workflows.retry')}
            </Button>
          )}
          <Link
            to="/workflows"
            className="inline-flex items-center rounded-md px-4 py-2 text-sm font-medium text-primary underline"
          >
            {t('workflows.editor.back')}
          </Link>
        </div>
      </div>
    </div>
  );
}
