import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';
import { seedEvents, seedLineage, seedNotes, seedPeople, seedPlaces, seedSources } from '@/content/seed';
import { adminDb } from '@/lib/firebase/admin';
import {
  eventSchema,
  lineageEdgeSchema,
  noteSchema,
  personSchema,
  placeSchema,
  sourceSchema,
  type DanceEvent,
  type LineageEdge,
  type Note,
  type Person,
  type Place,
  type Source,
} from '@/lib/schema';
import type { z } from 'zod';
import { compareEvents } from '@/lib/order';
import { plain } from '@/lib/plain';
import { CONTENT_TAG } from './tags';

export type PublicNote = Note & { id: string };
export type PublicLineage = LineageEdge & { id: string };

export type PublicContent = {
  events: DanceEvent[];
  people: Person[];
  places: Place[];
  sources: Source[];
  notes: PublicNote[];
  lineage: PublicLineage[];
  /** De dónde salió el contenido: Firestore o el semilla incluido en el código. */
  origin: 'firestore' | 'seed';
};

const isLive = (x: { status?: string; deletedAt?: string | null }) => x.status === 'published' && !x.deletedAt;

async function readCollection<S extends z.ZodType>(
  name: string,
  schema: S,
  filter: (d: Record<string, unknown>) => boolean,
): Promise<(z.infer<S> & { id: string })[]> {
  const db = adminDb()!;
  const snap = await db.collection(name).get();
  const out: (z.infer<S> & { id: string })[] = [];
  for (const doc of snap.docs) {
    const data = plain(doc.data()) as Record<string, unknown>;
    if (!filter(data)) continue;
    const parsed = schema.safeParse(data);
    if (parsed.success) out.push(Object.assign({}, parsed.data as object, { id: doc.id }) as z.infer<S> & { id: string });
    else console.warn(`[contenido] ${name}/${doc.id} no es válido y se omite:`, parsed.error.issues[0]?.message);
  }
  return out;
}

export { compareEvents } from '@/lib/order';

/** Una relación sólo es pública si las dos personas también lo son. */
function onlyBetween<T extends { from: string; to: string }>(edges: T[], people: Person[]): T[] {
  const ids = new Set(people.map((p) => p.slug));
  return edges.filter((e) => ids.has(e.from) && ids.has(e.to));
}

/** Todo el contenido público (publicado y fuera de la papelera), cacheado. */
export async function getPublicContent(): Promise<PublicContent> {
  'use cache';
  cacheTag(CONTENT_TAG);
  cacheLife('days');

  const db = adminDb();
  if (!db) {
    return {
      events: seedEvents.filter(isLive).sort(compareEvents),
      people: seedPeople.filter(isLive),
      places: seedPlaces.filter(isLive),
      sources: seedSources.filter(isLive),
      notes: seedNotes.filter((n) => n.visibility === 'public' && !n.deletedAt),
      lineage: onlyBetween(seedLineage.filter(isLive), seedPeople.filter(isLive)),
      origin: 'seed',
    };
  }

  const live = (d: Record<string, unknown>) => isLive(d as { status?: string; deletedAt?: string | null });
  const [events, people, places, sources, notes, lineage] = await Promise.all([
    readCollection('events', eventSchema, live),
    readCollection('people', personSchema, live),
    readCollection('places', placeSchema, live),
    readCollection('sources', sourceSchema, live),
    readCollection('notes', noteSchema, (d) => d.visibility === 'public' && !d.deletedAt),
    readCollection('lineage', lineageEdgeSchema, live),
  ]);
  return {
    events: events.sort(compareEvents),
    people,
    places,
    sources,
    notes,
    lineage: onlyBetween(lineage, people),
    origin: 'firestore',
  };
}

export async function getEventBySlug(slug: string) {
  const content = await getPublicContent();
  const index = content.events.findIndex((e) => e.slug === slug);
  if (index === -1) return null;
  const event = content.events[index];
  return {
    event,
    prev: (content.events[index - 1]?.slug ?? null) as string | null,
    next: (content.events[index + 1]?.slug ?? null) as string | null,
    sources: event.sourceIds.map((id) => content.sources.find((s) => s.slug === id)).filter((s): s is Source => !!s),
    people: event.personIds.map((id) => content.people.find((p) => p.slug === id)).filter((p): p is Person => !!p),
    place: event.placeId ? (content.places.find((p) => p.slug === event.placeId) ?? null) : null,
    notes: content.notes.filter((n) => n.eventId === slug),
  };
}
export type EventDetailData = NonNullable<Awaited<ReturnType<typeof getEventBySlug>>>;

/** Ficha de persona: datos, relaciones públicas, tarjetas del tablero y notas públicas. */
export async function getPersonBySlug(slug: string) {
  const content = await getPublicContent();
  const person = content.people.find((p) => p.slug === slug);
  if (!person) return null;
  return {
    person,
    people: content.people,
    lineage: content.lineage.filter((l) => l.from === slug || l.to === slug),
    events: content.events.filter((e) => e.personIds.includes(slug)),
    notes: content.notes.filter((n) => n.personId === slug),
  };
}
