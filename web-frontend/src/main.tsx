import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import i18n from './i18n';
import { api } from './api/client';
import { createAuthMiddleware } from './api/authMiddleware';
import { createErrorMiddleware } from './api/errors';
import { auth } from './auth';
import { toastQueue } from './components/ui/toastQueue';
import { router } from './router';
import { initTheme } from './theme';

initTheme();

// Pages shown before signing in, where a 401 is an answer for the form.
const PUBLIC_PATHS = ['/login', '/register', '/verify-email', '/auth/callback'];

// Global API error handling. Wired here, not in client.ts, so the API client
// does not import the router (the routes will import the client).
// The error middleware is registered first so it sees the final response,
// after the auth middleware has tried a refresh.
api.use(
  createErrorMiddleware({
    onUnauthorized() {
      const { pathname, href } = router.state.location;
      if (PUBLIC_PATHS.includes(pathname)) return;
      void auth.logout();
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
api.use(createAuthMiddleware(auth));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
