import { ConnectorRegistry } from '@app/connectors';
import { CONDITION_OPERATORS } from '@app/engine';
import { createDefinitionValidator } from '../workflows/workflow-validator.js';
import { CATALOG } from './catalog.data.js';

/**
 * The catalogue says what a service offers, the connectors do it. Whatever one has, the
 * other must have too: a workflow that can be saved must be able to run.
 */
describe('catalogue and connectors', () => {
  const connectors = new ConnectorRegistry().list();

  const offered = (kind: 'actions' | 'reactions') =>
    CATALOG.services
      .flatMap((service) =>
        service[kind].map((entry) => `${service.id}.${entry.id}`),
      )
      .sort();

  it('runs every REAction of the catalogue, and nothing else', () => {
    const handled = connectors
      .flatMap((c) =>
        Object.keys(c.reactions).map((id) => `${c.serviceId}.${id}`),
      )
      .sort();
    expect(handled).toEqual(offered('reactions'));
  });

  it('detects every polled Action of the catalogue, and nothing else', () => {
    const polled = connectors
      .flatMap((c) =>
        Object.keys(c.actions ?? {}).map((id) => `${c.serviceId}.${id}`),
      )
      .sort();
    const pollingActions = CATALOG.services
      .flatMap((service) =>
        service.actions
          .filter((action) => action.detection === 'polling')
          .map((action) => `${service.id}.${action.id}`),
      )
      .sort();
    expect(pollingActions).toEqual(offered('actions'));
    expect(polled).toEqual(pollingActions);
  });

  it('has a connector for every service, and a service for every connector', () => {
    expect(connectors.map((c) => c.serviceId).sort()).toEqual(
      CATALOG.services.map((s) => s.id).sort(),
    );
  });

  it('connects with OAuth exactly the services the catalogue says, at the same provider', () => {
    const fromCatalogue = CATALOG.services
      .map(
        (s) => `${s.id}:${s.auth.type === 'oauth2' ? s.auth.provider : 'none'}`,
      )
      .sort();
    const fromConnectors = connectors
      .map((c) => `${c.serviceId}:${c.auth?.provider ?? 'none'}`)
      .sort();
    expect(fromConnectors).toEqual(fromCatalogue);
  });

  it('evaluates every condition operator of the catalogue, and nothing else', () => {
    expect([...CONDITION_OPERATORS].sort()).toEqual(
      CATALOG.conditionOperators.map((o) => o.id).sort(),
    );
  });

  describe('a workflow built from it', () => {
    const validate = createDefinitionValidator(CATALOG);
    const definition = (triggerParams: object) => ({
      nodes: [
        {
          id: 'trigger',
          type: 'trigger',
          service: 'timer',
          action: 'schedule',
          params: triggerParams,
        },
        {
          id: 'sent',
          type: 'reaction',
          service: 'discord',
          reaction: 'send_message',
          params: {
            webhookUrl: 'https://discord.com/api/webhooks/1/abc',
            content:
              'Good morning, it is {{ trigger.weekday }} {{ trigger.date }}',
          },
        },
        {
          id: 'cond',
          type: 'condition',
          left: '{{ trigger.weekday }}',
          operator: 'equals',
          right: 'friday',
        },
        {
          id: 'edited',
          type: 'reaction',
          service: 'discord',
          reaction: 'edit_message',
          params: {
            webhookUrl: 'https://discord.com/api/webhooks/1/abc',
            messageId: '{{ sent.messageId }}',
            content: 'Weekend soon!',
          },
        },
      ],
      edges: [
        { from: 'trigger', to: 'sent' },
        { from: 'sent', to: 'cond' },
        { from: 'cond', to: 'edited', branch: 'then' },
      ],
    });
    const weekdays8am = {
      days: ['monday', 'friday'],
      time: '08:00',
      timezone: 'Europe/Paris',
    };

    it('is valid with a schedule trigger and both Discord reactions', () => {
      expect(validate(definition(weekdays8am))).toMatchObject({ valid: true });
    });

    it('refuses a time zone, a time or days that the schedule does not know', () => {
      for (const params of [
        { ...weekdays8am, timezone: 'Mars/Olympus' },
        { ...weekdays8am, time: '25:00' },
        { ...weekdays8am, days: [] },
        { ...weekdays8am, days: ['monday', 'monday'] },
      ]) {
        const check = validate(definition(params));
        expect(check.valid).toBe(false);
      }
    });

    it('is valid with both Gmail reactions, the reply answering the sent email', () => {
      const mail = {
        nodes: [
          {
            id: 'trigger',
            type: 'trigger',
            service: 'timer',
            action: 'schedule',
            params: weekdays8am,
          },
          {
            id: 'sent',
            type: 'reaction',
            service: 'gmail',
            reaction: 'send_email',
            params: {
              to: 'team@example.com',
              subject: 'Report of {{ trigger.date }}',
              body: 'Good morning',
            },
          },
          {
            id: 'reply',
            type: 'reaction',
            service: 'gmail',
            reaction: 'reply_to_email',
            params: {
              messageId: '{{ sent.messageId }}',
              body: 'Thread {{ sent.threadId }}',
            },
          },
        ],
        edges: [
          { from: 'trigger', to: 'sent' },
          { from: 'sent', to: 'reply' },
        ],
      };
      expect(validate(mail)).toMatchObject({ valid: true });
    });
  });
});
