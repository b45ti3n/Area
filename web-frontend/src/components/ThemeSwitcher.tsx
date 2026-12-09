import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getThemePreference,
  setThemePreference,
  subscribeTheme,
  THEME_PREFERENCES,
  type ThemePreference,
} from '../theme';
import { Select } from './ui/Select';

/** Light / dark / system switcher. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const { t } = useTranslation();
  const preference = useSyncExternalStore(subscribeTheme, getThemePreference);

  return (
    <Select
      label={t('theme.label')}
      hideLabel
      className={className}
      selectedKey={preference}
      onSelectionChange={(key) => setThemePreference(key as ThemePreference)}
      options={THEME_PREFERENCES.map((id) => ({ id, label: t(`theme.${id}`) }))}
    />
  );
}
