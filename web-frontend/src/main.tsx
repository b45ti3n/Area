import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import i18n from './i18n';
import { api } from './api/client';
import { createErrorMiddleware } from './api/errors';
import { auth } from './auth';
import { toastQueue } from './components/ui/toastQueue';
import { router } from './router';
import { initTheme } from './theme';

initTheme();

// Global API error handling. Wired here, not in client.ts, so the API client
// does not import the router (the routes will import the client).
api.use(
  createErrorMiddleware({
    onUnauthorized() {
      const { pathname, href } = router.state.location;
      // On /login a 401 means "wrong password": the form shows that itself.
      if (pathname === '/login') return;
      auth.logout();
      toastQueue.add(
        { title: i18n.t('errors.sessionExpired'), tone: 'info' },
        { timeout: 5000 },
      );
      void router.navigate({ to: '/login', search: { redirect: href } });
    },
    onError(response) {
      const title = response
        ? i18n.t('errors.generic')
        : i18n.t('errors.network');
      toastQueue.add({ title, tone: 'error' }, { timeout: 5000 });
    },
  }),
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
