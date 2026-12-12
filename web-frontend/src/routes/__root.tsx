import {
  createRootRouteWithContext,
  Link,
  Outlet,
} from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { Session } from '../auth';
import type { ServicesApi } from '../services';
import type { WorkflowsApi } from '../workflows';
import { ToastRegion } from '../components/ui/Toast';

export interface RouterContext {
  auth: Session;
  services: ServicesApi;
  workflows: WorkflowsApi;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFound,
});

function RootLayout() {
  return (
    <>
      <Outlet />
      <ToastRegion />
    </>
  );
}

function NotFound() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="mb-4 text-lg">{t('errors.notFound')}</p>
      <Link to="/" className="text-primary underline">
        {t('errors.backHome')}
      </Link>
    </main>
  );
}
