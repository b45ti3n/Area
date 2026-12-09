import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, type Language } from '../i18n';
import { Select } from './ui/Select';

/** FR/EN switcher. The choice is saved in localStorage by the i18n detector. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const current = (i18n.resolvedLanguage ?? 'en') as Language;

  return (
    <Select
      label={t('language.label')}
      hideLabel
      className={className}
      selectedKey={current}
      onSelectionChange={(key) => void i18n.changeLanguage(String(key))}
      options={SUPPORTED_LANGUAGES.map((lng) => ({
        id: lng,
        label: t(`language.${lng}`),
      }))}
    />
  );
}
