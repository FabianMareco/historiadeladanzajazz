import { z } from 'zod';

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

/* ───────────── Piezas comunes ───────────── */

const slug = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Sólo minúsculas, números y guiones');

/** Fechas: en Firestore son Timestamp; en JSON/export, ISO string. Se normalizan a ISO. */
const isoDate = z.string();

/** Traducciones opcionales de campos de texto: { en: { title: '…' }, pt: {…} } */
const i18nOverrides = z
  .object({
    en: z.record(z.string(), z.string()).optional(),
    pt: z.record(z.string(), z.string()).optional(),
  })
  .partial();

export const editableSchema = z.object({
  status: z.enum(STATUSES).default('draft'),
  verified: z.boolean().default(false),
  createdAt: isoDate.optional(),
  updatedAt: isoDate.optional(),
  deletedAt: isoDate.nullable().optional(),
  i18n: i18nOverrides.optional(),
});

export const mediaItemSchema = z
  .object({
    id: z.string().min(1),
    type: z.enum(MEDIA_TYPES),
    url: z.string().url(),
    storagePath: z.string().optional(),
    caption: z.string().default(''),
    credit: z.string().default(''),
    alt: z.string().optional(),
    kind: z.enum(['material']).optional(),
  })
  .superRefine((m, ctx) => {
    if (m.type === 'image') {
      if (!m.credit.trim())
        ctx.addIssue({ code: 'custom', path: ['credit'], message: 'El crédito es obligatorio en fotos' });
      if (!m.alt?.trim())
        ctx.addIssue({ code: 'custom', path: ['alt'], message: 'El texto alternativo es obligatorio en fotos' });
    }
  });
export type MediaItem = z.infer<typeof mediaItemSchema>;

/* ───────────── Colecciones ───────────── */

export const eventSchema = editableSchema.extend({
  slug,
  title: z.string().min(1).max(200),
  year: z.number().int().min(1400).max(2100).nullable(),
  yearEnd: z.number().int().min(1400).max(2100).nullable().optional(),
  approx: z.boolean().default(false),
  dateLabel: z.string().max(80).default(''),
  /** Fila del tablero. null = fecha desconocida → fila "Fechas a completar". */
  era: z.enum(ERAS).nullable(),
  subEra: z.enum(SUB_ERAS).nullable().optional(),
  category: z.enum(CATEGORIES),
  extraCategories: z.array(z.enum(CATEGORIES)).default([]),
  isDance: z.boolean().default(false),
  summary: z.string().max(600).default(''),
  body: z.string().default(''),
  placeId: z.string().nullable().optional(),
  personIds: z.array(z.string()).default([]),
  media: z.array(mediaItemSchema).default([]),
  sourceIds: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  order: z.number().default(0),
});
export type DanceEvent = z.infer<typeof eventSchema>;

export const personSchema = editableSchema.extend({
  slug,
  kind: z.enum(PERSON_KINDS).default('persona'),
  name: z.string().min(1).max(160),
  born: z.number().int().nullable().optional(),
  died: z.number().int().nullable().optional(),
  bornLabel: z.string().optional(),
  diedLabel: z.string().optional(),
  bio: z.string().default(''),
  photo: mediaItemSchema.nullable().optional(),
  roles: z.array(z.string()).default([]),
  country: z.string().optional(),
  branch: z.enum(BRANCHES).default('secundaria'),
});
export type Person = z.infer<typeof personSchema>;

export const lineageEdgeSchema = editableSchema.extend({
  from: z.string().min(1),
  to: z.string().min(1),
  /**
   * 'alumno_de': `from` fue alumno/a de `to`. 'influencia': `to` influyó en `from`. 'colega': simétrica.
   * 'institucion': la persona `from` formó parte de la institución `to` (fundó, dirigió, enseñó, estudió).
   */
  type: z.enum(LINEAGE_TYPES),
  note: z.string().optional(),
  sourceIds: z.array(z.string()).default([]),
});
export type LineageEdge = z.infer<typeof lineageEdgeSchema>;

export const placeSchema = editableSchema.extend({
  slug,
  name: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  description: z.string().default(''),
  yearFrom: z.number().int().nullable().optional(),
  yearTo: z.number().int().nullable().optional(),
  routeOrder: z.number().default(0),
  /** De qué parada llega la ruta. Sin valor = la anterior en el orden; null = empieza un recorrido nuevo. */
  routeFrom: z.string().nullable().optional(),
});
export type Place = z.infer<typeof placeSchema>;

export const sourceSchema = editableSchema.extend({
  slug,
  apa: z.string().min(1),
  authors: z.string().default(''),
  year: z.number().int().nullable().optional(),
  title: z.string().default(''),
  type: z.enum(SOURCE_TYPES).default('libro'),
  url: z.string().url().optional(),
  notes: z.string().optional(),
});
export type Source = z.infer<typeof sourceSchema>;

export const noteSchema = z.object({
  eventId: z.string().nullable().optional(),
  personId: z.string().nullable().optional(),
  body: z.string().min(1),
  visibility: z.enum(['public', 'private']).default('private'),
  createdAt: isoDate.optional(),
  updatedAt: isoDate.optional(),
  deletedAt: isoDate.nullable().optional(),
});
export type Note = z.infer<typeof noteSchema>;

export const styleSchema = editableSchema.extend({
  slug,
  name: z.string().min(1),
  summary: z.string().default(''),
  traits: z.array(z.string()).default([]),
  personIds: z.array(z.string()).default([]),
  eventIds: z.array(z.string()).default([]),
  media: z.array(mediaItemSchema).default([]),
  order: z.number().default(0),
});
export type Style = z.infer<typeof styleSchema>;

export const pageSchema = editableSchema.extend({
  slug,
  title: z.string().default(''),
  sections: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        body: z.string(),
        mediaId: z.string().optional(),
      }),
    )
    .default([]),
});
export type Page = z.infer<typeof pageSchema>;

/** Nombres de colección en Firestore */
export const COLLECTIONS = {
  events: 'events',
  people: 'people',
  lineage: 'lineage',
  places: 'places',
  sources: 'sources',
  notes: 'notes',
  styles: 'styles',
  pages: 'pages',
  admins: 'admins',
} as const;

/** Identificador determinista de una arista del linaje. */
export function lineageId(e: Pick<LineageEdge, 'from' | 'to' | 'type'>): string {
  if (e.type === 'colega') {
    const [a, b] = [e.from, e.to].sort();
    return `${a}__colega__${b}`;
  }
  return `${e.from}__${e.type}__${e.to}`;
}
