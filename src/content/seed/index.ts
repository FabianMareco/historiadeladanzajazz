import { eraFromYear, subEraFromYear } from '@/lib/eras';
import { defaultOrder } from '@/lib/order';
import {
  eventSchema,
  noteSchema,
  personSchema,
  placeSchema,
  sourceSchema,
  type DanceEvent,
  type Note,
  type Person,
  type Place,
  type Source,
} from '@/lib/schema';
import { events as rawEvents } from './events';
import { notes as rawNotes } from './notes';
import { people as rawPeople } from './people';
import { places as rawPlaces } from './places';
import { sources as rawSources } from './sources';

/** Fecha fija del contenido semilla (para que el build sea reproducible). */
const SEED_DATE = '2026-12-08T00:00:00.000Z';
const stamps = { createdAt: SEED_DATE, updatedAt: SEED_DATE, deletedAt: null };

function withDefaults<T extends { status?: string }>(x: T) {
  return { status: 'published' as const, ...x, ...stamps };
}

export const seedEvents: DanceEvent[] = rawEvents.map((e, i) =>
  eventSchema.parse({
    ...withDefaults(e),
    era: e.era !== undefined ? e.era : eraFromYear(e.year),
    subEra: subEraFromYear(e.year),
    order: defaultOrder(e.year, i),
  }),
);

export const seedPeople: Person[] = rawPeople.map((p) => personSchema.parse(withDefaults(p)));
export const seedPlaces: Place[] = rawPlaces.map((p) => placeSchema.parse(withDefaults(p)));
export const seedSources: Source[] = rawSources.map((s) => sourceSchema.parse(withDefaults(s)));
export const seedNotes: (Note & { id: string })[] = rawNotes.map((n) => ({
  id: n.id,
  ...noteSchema.parse({ ...n, ...stamps }),
}));
