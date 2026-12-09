import { Link, useNavigate, useRouteContext } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Button } from './ui/Button';

const navLinkClass =
  'rounded-md px-3 py-2 text-sm font-medium text-muted outline-none hover:text-text focus-visible:outline-2 focus-visible:outline-focus';
const activeNavLinkClass = 'bg-background !text-text';

/** Top bar of the app shell: logo, main nav, language switcher and logout. */
export function AppHeader() {
  const { t } = useTranslation();
  const { auth } = useRouteContext({ from: '__root__' });
  const navigate = useNavigate();

  const logout = () => {
    auth.logout();
    void navigate({ to: '/login' });
  };

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link
          to="/"
          className="text-lg font-bold tracking-tight outline-none focus-visible:outline-2 focus-visible:outline-focus"
        >
          {t('app.name')}
        </Link>

        <nav
          aria-label={t('nav.label')}
          className="flex flex-1 flex-wrap gap-1"
        >
          <Link
            to="/workflows"
            className={navLinkClass}
            activeProps={{ className: activeNavLinkClass }}
          >
            {t('nav.workflows')}
          </Link>
          <Link
            to="/services"
            className={navLinkClass}
            activeProps={{ className: activeNavLinkClass }}
          >
            {t('nav.services')}
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Button variant="secondary" onPress={logout}>
            {t('auth.logout')}
          </Button>
        </div>
      </div>
    </header>
  );
}
