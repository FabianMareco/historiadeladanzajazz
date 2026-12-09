import 'server-only';

import { geoGraticule10, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import land from 'world-atlas/land-110m.json';
import { MAP_H, MAP_W, mapProjection } from './map';

/**
 * Costas y meridianos del mapa como trazos SVG, calculados en el servidor
 * (el navegador recibe sólo el dibujo, no los datos geográficos).
 * Datos: Natural Earth (dominio público) vía world-atlas.
 */
export function mapBase(): { land: string; graticule: string } {
  const projection = mapProjection().clipExtent([
    [-4, -4],
    [MAP_W + 4, MAP_H + 4],
  ]);
  const path = geoPath(projection).digits(1);
  const topo = land as unknown as Topology<{ land: GeometryCollection }>;
  const shapes = feature(topo, topo.objects.land);
  return {
    land: path(shapes) ?? '',
    graticule: path(geoGraticule10()) ?? '',
  };
}
