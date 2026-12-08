import { createRouter } from '@tanstack/react-router';
import { auth } from './auth';
import { routeTree } from './routeTree.gen';

export const router = createRouter({
  routeTree,
  context: { auth },
  defaultPreload: 'intent',
  scrollRestoration: true,
});

// Makes <Link to>, navigate() and route params type-checked across the app.
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
