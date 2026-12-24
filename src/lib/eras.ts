import type { Era, SubEra } from './schema';

/** Década (fila del tablero) a partir del año. Años desconocidos → null. */
export function eraFromYear(year: number | null | undefined): Era | null {
  if (year == null || Number.isNaN(year)) return null;
  if (year < 1900) return 'pre1900';
  const decade = Math.floor(year / 10) * 10;
  const clamped = Math.min(decade, 2020);
  return String(clamped) as Era;
}

/** Sub-época para "Antes de 1900": siglos XVI–XVII, XVIII y XIX. */
export function subEraFromYear(year: number | null | undefined): SubEra | null {
  if (year == null || year >= 1900) return null;
  if (year < 1700) return 's16-17';
  if (year < 1800) return 's18';
  return 's19';
}

export const ERA_LABELS: Record<Era, string> = {
  pre1900: 'Antes de 1900',
  '1900': '1900',
  '1910': '1910',
  '1920': '1920',
  '1930': '1930',
  '1940': '1940',
  '1950': '1950',
  '1960': '1960',
  '1970': '1970',
  '1980': '1980',
  '1990': '1990',
  '2000': '2000',
  '2010': '2010',
  '2020': '2020',
};

export const SUB_ERA_LABELS: Record<SubEra, string> = {
  's16-17': 'Siglos XVI–XVII',
  s18: 'Siglo XVIII',
  s19: 'Siglo XIX',
};
