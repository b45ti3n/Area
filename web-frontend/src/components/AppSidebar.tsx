import { Link, useNavigate, useRouteContext } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogTrigger,
  Modal,
  ModalOverlay,
} from 'react-aria-components';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';
import { ThemeSwitcher } from './ThemeSwitcher';
import { Button } from './ui/Button';

const navLinkClass =
  'block rounded-md border-l-4 border-transparent px-3 py-2 text-sm font-medium text-muted outline-none ' +
  'hover:bg-subtle hover:text-text focus-visible:outline-2 focus-visible:outline-focus';
const activeNavLinkClass = '!border-primary bg-sidebar-active !text-text';

/** Logo, main nav and account controls. Shared by the desktop sidebar and the mobile drawer. */
function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const { auth } = useRouteContext({ from: '__root__' });
  const navigate = useNavigate();

  const logout = async () => {
    onNavigate?.();
    await auth.logout();
    void navigate({ to: '/login' });
  };

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link
        to="/"
        onClick={onNavigate}
        className="rounded-md text-xl text-text outline-none focus-visible:outline-2 focus-visible:outline-focus"
      >
        <Logo />
      </Link>

      <nav aria-label={t('nav.label')} className="flex flex-col gap-1">
        <Link
          to="/workflows"
          onClick={onNavigate}
          className={navLinkClass}
          activeProps={{ className: activeNavLinkClass }}
        >
          {t('nav.workflows')}
        </Link>
        <Link
          to="/services"
          onClick={onNavigate}
          className={navLinkClass}
          activeProps={{ className: activeNavLinkClass }}
        >
          {t('nav.services')}
        </Link>
      </nav>

      <div className="mt-auto flex flex-col gap-2">
        <LanguageSwitcher />
        <ThemeSwitcher />
        <Button variant="secondary" onPress={logout}>
          {t('auth.logout')}
        </Button>
      </div>
    </div>
  );
}

/**
 * Navigation of the app shell: a sidebar on wide screens, a top bar with a
 * menu button that opens the same content in a drawer on small screens.
 */
export function AppSidebar() {
  const { t } = useTranslation();

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-border/40 bg-sidebar md:block">
        <SidebarContent />
      </aside>

      <div className="flex items-center justify-between border-b border-border/40 bg-sidebar px-4 py-2 md:hidden">
        <Link
          to="/"
          className="rounded-md text-lg text-text outline-none focus-visible:outline-2 focus-visible:outline-focus"
        >
          <Logo />
        </Link>
        <DialogTrigger>
          <Button variant="ghost" aria-label={t('nav.openMenu')}>
            <span aria-hidden="true" className="text-xl leading-none">
              ☰
            </span>
          </Button>
          <ModalOverlay
            isDismissable
            className="fixed inset-0 z-40 bg-black/40"
          >
            <Modal className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-sidebar shadow-xl">
              <Dialog
                aria-label={t('nav.label')}
                className="h-full outline-none"
              >
                {({ close }) => (
                  <div className="relative h-full">
                    <Button
                      variant="ghost"
                      aria-label={t('nav.closeMenu')}
                      onPress={close}
                      className="absolute top-3 right-3"
                    >
                      <span aria-hidden="true">✕</span>
                    </Button>
                    <SidebarContent onNavigate={close} />
                  </div>
                )}
              </Dialog>
            </Modal>
          </ModalOverlay>
        </DialogTrigger>
      </div>
    </>
  );
}
