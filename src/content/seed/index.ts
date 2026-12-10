import { eraFromYear, subEraFromYear } from '@/lib/eras';
import { defaultOrder } from '@/lib/order';
import {
  eventSchema,
  lineageEdgeSchema,
  lineageId,
  noteSchema,
  pageSchema,
  personSchema,
  placeSchema,
  sourceSchema,
  styleSchema,
  type DanceEvent,
  type LineageEdge,
  type Note,
  type Page,
  type Person,
  type Place,
  type Source,
  type Style,
} from '@/lib/schema';
import { events as rawEvents } from './events';
import { lineage as rawLineage } from './lineage';
import { notes as rawNotes } from './notes';
import { people as rawPeople } from './people';
import { places as rawPlaces } from './places';
import { pages as rawPages } from './pages';
import { sources as rawSources } from './sources';
import { styles as rawStyles } from './styles';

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
export const seedStyles: Style[] = rawStyles.map((s) => styleSchema.parse(withDefaults(s)));
export const seedPages: Page[] = rawPages.map((p) => pageSchema.parse(withDefaults(p)));
export const seedNotes: (Note & { id: string })[] = rawNotes.map((n) => ({
  id: n.id,
  ...noteSchema.parse({ ...n, ...stamps }),
}));

/** Relaciones del linaje; el id es determinístico (`from__tipo__to`) para que la semilla no duplique. */
export const seedLineage: (LineageEdge & { id: string })[] = rawLineage.map((l) => {
  const parsed = lineageEdgeSchema.parse(withDefaults(l));
  return { id: lineageId(parsed), ...parsed };
});
