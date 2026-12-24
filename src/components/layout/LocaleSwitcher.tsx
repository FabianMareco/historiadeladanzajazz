'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

/** Selector de idioma. No se muestra mientras el sitio tenga un solo idioma. */
export function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations('Locales');
  const f = useTranslations('Footer');
  if (routing.locales.length < 2) return null;
  return (
    <nav aria-label={f('language')} className="flex gap-3">
      {routing.locales.map((l) =>
        l === locale ? (
          <span key={l} aria-current="true" className="font-bold">
            {t(l)}
          </span>
        ) : (
          <Link key={l} href={pathname} locale={l} hrefLang={l} lang={l} className="underline underline-offset-4">
            {t(l)}
          </Link>
        ),
      )}
    </nav>
  );
}
