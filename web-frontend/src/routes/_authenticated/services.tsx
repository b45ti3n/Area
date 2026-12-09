import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

// Placeholder: the service catalogue is built in #84.
export const Route = createFileRoute('/_authenticated/services')({
  component: ServicesPage,
});

function ServicesPage() {
  const { t } = useTranslation();
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">
        {t('pages.services.title')}
      </h1>
      <p className="text-on-canvas-muted">{t('pages.services.empty')}</p>
    </>
  );
}
