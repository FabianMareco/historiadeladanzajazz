import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** Ruta pública de una página en un idioma (el español va sin prefijo). */
export function localePath(path: string, locale: string): string {
  const clean = path === '/' ? '' : path;
  return locale === routing.defaultLocale ? clean || '/' : `/${locale}${clean}`;
}

/** URL canónica y versiones en otros idiomas (hreflang). */
export function alternates(path: string, locale: string): Metadata['alternates'] {
  return {
    canonical: localePath(path, locale),
    languages: Object.fromEntries([
      ...routing.locales.map((l) => [l, localePath(path, l)]),
      ['x-default', localePath(path, routing.defaultLocale)],
    ]),
  };
}
