import { z } from 'zod';

/** Body of `POST /services/{serviceId}/connection/authorize`. */
export const authorizeSchema = z.strictObject({
  client: z.enum(['web', 'mobile']),
});
export type AuthorizeInput = z.infer<typeof authorizeSchema>;

/**
 * A value of the callback's query. Never refused: the callback must always redirect, so a
 * value that isn't one short string (a repeated parameter gives an array) counts as absent.
 */
const callbackValue = z.string().max(2048).optional().catch(undefined);

/**
 * Query of `GET /services/{serviceId}/connection/callback`, as the provider sends it.
 * The other parameters the provider adds (`scope`, `authuser`…) are dropped.
 */
export const callbackQuerySchema = z.object({
  code: callbackValue,
  state: callbackValue,
  error: callbackValue,
});
export type CallbackQuery = z.infer<typeof callbackQuerySchema>;

/**
 * Query of `GET /services/{serviceId}/options/{optionsId}`: `q`, and the sibling params the
 * catalogue names in `x-options-params`. A repeated parameter (an array) is dropped.
 */
export const optionsQuerySchema = z.record(
  z.string(),
  z.string().max(200).optional().catch(undefined),
);
export type OptionsQuery = z.infer<typeof optionsQuerySchema>;
