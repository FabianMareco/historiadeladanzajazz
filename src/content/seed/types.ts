import type { z } from 'zod';
import type { Era, eventSchema, lineageEdgeSchema, noteSchema, pageSchema, personSchema, placeSchema, sourceSchema, styleSchema } from '@/lib/schema';

/** Entradas del contenido semilla: como el esquema, pero `era`, `subEra` y `order` se calculan. */
export type SeedEvent = Omit<z.input<typeof eventSchema>, 'era' | 'subEra' | 'order'> & { era?: Era | null };
export type SeedPerson = z.input<typeof personSchema>;
export type SeedPlace = z.input<typeof placeSchema>;
export type SeedSource = z.input<typeof sourceSchema>;
export type SeedNote = z.input<typeof noteSchema> & { id: string };
export type SeedLineage = z.input<typeof lineageEdgeSchema>;
export type SeedStyle = z.input<typeof styleSchema>;
export type SeedPage = z.input<typeof pageSchema>;
