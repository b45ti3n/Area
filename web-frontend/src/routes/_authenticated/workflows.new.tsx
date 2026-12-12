import { createFileRoute } from '@tanstack/react-router';
import { WorkflowEditor } from '../../components/workflows/WorkflowEditor';
import i18n from '../../i18n';

export const Route = createFileRoute('/_authenticated/workflows/new')({
  staticData: { fullBleed: true },
  loader: ({ context }) =>
    context.services.catalog(i18n.resolvedLanguage ?? 'en'),
  component: NewWorkflowPage,
});

/** The builder on a workflow that isn't saved yet: just a trigger to set up. */
function NewWorkflowPage() {
  const catalog = Route.useLoaderData();
  const { workflows } = Route.useRouteContext();
  return <WorkflowEditor catalog={catalog} api={workflows} />;
}
