/**
 * Enumeraciones del modelo, sin Zod: se pueden importar desde componentes del navegador
 * sin sumar la librería de validación al JavaScript público.
 */

/* ───────────── Enumeraciones ───────────── */

export const STATUSES = ['draft', 'published'] as const;
export const CATEGORIES = [
  'contexto',
  'estilo',
  'persona',
  'tecnologia',
  'argentina',
  'linaje',
] as const;
export const ERAS = [
  'pre1900',
  '1900',
  '1910',
  '1920',
  '1930',
  '1940',
  '1950',
  '1960',
  '1970',
  '1980',
  '1990',
  '2000',
  '2010',
  '2020',
] as const;
export const SUB_ERAS = ['s16-17', 's18', 's19'] as const;
export const MEDIA_TYPES = ['image', 'youtube', 'vimeo', 'drive', 'video', 'pdf', 'link'] as const;
export const LINEAGE_TYPES = ['alumno_de', 'influencia', 'colega', 'institucion'] as const;
export const PERSON_KINDS = ['persona', 'institucion'] as const;
export const BRANCHES = ['principal', 'secundaria', 'argentina'] as const;
export const SOURCE_TYPES = [
  'libro',
  'articulo',
  'video',
  'web',
  'programa',
  'entrevista',
  'otro',
] as const;
export const LOCALES = ['es', 'en', 'pt'] as const;

export type Status = (typeof STATUSES)[number];
export type Category = (typeof CATEGORIES)[number];
export type Era = (typeof ERAS)[number];
export type SubEra = (typeof SUB_ERAS)[number];
export type MediaType = (typeof MEDIA_TYPES)[number];
export type LineageType = (typeof LINEAGE_TYPES)[number];
