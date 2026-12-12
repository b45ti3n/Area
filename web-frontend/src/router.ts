import { createRouter } from '@tanstack/react-router';
import { auth } from './auth';
import { services } from './services';
import { workflows } from './workflows';
import { routeTree } from './routeTree.gen';

export const router = createRouter({
  routeTree,
  context: { auth, services, workflows },
  defaultPreload: 'intent',
  scrollRestoration: true,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
  interface StaticDataRouteOption {
    /** The page fills the whole content area, without the centered column. */
    fullBleed?: boolean;
  }
}
