import { defineRouting } from 'next-intl/routing';

/**
 * Idiomas del sitio. El español es el idioma de la investigación y va sin prefijo.
 *
 * Para publicar inglés y portugués (ver README, «Idiomas»):
 * 1. copiar messages/es.json a messages/en.json y messages/pt.json y traducir los textos;
 * 2. sumar 'en' y 'pt' a `locales` acá abajo.
 * El selector de idioma, las URL /en y /pt, el hreflang y el sitemap se activan solos.
 * El contenido se traduce desde la administración (sección «Traducciones» de cada tarjeta);
 * lo que no esté traducido se muestra en español.
 */
export const routing = defineRouting({
  locales: ['es'],
  defaultLocale: 'es',
  localePrefix: 'as-needed',
});

export type AppLocale = (typeof routing.locales)[number];
