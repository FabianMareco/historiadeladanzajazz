import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';

/**
 * URL pública del sitio. Si no se configuró NEXT_PUBLIC_SITE_URL, en Vercel se usa
 * el dominio de producción (o el de la vista previa); en local, localhost.
 */
const vercelHost = process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : 'http://localhost:3000')).replace(/\/$/, '');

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

/** Metadatos de una sección del sitio, con textos de messages/<idioma>.json (Meta.<clave>). */
export async function pageMetadata(
  key: 'tablero' | 'mapa' | 'linaje' | 'raices' | 'estilos' | 'bibliografia' | 'estudio' | 'presentar',
  locale: string,
  extra: Metadata = {},
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: `Meta.${key}` });
  return { title: t('title'), description: t('description'), alternates: alternates(`/${key}`, locale), ...extra };
}
