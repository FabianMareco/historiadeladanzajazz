import { describe, expect, it } from 'vitest';
import { seedEvents, seedNotes, seedPeople, seedPlaces, seedSources } from '@/content/seed';

describe('contenido semilla', () => {
  it('valida y no tiene slugs repetidos', () => {
    for (const list of [seedEvents, seedPeople, seedPlaces, seedSources]) {
      const slugs = list.map((x) => x.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
    }
  });

  it('las referencias apuntan a datos existentes', () => {
    const people = new Set(seedPeople.map((p) => p.slug));
    const places = new Set(seedPlaces.map((p) => p.slug));
    const sources = new Set(seedSources.map((s) => s.slug));
    const events = new Set(seedEvents.map((e) => e.slug));
    for (const e of seedEvents) {
      for (const p of e.personIds) expect(people, `${e.slug} → ${p}`).toContain(p);
      for (const s of e.sourceIds) expect(sources, `${e.slug} → ${s}`).toContain(s);
      if (e.placeId) expect(places, `${e.slug} → ${e.placeId}`).toContain(e.placeId);
    }
    for (const n of seedNotes) if (n.eventId) expect(events).toContain(n.eventId);
  });

  it('calcula la fila y la sub-época', () => {
    const bySlug = Object.fromEntries(seedEvents.map((e) => [e.slug, e]));
    expect(bySlug['virginia-1619'].era).toBe('pre1900');
    expect(bySlug['virginia-1619'].subEra).toBe('s16-17');
    expect(bySlug['congo-square'].subEra).toBe('s18');
    expect(bySlug['nace-jack-cole'].era).toBe('1910');
    expect(bySlug['paul-steffens'].era).toBeNull();
  });

  it('no inventa fechas: lo que no tiene año queda sin verificar', () => {
    for (const e of seedEvents.filter((x) => x.year == null)) expect(e.verified).toBe(false);
  });
});
