import { geoNaturalEarth1, type GeoProjection } from 'd3-geo';

/**
 * Lógica pura del mapa del viaje: proyección, ubicación de las paradas y tramos de la ruta.
 * Sin React ni Firebase: se usa en el servidor (dibujo de las costas) y en el cliente.
 */

export const MAP_W = 1000;
export const MAP_H = 740;

/** Recorte fijo: del Pacífico de California al centro de África, de Nueva York al Río de la Plata. */
export const MAP_EXTENT = { west: -124, east: 36, south: -42, north: 49 } as const;

export function mapProjection(): GeoProjection {
  const { west, east, south, north } = MAP_EXTENT;
  // Puntos sobre el borde del recorte (un polígono se curvaría por los círculos máximos)
  const pts: [number, number][] = [];
  for (let i = 0; i <= 12; i++) {
    const lng = west + ((east - west) * i) / 12;
    const lat = south + ((north - south) * i) / 12;
    pts.push([lng, south], [lng, north], [west, lat], [east, lat]);
  }
  return geoNaturalEarth1().fitExtent(
    [
      [0, 0],
      [MAP_W, MAP_H],
    ],
    { type: 'MultiPoint', coordinates: pts },
  );
}

export type MapPlace = {
  slug: string;
  name: string;
  lat: number;
  lng: number;
  description: string;
  yearFrom?: number | null;
  yearTo?: number | null;
  routeOrder: number;
  /** De qué parada llega la ruta. undefined = la anterior en el orden; null = empieza un recorrido. */
  routeFrom?: string | null;
  status?: string;
  verified?: boolean;
};

export type StopLayout = {
  slug: string;
  /** Número de la parada (1, 2, 3…) según el orden de la ruta. */
  n: number;
  /** Lugar real en el mapa. */
  ax: number;
  ay: number;
  /** Dónde se dibuja el alfiler (separado si hay otro muy cerca). */
  x: number;
  y: number;
  /** De qué lado va la etiqueta. */
  side: 'left' | 'right';
};

export const byRoute = <T extends { routeOrder: number; slug: string }>(a: T, b: T) =>
  a.routeOrder - b.routeOrder || a.slug.localeCompare(b.slug);

const NEAR = 48;
const SPREAD = 22;

/**
 * Proyecta las paradas y separa las que caen casi en el mismo punto (Harlem y Broadway,
 * Buenos Aires y el Río de la Plata): se abren en abanico alrededor del lugar real.
 */
export function layoutStops(places: MapPlace[], projection = mapProjection()): StopLayout[] {
  const sorted = [...places].sort(byRoute);
  const pts = sorted.map((p, i) => {
    const [x, y] = projection([p.lng, p.lat]) ?? [0, 0];
    return { slug: p.slug, n: i + 1, ax: x, ay: y, x, y, side: 'right' as 'left' | 'right' };
  });

  // Grupos de paradas cercanas (unión simple)
  const group = pts.map((_, i) => i);
  const root = (i: number): number => (group[i] === i ? i : (group[i] = root(group[i])));
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i].ax - pts[j].ax, pts[i].ay - pts[j].ay) < NEAR) group[root(j)] = root(i);

  const clusters = new Map<number, number[]>();
  pts.forEach((_, i) => clusters.set(root(i), [...(clusters.get(root(i)) ?? []), i]));
  for (const members of clusters.values()) {
    if (members.length < 2) continue;
    const cx = members.reduce((s, i) => s + pts[i].ax, 0) / members.length;
    const cy = members.reduce((s, i) => s + pts[i].ay, 0) / members.length;
    // De arriba hacia abajo según su lugar real, para que las líneas guía no se crucen
    members.sort((a, b) => pts[a].ay - pts[b].ay);
    members.forEach((i, k) => {
      // Abanico vertical: uno arriba del otro, con la etiqueta hacia afuera
      const offset = (k - (members.length - 1) / 2) * SPREAD * 1.6;
      pts[i].x = cx + SPREAD;
      pts[i].y = cy + offset;
    });
  }

  // Etiquetas: hacia el lado con más espacio (el borde derecho del mapa las cortaría)
  for (const p of pts) p.side = p.x > MAP_W * 0.72 ? 'left' : 'right';
  return pts;
}

export type RouteSegment = { id: string; from: string; to: string; d: string };

/** Tramos de la ruta: cada parada llega desde la anterior, salvo que indique otra (`routeFrom`). */
export function routeSegments(places: MapPlace[], stops: StopLayout[]): RouteSegment[] {
  const sorted = [...places].sort(byRoute);
  const at = new Map(stops.map((s) => [s.slug, s]));
  const known = new Set(sorted.map((p) => p.slug));
  const out: RouteSegment[] = [];
  sorted.forEach((p, i) => {
    const from = p.routeFrom === undefined ? sorted[i - 1]?.slug : p.routeFrom;
    if (!from || from === p.slug || !known.has(from)) return;
    const a = at.get(from)!;
    const b = at.get(p.slug)!;
    out.push({ id: `${from}->${p.slug}`, from, to: p.slug, d: arc(a.x, a.y, b.x, b.y) });
  });
  return out;
}

/** Curva suave entre dos puntos (un hilo que cuelga, no una recta). */
export function arc(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.min(90, len * 0.18);
  // Perpendicular, siempre hacia "arriba" del tramo para que los hilos no se crucen de más
  let nx = -dy / len;
  let ny = dx / len;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const cx = (x1 + x2) / 2 + nx * bend;
  const cy = (y1 + y2) / 2 + ny * bend;
  return `M${r(x1)} ${r(y1)} Q${r(cx)} ${r(cy)} ${r(x2)} ${r(y2)}`;
}

const r = (n: number) => Math.round(n * 10) / 10;

/** ¿La parada ya existía en ese año? (sin año de inicio = siempre) */
export const visibleAt = (p: Pick<MapPlace, 'yearFrom'>, year: number) => p.yearFrom == null || p.yearFrom <= year;

/** ¿Está "activa" en ese año? (dentro de su período) */
export const activeAt = (p: Pick<MapPlace, 'yearFrom' | 'yearTo'>, year: number) =>
  visibleAt(p, year) && (p.yearTo == null || p.yearTo >= year);

export function yearsLabel(p: Pick<MapPlace, 'yearFrom' | 'yearTo'>): string {
  if (p.yearFrom == null && p.yearTo == null) return '';
  if (p.yearFrom === p.yearTo || p.yearTo == null) return String(p.yearFrom);
  if (p.yearFrom == null) return `hasta ${p.yearTo}`;
  return `${p.yearFrom}–${p.yearTo}`;
}
