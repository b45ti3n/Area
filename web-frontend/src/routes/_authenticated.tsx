import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { AppSidebar } from '../components/AppSidebar';

/**
 * Layout route for every page that needs a session. Child routes live in
 * src/routes/_authenticated/. Signed-out visitors are sent to /login, with
 * the page they asked for kept in ?redirect= so they come back after login.
 */
export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context, location }) => {
    // After a reload the access token is gone: try the refresh cookie first.
    if (!(await context.auth.restore())) {
      throw redirect({ to: '/login', search: { redirect: location.href } });
    }
  },
  component: AppShell,
});

function AppShell() {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <AppSidebar />
      <main className="on-canvas flex-1 bg-canvas px-4 py-8 text-on-canvas md:px-10">
        <div className="mx-auto w-full max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
