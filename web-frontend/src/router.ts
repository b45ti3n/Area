import { createRouter } from '@tanstack/react-router';
import { auth } from './auth';
import { services } from './services';
import { routeTree } from './routeTree.gen';

export const router = createRouter({
  routeTree,
  context: { auth, services },
  defaultPreload: 'intent',
  scrollRestoration: true,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
