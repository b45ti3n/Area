import { useTranslation } from 'react-i18next';
import { ServicesError } from './api';

/**
 * Returns a function that turns an error thrown by a ServicesApi call into a
 * message for the user.
 */
export function useServicesErrorMessage() {
  const { t } = useTranslation();
  return (error: unknown, service: string) => {
    if (!(error instanceof ServicesError)) {
      return t('services.errors.unknown');
    }
    switch (error.code) {
      case 'service_in_use':
        return t('services.errors.service_in_use', {
          service,
          count: error.workflowIds.length,
        });
      case 'not_connected':
      case 'network':
      case 'connection_required':
      case 'no_auth_needed':
        return t(`services.errors.${error.code}`);
      default:
        return t('services.errors.unknown');
    }
  };
}
