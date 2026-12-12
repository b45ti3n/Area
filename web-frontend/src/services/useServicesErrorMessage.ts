import { useTranslation } from 'react-i18next';
import { servicesErrorCode } from './api';

/**
 * Returns a function that turns an error thrown by a ServicesApi call into a
 * message for the user.
 */
export function useServicesErrorMessage() {
  const { t } = useTranslation();
  return (error: unknown) => t(`services.errors.${servicesErrorCode(error)}`);
}
