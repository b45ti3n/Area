import { useRouter } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

/** Reloads the route's data (the catalogue comes in the UI language) when the user picks another language. */
export function useReloadOnLanguageChange() {
  const { i18n: current } = useTranslation();
  const router = useRouter();
  const language = useRef(current.resolvedLanguage);
  useEffect(() => {
    if (language.current === current.resolvedLanguage) return;
    language.current = current.resolvedLanguage;
    void router.invalidate();
  }, [current.resolvedLanguage, router]);
}
