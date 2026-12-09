import { vi } from 'vitest';
import type { ServicesApi } from '../services/api';
import type { Catalog, ServiceState } from '../services/types';

export type FakeServicesApi = {
  [K in keyof ServicesApi]: ReturnType<typeof vi.fn<ServicesApi[K]>>;
};

export const testCatalog: Catalog = {
  version: '1.0.0',
  services: [
    {
      id: 'gmail',
      name: 'Gmail',
      description: "Google's email service.",
      auth: { type: 'oauth2', provider: 'google' },
      actions: [
        {
          id: 'new_email',
          name: 'New email',
          description: 'An email arrives.',
        },
      ],
      reactions: [
        { id: 'send_email', name: 'Send an email', description: 'Sends one.' },
      ],
    },
    {
      id: 'timer',
      name: 'Timer',
      description: 'Time-based triggers.',
      auth: { type: 'none' },
      actions: [{ id: 'every_day', name: 'Every day', description: 'Daily.' }],
      reactions: [],
    },
  ],
};

export const notSubscribed: ServiceState[] = [
  { id: 'gmail', subscribed: false, connection: null },
  { id: 'timer', subscribed: false, connection: null },
];

/**
 * A ServicesApi for tests: the catalogue above, nothing connected, every call
 * succeeds unless overridden, and every method is a spy.
 *
 * @param overrides Methods to replace.
 */
export function createFakeServicesApi(
  overrides: Partial<FakeServicesApi> = {},
): FakeServicesApi {
  return {
    catalog: vi.fn<ServicesApi['catalog']>(() => Promise.resolve(testCatalog)),
    states: vi.fn<ServicesApi['states']>(() => Promise.resolve(notSubscribed)),
    subscribe: vi.fn<ServicesApi['subscribe']>(() => Promise.resolve()),
    unsubscribe: vi.fn<ServicesApi['unsubscribe']>(() => Promise.resolve()),
    authorizeConnection: vi.fn<ServicesApi['authorizeConnection']>(() =>
      Promise.resolve('https://accounts.example/connect'),
    ),
    disconnect: vi.fn<ServicesApi['disconnect']>(() => Promise.resolve()),
    ...overrides,
  };
}
