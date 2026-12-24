import type { DanceEvent } from './schema';
import { ERAS } from './schema/constants';

/** Orden inicial de una tarjeta: cronológico dentro de la fila (año × 1000). Sin año → al final. */
export function defaultOrder(year: number | null | undefined, offset = 500): number {
  return (year ?? 3000) * 1000 + offset;
}

/** Orden nuevo para una tarjeta soltada entre dos vecinas. */
export function orderBetween(before: number | undefined, after: number | undefined): number {
  if (before == null && after == null) return 0;
  if (before == null) return (after as number) - 1000;
  if (after == null) return before + 1000;
  return (before + after) / 2;
}

const eraIndex = (era: DanceEvent['era']) => (era == null ? ERAS.length : ERAS.indexOf(era));

/** Orden del tablero: fila → orden manual (que por defecto es cronológico) → título. */
export function compareEvents(
  a: Pick<DanceEvent, 'era' | 'order' | 'title'>,
  b: Pick<DanceEvent, 'era' | 'order' | 'title'>,
): number {
  return eraIndex(a.era) - eraIndex(b.era) || a.order - b.order || a.title.localeCompare(b.title, 'es');
}
