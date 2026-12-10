import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ServiceDefinition, ServicesApi, ServiceState } from '../services';
import { useServicesErrorMessage } from '../services/useServicesErrorMessage';
import { FormAlert } from './FormAlert';
import { Button } from './ui/Button';
import { DialogTrigger, Modal } from './ui/Modal';

type Badge = { label: string; tone: 'success' | 'danger' | 'muted' };

const badgeTone: Record<Badge['tone'], string> = {
  success: 'text-success',
  danger: 'text-danger',
  muted: 'text-muted',
};

/**
 * One service of the catalogue with the user's state for it. An OAuth 2.0
 * service can be connected, reconnected or disconnected; a service without an
 * account is ready to use and has no buttons.
 *
 * @param service The service, from the catalogue.
 * @param state The user's state for it.
 * @param api The services API to call.
 * @param openProvider Opens the provider's consent page at `url`.
 * @param onChanged Called after a change, to reload the states.
 */
export function ServiceCard({
  service,
  state,
  api,
  openProvider,
  onChanged,
}: {
  service: ServiceDefinition;
  state: ServiceState;
  api: ServicesApi;
  openProvider: (url: string) => void;
  onChanged: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const errorMessage = useServicesErrorMessage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = `service-${service.id}`;
  const usesAccount = service.auth.type === 'oauth2';
  const connection = state.connection;
  const isActive = connection?.status === 'active';

  const act = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  };

  const connect = () =>
    act(async () => openProvider(await api.authorizeConnection(service.id)));

  const disconnect = () =>
    act(async () => {
      await api.disconnect(service.id);
      await onChanged();
      setBusy(false);
    });

  let badge: Badge;
  if (!usesAccount) {
    badge = { label: t('services.status.ready'), tone: 'success' };
  } else if (isActive) {
    badge = {
      label: connection.accountLabel
        ? t('services.status.connectedAs', { account: connection.accountLabel })
        : t('services.status.connected'),
      tone: 'success',
    };
  } else if (connection) {
    badge = { label: t('services.status.needsReauth'), tone: 'danger' };
  } else {
    badge = { label: t('services.status.notConnected'), tone: 'muted' };
  }

  return (
    <article
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-lg bg-surface p-5 text-text shadow-sm"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-md bg-subtle text-lg font-semibold text-primary"
        >
          {service.name.charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="font-semibold">
            {service.name}
          </h2>
          <p className="text-sm text-muted">{service.description}</p>
        </div>
      </div>

      <p className="text-xs text-muted">
        {t('services.actions', { count: service.actions.length })}
        {' · '}
        {t('services.reactions', { count: service.reactions.length })}
        {' · '}
        {usesAccount ? t('services.needsAccount') : t('services.noAccount')}
      </p>

      <p
        className={`inline-flex w-fit items-center gap-2 rounded-full bg-subtle px-2.5 py-0.5 text-xs font-medium ${badgeTone[badge.tone]}`}
      >
        <span aria-hidden="true" className="size-2 rounded-full bg-current" />
        {badge.label}
      </p>

      {error && <FormAlert>{error}</FormAlert>}

      {usesAccount && (
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          {!isActive && (
            <Button isDisabled={busy} onPress={connect}>
              {connection
                ? t('services.reconnect', { service: service.name })
                : t('services.connect', { service: service.name })}
            </Button>
          )}
          {connection && (
            <DialogTrigger>
              <Button variant="secondary" isDisabled={busy}>
                {t('services.disconnect', { service: service.name })}
              </Button>
              <Modal
                title={t('services.disconnectTitle', { service: service.name })}
              >
                {({ close }) => (
                  <>
                    <p className="mb-6 text-sm">
                      {connection.accountLabel
                        ? t('services.disconnectBody', {
                            service: service.name,
                            account: connection.accountLabel,
                          })
                        : t('services.disconnectBodyNoAccount', {
                            service: service.name,
                          })}
                    </p>
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" onPress={close}>
                        {t('services.cancel')}
                      </Button>
                      <Button
                        variant="danger"
                        onPress={() => {
                          close();
                          void disconnect();
                        }}
                      >
                        {t('services.confirmDisconnect')}
                      </Button>
                    </div>
                  </>
                )}
              </Modal>
            </DialogTrigger>
          )}
        </div>
      )}
    </article>
  );
}
