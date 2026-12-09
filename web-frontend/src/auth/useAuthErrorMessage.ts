import { useTranslation } from 'react-i18next';

const KNOWN = new Set([
  'invalid_credentials',
  'email_not_verified',
  'invalid_token',
  'invalid_code',
  'invalid_refresh_token',
  'validation_failed',
  'rate_limited',
  'not_connected',
  'network',
  'unknown',
  'access_denied',
  'flow_expired',
  'invalid_id_token',
  'identity_in_use',
]);

/**
 * Translates an error `code` from the server (docs/api.md, "Errors") into a
 * message for the user. Unknown codes get the generic message.
 */
export function useAuthErrorMessage() {
  const { t } = useTranslation();
  return (code: string) =>
    t(
      `errors.codes.${KNOWN.has(code) ? code : 'unknown'}` as 'errors.codes.unknown',
    );
}
