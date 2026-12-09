import { createFileRoute, redirect, useRouter } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-aria-components';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Button } from '../components/ui/Button';
import { TextField } from '../components/ui/TextField';
import { safeRedirect } from '../safeRedirect';

interface LoginSearch {
  redirect?: string;
}

// Placeholder login form so the protected routes can be used. #83 replaces
// it with the real login, register and OIDC flows.
export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
  }),
  beforeLoad: ({ context, search }) => {
    if (context.auth.isAuthenticated()) {
      throw redirect({ href: safeRedirect(search.redirect) });
    }
  },
  component: LoginPage,
});

function LoginPage() {
  const { t } = useTranslation();
  const { auth } = Route.useRouteContext();
  const search = Route.useSearch();
  const router = useRouter();
  const [isSubmitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSubmitting(true);
    try {
      await auth.login(
        String(data.get('username')),
        String(data.get('password')),
      );
      router.history.push(safeRedirect(search.redirect));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher className="w-36" />
      </div>
      <div className="w-full max-w-sm rounded-lg border border-border bg-surface p-6 shadow-sm">
        <p className="mb-1 text-sm font-bold tracking-tight text-muted">
          {t('app.name')}
        </p>
        <h1 className="mb-2 text-2xl font-semibold">{t('auth.login.title')}</h1>
        <p className="mb-6 text-sm text-muted">
          {t('auth.login.placeholderNotice')}
        </p>
        <Form onSubmit={onSubmit} className="flex flex-col gap-4">
          <TextField
            name="username"
            label={t('auth.login.username')}
            autoComplete="username"
            isRequired
            errorMessage={t('errors.required')}
          />
          <TextField
            name="password"
            type="password"
            label={t('auth.login.password')}
            autoComplete="current-password"
            isRequired
            errorMessage={t('errors.required')}
          />
          <Button type="submit" isDisabled={isSubmitting}>
            {t('auth.login.submit')}
          </Button>
        </Form>
      </div>
    </main>
  );
}
