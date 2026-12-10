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
 * One service of the catalogue with the user's state for it, and the buttons
 * to connect, reconnect or disconnect it (OAuth 2.0 services), or to add or
 * remove it (services without an account).
 *
 * @param service The service, from the catalogue.
 * @param state The user's state for it; null when the server can't tell yet,
 * in which case only Connect is offered.
 * @param api The services API to call.
 * @param onChanged Called after a change, to reload the states.
 */
export function ServiceCard({
  service,
  state,
  api,
  onChanged,
}: {
  service: ServiceDefinition;
  state: ServiceState | null;
  api: ServicesApi;
  onChanged: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const errorMessage = useServicesErrorMessage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = `service-${service.id}`;
  const usesAccount = service.auth.type === 'oauth2';
  const connection = state?.connection ?? null;

  const act = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (caught) {
      setError(errorMessage(caught, service.name));
      setBusy(false);
    }
  };

  const change = (action: () => Promise<void>) =>
    act(async () => {
      await action();
      await onChanged();
      setBusy(false);
    });

  const connect = () =>
    act(async () => {
      window.location.assign(await api.authorizeConnection(service.id));
    });

  let badge: Badge | null = null;
  if (state && usesAccount) {
    if (connection?.status === 'active') {
      badge = {
        label: t('services.status.connectedAs', {
          account: connection.accountLabel,
        }),
        tone: 'success',
      };
    } else if (connection?.status === 'needs_reauth') {
      badge = { label: t('services.status.needsReauth'), tone: 'danger' };
    } else {
      badge = { label: t('services.status.notConnected'), tone: 'muted' };
    }
  } else if (state) {
    badge = state.subscribed
      ? { label: t('services.status.added'), tone: 'success' }
      : { label: t('services.status.notAdded'), tone: 'muted' };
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

      {badge && (
        <p
          className={`inline-flex w-fit items-center gap-2 rounded-full bg-subtle px-2.5 py-0.5 text-xs font-medium ${badgeTone[badge.tone]}`}
        >
          <span aria-hidden="true" className="size-2 rounded-full bg-current" />
          {badge.label}
        </p>
      )}

      {error && <FormAlert>{error}</FormAlert>}

      {!state && usesAccount && (
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <Button isDisabled={busy} onPress={connect}>
            {t('services.connect', { service: service.name })}
          </Button>
        </div>
      )}

      {state && (
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          {usesAccount && connection?.status !== 'active' && (
            <Button isDisabled={busy} onPress={connect}>
              {connection
                ? t('services.reconnect', { service: service.name })
                : t('services.connect', { service: service.name })}
            </Button>
          )}
          {usesAccount && connection && (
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
                      {t('services.disconnectBody', {
                        service: service.name,
                        account: connection.accountLabel,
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
                          void change(() => api.disconnect(service.id));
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
          {!usesAccount && !state.subscribed && (
            <Button
              isDisabled={busy}
              onPress={() => change(() => api.subscribe(service.id))}
            >
              {t('services.add', { service: service.name })}
            </Button>
          )}
          {!usesAccount && state.subscribed && (
            <Button
              variant="secondary"
              isDisabled={busy}
              onPress={() => change(() => api.unsubscribe(service.id))}
            >
              {t('services.remove', { service: service.name })}
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
