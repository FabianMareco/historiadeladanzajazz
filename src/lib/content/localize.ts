/**
 * Traducción del contenido editable.
 *
 * Cada documento puede tener `i18n: { en: { title: '…', summary: '…' }, pt: {…} }`.
 * Para un idioma distinto del español se reemplazan los campos de texto que tengan
 * traducción; lo que no esté traducido queda en español (idioma de la investigación).
 */
type WithI18n = { i18n?: Partial<Record<string, Record<string, string> | undefined>> };

export function localize<T extends WithI18n>(doc: T, locale: string): T {
  const overrides = doc.i18n?.[locale];
  if (!overrides) return doc;
  const out: Record<string, unknown> = { ...doc };
  for (const [key, value] of Object.entries(overrides)) {
    // Sólo campos de texto que existen en el documento; nunca slugs ni relaciones
    if (key === 'slug' || key === 'i18n' || typeof out[key] !== 'string' || !value?.trim()) continue;
    out[key] = value;
  }
  return out as T;
}

/** ¿Este documento tiene alguna traducción para el idioma? */
export const isTranslated = (doc: WithI18n, locale: string) => !!doc.i18n?.[locale] && Object.keys(doc.i18n[locale]!).length > 0;
