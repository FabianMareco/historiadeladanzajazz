import { describe, expect, it } from 'vitest';
import { seedPlaces } from '@/content/seed';
import { activeAt, layoutStops, MAP_H, MAP_W, routeSegments, visibleAt, yearsLabel, type MapPlace } from '@/lib/map';

const places: MapPlace[] = seedPlaces.map((p) => ({ ...p, routeFrom: p.routeFrom }));

describe('mapa del viaje', () => {
  it('todas las paradas semilla caen dentro del mapa', () => {
    for (const s of layoutStops(places)) {
      expect(s.x).toBeGreaterThan(0);
      expect(s.x).toBeLessThan(MAP_W);
      expect(s.y).toBeGreaterThan(0);
      expect(s.y).toBeLessThan(MAP_H);
    }
  });

  it('separa las paradas que caen casi en el mismo punto', () => {
    const stops = layoutStops(places);
    for (let i = 0; i < stops.length; i++)
      for (let j = i + 1; j < stops.length; j++) expect(Math.hypot(stops[i].x - stops[j].x, stops[i].y - stops[j].y)).toBeGreaterThan(26);
  });

  it('las rutas de la trata salen de África y desde Virginia el hilo sigue en orden', () => {
    const segs = routeSegments(places, layoutStops(places)).map((s) => `${s.from}>${s.to}`);
    expect(segs).toContain('africa-occidental>caribe');
    expect(segs).toContain('africa-central>brasil');
    expect(segs).toContain('africa-occidental>virginia');
    expect(segs).toContain('virginia>nueva-orleans');
    expect(segs).toContain('broadway>buenos-aires');
    // Las dos regiones africanas empiezan recorridos: nada llega a ellas
    expect(segs.some((s) => s.endsWith('>africa-central') || s.endsWith('>africa-occidental'))).toBe(false);
  });

  it('el deslizador de época muestra lo que ya existía y marca lo activo', () => {
    const harlem = places.find((p) => p.slug === 'harlem')!;
    expect(visibleAt(harlem, 1900)).toBe(false);
    expect(visibleAt(harlem, 1930)).toBe(true);
    expect(activeAt(harlem, 1930)).toBe(true);
    expect(activeAt(harlem, 2000)).toBe(false);
    expect(yearsLabel(harlem)).toBe('1926–1958');
    expect(yearsLabel({ yearFrom: 1619, yearTo: 1619 })).toBe('1619');
  });
});
