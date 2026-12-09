import {
  createFileRoute,
  useNavigate,
  useRouter,
  type ErrorComponentProps,
} from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FormAlert } from '../../components/FormAlert';
import { ServiceCard } from '../../components/ServiceCard';
import { Button } from '../../components/ui/Button';
import i18n from '../../i18n';
import { servicesErrorCode } from '../../services';

const CALLBACK_ERRORS = [
  'access_denied',
  'flow_expired',
  'missing_scopes',
  'provider_error',
] as const;

interface ServicesSearch {
  service?: string;
  status?: 'connected';
  error?: string;
}

export const Route = createFileRoute('/_authenticated/services')({
  validateSearch: (search: Record<string, unknown>): ServicesSearch => ({
    service: typeof search.service === 'string' ? search.service : undefined,
    status: search.status === 'connected' ? 'connected' : undefined,
    error: typeof search.error === 'string' ? search.error : undefined,
  }),
  loader: async ({ context }) => {
    const [catalog, states] = await Promise.all([
      context.services.catalog(i18n.resolvedLanguage ?? 'en'),
      context.services.states().catch((caught: unknown) => {
        if (servicesErrorCode(caught) === 'not_connected') return null;
        throw caught;
      }),
    ]);
    return { catalog, states };
  },
  component: ServicesPage,
  errorComponent: ServicesLoadError,
});

/**
 * The service catalogue with the user's connections. The server sends the
 * browser back here after a connection, with `?service=…&status=connected`
 * or `?service=…&error=<code>` (docs/api.md, connection callback).
 */
function ServicesPage() {
  const { t } = useTranslation();
  const { catalog, states } = Route.useLoaderData();
  const { services } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();
  useReloadOnLanguageChange();

  const nameOf = (id: string) =>
    catalog.services.find((service) => service.id === id)?.name ?? id;
  const callbackError = (code: string) =>
    (CALLBACK_ERRORS as readonly string[]).includes(code)
      ? t(`services.callback.${code as (typeof CALLBACK_ERRORS)[number]}`, {
          service: nameOf(search.service ?? ''),
        })
      : t('services.callback.unknown', {
          service: nameOf(search.service ?? ''),
        });
  const dismiss = () => void navigate({ to: '/services', search: {} });

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">{t('services.title')}</h1>
      <p className="mb-6 text-on-canvas-muted">{t('services.intro')}</p>

      {search.service && (search.status || search.error) && (
        <div className="mb-6 flex items-start gap-2 rounded-md bg-surface p-3 text-text [&>div]:mb-0 [&>div]:flex-1">
          {search.status === 'connected' ? (
            <FormAlert tone="success">
              {t('services.callback.connected', {
                service: nameOf(search.service),
              })}
            </FormAlert>
          ) : (
            <FormAlert>{callbackError(search.error ?? '')}</FormAlert>
          )}
          <Button variant="ghost" onPress={dismiss}>
            {t('services.dismiss')}
          </Button>
        </div>
      )}

      {states === null && (
        <div className="mb-6 rounded-md bg-surface p-3 text-text [&>div]:mb-0">
          <FormAlert tone="info">{t('services.statesUnavailable')}</FormAlert>
        </div>
      )}

      {catalog.services.length === 0 ? (
        <p className="text-on-canvas-muted">{t('services.empty')}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {catalog.services.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              state={
                states === null
                  ? null
                  : (states.find((state) => state.id === service.id) ?? {
                      id: service.id,
                      subscribed: false,
                      connection: null,
                    })
              }
              api={services}
              onChanged={() => router.invalidate()}
            />
          ))}
        </div>
      )}
    </>
  );
}

/** Reloads the catalogue when the user picks another language. */
function useReloadOnLanguageChange() {
  const { i18n: current } = useTranslation();
  const router = useRouter();
  const language = useRef(current.resolvedLanguage);
  useEffect(() => {
    if (language.current === current.resolvedLanguage) return;
    language.current = current.resolvedLanguage;
    void router.invalidate();
  }, [current.resolvedLanguage, router]);
}

/**
 * Shown when the catalogue can't be loaded, with a button to try again.
 *
 * @param error What the loader threw.
 */
function ServicesLoadError({ error }: ErrorComponentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">{t('services.title')}</h1>
      <div className="max-w-xl rounded-md bg-surface p-4 text-text">
        <FormAlert>
          {servicesErrorCode(error) === 'network'
            ? t('services.errors.network')
            : t('services.loadFailed')}
        </FormAlert>
        <Button onPress={() => void router.invalidate()}>
          {t('services.retry')}
        </Button>
      </div>
    </>
  );
}
