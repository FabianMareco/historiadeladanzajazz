import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { getPublicContent } from '@/lib/content';
import { localePath, SITE_URL } from '@/lib/seo';

const STATIC = ['/', '/tablero', '/mapa', '/linaje', '/raices', '/estilos', '/bibliografia', '/estudio'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { events, people } = await getPublicContent();
  const paths = [
    ...STATIC.map((p) => ({ path: p, priority: p === '/' ? 1 : 0.8 })),
    ...events.map((e) => ({ path: `/evento/${e.slug}`, priority: 0.6, updated: e.updatedAt })),
    ...people.map((p) => ({ path: `/persona/${p.slug}`, priority: 0.5, updated: p.updatedAt })),
  ];
  return paths.map(({ path, priority, updated }: { path: string; priority: number; updated?: string }) => ({
    url: `${SITE_URL}${localePath(path, routing.defaultLocale)}`,
    lastModified: updated ? new Date(updated) : undefined,
    priority,
    alternates: {
      languages: Object.fromEntries(routing.locales.map((l) => [l, `${SITE_URL}${localePath(path, l)}`])),
    },
  }));
}
