import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { AppHeader } from '../components/AppHeader';

/**
 * Layout route for every page that needs a session. Child routes live in
 * src/routes/_authenticated/. Logged-out visitors are sent to /login, with
 * the page they asked for kept in ?redirect= so they come back after login.
 */
export const Route = createFileRoute('/_authenticated')({
  beforeLoad: ({ context, location }) => {
    if (!context.auth.isAuthenticated()) {
      throw redirect({ to: '/login', search: { redirect: location.href } });
    }
  },
  component: AppShell,
});

function AppShell() {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
