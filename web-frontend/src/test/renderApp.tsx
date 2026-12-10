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
import {
  createFakeWorkflowsApi,
  type FakeWorkflowsApi,
} from './fakeWorkflowsApi';

/**
 * Renders the whole app at `path`, with its own router and session.
 * `loggedIn` decides whether the refresh cookie "exists"; `service` replaces
 * any AuthService method, `services` any ServicesApi method, `workflows` any
 * WorkflowsApi method.
 */
export function renderApp(
  path: string,
  {
    loggedIn = false,
    service = {},
    services: servicesOverrides = {},
    workflows: workflowsOverrides = {},
  }: {
    loggedIn?: boolean;
    service?: Partial<AuthService>;
    services?: Partial<FakeServicesApi>;
    workflows?: Partial<FakeWorkflowsApi>;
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
  const workflows = createFakeWorkflowsApi(workflowsOverrides);

  const router = createRouter({
    routeTree,
    context: { auth, services, workflows },
    history: createMemoryHistory({ initialEntries: [path] }),
  });

  return {
    auth,
    service: fake,
    services,
    workflows,
    router,
    ...render(<RouterProvider router={router} />),
  };
}
