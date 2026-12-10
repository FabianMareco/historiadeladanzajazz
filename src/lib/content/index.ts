import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';
import { seedEvents, seedLineage, seedNotes, seedPages, seedPeople, seedPlaces, seedSources, seedStyles } from '@/content/seed';
import { adminDb } from '@/lib/firebase/admin';
import {
  eventSchema,
  lineageEdgeSchema,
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
import type { z } from 'zod';
import { compareEvents } from '@/lib/order';
import { plain } from '@/lib/plain';
import { localize } from './localize';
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
  styles: Style[];
  pages: Page[];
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

const byOrder = (a: { order: number; slug: string }, b: { order: number; slug: string }) => a.order - b.order || a.slug.localeCompare(b.slug);

/** Una relación sólo es pública si las dos personas también lo son. */
function onlyBetween<T extends { from: string; to: string }>(edges: T[], people: Person[]): T[] {
  const ids = new Set(people.map((p) => p.slug));
  return edges.filter((e) => ids.has(e.from) && ids.has(e.to));
}

/**
 * Todo el contenido público (publicado y fuera de la papelera), en el idioma pedido.
 * Lo que no tiene traducción queda en español.
 */
export async function getPublicContent(locale = 'es'): Promise<PublicContent> {
  const content = await loadContent();
  if (locale === 'es') return content;
  const l = <T extends { i18n?: Record<string, Record<string, string> | undefined> }>(xs: T[]) => xs.map((x) => localize(x, locale));
  return {
    ...content,
    events: l(content.events),
    people: l(content.people),
    places: l(content.places),
    sources: l(content.sources),
    lineage: l(content.lineage),
    styles: l(content.styles),
    pages: l(content.pages),
  };
}

/** Lectura cacheada (Firestore o semilla). */
async function loadContent(): Promise<PublicContent> {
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
      styles: seedStyles.filter(isLive).sort(byOrder),
      pages: seedPages.filter(isLive),
      origin: 'seed',
    };
  }

  const live = (d: Record<string, unknown>) => isLive(d as { status?: string; deletedAt?: string | null });
  const [events, people, places, sources, notes, lineage, styles, pages] = await Promise.all([
    readCollection('events', eventSchema, live),
    readCollection('people', personSchema, live),
    readCollection('places', placeSchema, live),
    readCollection('sources', sourceSchema, live),
    readCollection('notes', noteSchema, (d) => d.visibility === 'public' && !d.deletedAt),
    readCollection('lineage', lineageEdgeSchema, live),
    readCollection('styles', styleSchema, live),
    readCollection('pages', pageSchema, live),
  ]);
  return {
    events: events.sort(compareEvents),
    people,
    places,
    sources,
    notes,
    lineage: onlyBetween(lineage, people),
    styles: styles.sort(byOrder),
    pages,
    origin: 'firestore',
  };
}

export async function getEventBySlug(slug: string, locale?: string) {
  const content = await getPublicContent(locale);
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
export async function getPersonBySlug(slug: string, locale?: string) {
  const content = await getPublicContent(locale);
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
