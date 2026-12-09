import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { render } from '@testing-library/react';
import { vi } from 'vitest';
import { AuthError, type AuthService } from '../auth/service';
import { createSession } from '../auth/session';
import { routeTree } from '../routeTree.gen';
import { createFakeAuthService } from './fakeAuthService';
import { createFakeServicesApi, type FakeServicesApi } from './fakeServicesApi';

/**
 * Renders the whole app at `path`, with its own router and session.
 * `loggedIn` decides whether the refresh cookie "exists"; `service` replaces
 * any AuthService method, `services` any ServicesApi method.
 */
export function renderApp(
  path: string,
  {
    loggedIn = false,
    service = {},
    services: servicesOverrides = {},
  }: {
    loggedIn?: boolean;
    service?: Partial<AuthService>;
    services?: Partial<FakeServicesApi>;
  } = {},
) {
  const fake = createFakeAuthService(
    loggedIn
      ? {}
      : {
          refresh: vi.fn<AuthService['refresh']>(() =>
            Promise.reject(new AuthError('invalid_refresh_token')),
          ),
        },
  );
  Object.assign(fake, service);
  const auth = createSession(fake);
  const services = createFakeServicesApi(servicesOverrides);

  const router = createRouter({
    routeTree,
    context: { auth, services },
    history: createMemoryHistory({ initialEntries: [path] }),
  });

  return {
    auth,
    service: fake,
    services,
    router,
    ...render(<RouterProvider router={router} />),
  };
}
