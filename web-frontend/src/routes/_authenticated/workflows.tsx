import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

// Placeholder: the workflow list is built in #86.
export const Route = createFileRoute('/_authenticated/workflows')({
  component: WorkflowsPage,
});

function WorkflowsPage() {
  const { t } = useTranslation();
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">
        {t('pages.workflows.title')}
      </h1>
      <p className="text-on-canvas-muted">{t('pages.workflows.empty')}</p>
    </>
  );
}
