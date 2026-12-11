import { z } from 'zod';
import { dateTimeSchema } from '../../common/schemas/date-time.js';

/** One entry of `GET /services`. */
export const userServiceSchema = z
  .object({
    id: z.string().describe('Service id of the catalogue'),
    subscribed: z.boolean(),
    connection: z
      .object({
        status: z.enum(['active', 'needs_reauth', 'revoked']),
        accountLabel: z.string().nullable(),
        connectedAt: dateTimeSchema,
      })
      .nullable()
      .describe('`null` when the user never connected the service'),
  })
  .meta({ id: 'UserService' });

export const userServicesSchema = z.array(userServiceSchema);

/** Answer of `POST /services/{serviceId}/connection/authorize`. */
export const authorizationSchema = z.object({
  authorizationUrl: z.url().describe('Consent page of the provider, to open'),
});

/** Answer of `GET /services/{serviceId}/options/{optionsId}`. */
export const serviceOptionsSchema = z.array(
  z
    .object({
      value: z.string().describe('What the param gets, such as an id'),
      label: z.string().describe('What the user sees, such as #general'),
    })
    .meta({ id: 'ServiceOption' }),
);
