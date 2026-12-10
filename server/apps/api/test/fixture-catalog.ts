import { CATALOG } from '../src/modules/catalog/catalog.data.js';
import type {
  Catalog,
  ServiceDefinition,
} from '../src/modules/catalog/catalog.types.js';

/**
 * A service that needs an OAuth connection, which the real catalogue doesn't have yet.
 * Only for the API's tests: nothing can run it.
 */
const gmail: ServiceDefinition = {
  id: 'gmail',
  name: 'Gmail',
  description: "Google's email service.",
  auth: { type: 'oauth2', provider: 'google' },
  actions: [
    {
      id: 'new_email',
      name: 'New email received',
      description: 'Starts when an email arrives that matches the filter.',
      detection: 'polling',
      params: {
        type: 'object',
        properties: {
          from: { type: 'string', format: 'email', title: 'From' },
          subjectContains: { type: 'string', title: 'Subject contains' },
        },
        required: [],
      },
      outputs: {
        subject: { type: 'string', description: 'Subject of the email' },
        from: { type: 'string', description: 'Sender address' },
        body: { type: 'string', description: 'Text of the email' },
        receivedAt: {
          type: 'string',
          format: 'date-time',
          description: 'Arrival time',
        },
      },
      example: {
        subject: 'Invoice 42',
        from: 'boss@example.com',
        body: 'Please find the invoice attached.',
        receivedAt: '2026-12-07T08:00:00Z',
      },
    },
  ],
  reactions: [
    {
      id: 'send_email',
      name: 'Send an email',
      description: 'Sends an email from the connected account.',
      params: {
        type: 'object',
        properties: {
          to: { type: 'string', title: 'To' },
          subject: { type: 'string', title: 'Subject' },
          body: { type: 'string', title: 'Body', 'x-multiline': true },
        },
        required: ['to', 'subject', 'body'],
      },
      outputs: {
        messageId: { type: 'string', description: 'Id of the sent email' },
      },
    },
  ],
};

/** The real catalogue, plus `gmail` (OAuth). */
export const FIXTURE_CATALOG: Catalog = {
  ...CATALOG,
  services: [...CATALOG.services, gmail],
};
