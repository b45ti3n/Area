import { ConnectorRegistry } from './connector.registry.js';

describe('ConnectorRegistry', () => {
  const registry = new ConnectorRegistry();

  it('finds the Discord connector by its service id', () => {
    expect(registry.get('discord').serviceId).toBe('discord');
  });

  it('returns the handler of a reaction', () => {
    expect(registry.getReaction('discord', 'send_message')).toBeTypeOf(
      'function',
    );
  });

  it('fails on an unknown service or reaction', () => {
    expect(() => registry.get('unknown')).toThrow(
      'No connector for the service unknown',
    );
    expect(() => registry.getReaction('discord', 'unknown')).toThrow(
      'The service discord has no reaction unknown',
    );
  });

  it('returns the poller of a polled action', () => {
    expect(registry.getPoller('timer', 'schedule')).toBeTypeOf('function');
    expect(() => registry.getPoller('discord', 'send_message')).toThrow(
      'The service discord has no polled action send_message',
    );
  });

  it('lists the polled actions', () => {
    expect(registry.polledActions()).toEqual([
      ['timer', 'schedule'],
      ['timer', 'every_n_minutes'],
    ]);
  });
});
