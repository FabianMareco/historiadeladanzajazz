import { defineRouting } from 'next-intl/routing';

/**
 * Por ahora sólo español. Para sumar inglés y portugués:
 * agregar 'en' y 'pt' acá y crear messages/en.json y messages/pt.json.
 */
export const routing = defineRouting({
  locales: ['es'],
  defaultLocale: 'es',
  localePrefix: 'as-needed',
});

export type AppLocale = (typeof routing.locales)[number];
