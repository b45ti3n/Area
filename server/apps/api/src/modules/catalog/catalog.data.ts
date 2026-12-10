import type { Catalog } from './catalog.types.js';

export const CATALOG: Catalog = {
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
    },
  ],
  conditionOperators: [
    { id: 'equals', name: 'is equal to', operands: 2 },
    { id: 'not_equals', name: 'is not equal to', operands: 2 },
    { id: 'contains', name: 'contains', operands: 2 },
    { id: 'not_contains', name: 'does not contain', operands: 2 },
    { id: 'starts_with', name: 'starts with', operands: 2 },
    { id: 'greater_than', name: 'is greater than', operands: 2 },
    { id: 'less_than', name: 'is less than', operands: 2 },
    { id: 'is_empty', name: 'is empty', operands: 1 },
    { id: 'is_not_empty', name: 'is not empty', operands: 1 },
  ],
};
