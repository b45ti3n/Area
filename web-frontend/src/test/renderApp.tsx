import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { render } from '@testing-library/react';
import { createAuth } from '../auth';
import { routeTree } from '../routeTree.gen';

/** Renders the whole app at `path`, with its own router and session. */
export function renderApp(path: string, { loggedIn = false } = {}) {
  const auth = createAuth(sessionStorage);
  if (loggedIn) void auth.login('test-user', 'secret');

  const router = createRouter({
    routeTree,
    context: { auth },
    history: createMemoryHistory({ initialEntries: [path] }),
  });

  return { auth, router, ...render(<RouterProvider router={router} />) };
}
