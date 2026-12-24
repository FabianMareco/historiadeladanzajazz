import type { SeedNote } from './types';

/** Notas privadas (sólo admin): diferencias entre el tablero físico y el sitio. */
export const notes: SeedNote[] = [
  { id: 'seed-nota-trata', eventId: 'trata-transatlantica', visibility: 'private', body: 'En el tablero físico dice «1600: esclavos cazados». Se corrigió: la trata transatlántica comenzó en el siglo XVI. Se usa «personas esclavizadas».' },
  { id: 'seed-nota-denishawn', eventId: 'denishawn', visibility: 'private', body: 'En el tablero físico figura 1914. Denishawn se funda en 1915: verificar con las fuentes.' },
  { id: 'seed-nota-segunda-guerra', eventId: 'segunda-guerra-mundial', visibility: 'private', body: 'En el tablero físico figura 1934/1945. La Segunda Guerra Mundial fue de 1939 a 1945.' },
  { id: 'seed-nota-steffens', eventId: 'paul-steffens', visibility: 'private', body: 'Steffens y Mattox fueron colegas contemporáneos, no maestro-alumno. La relación de Steffens con Jack Cole está sin verificar: no cargarla hasta tener fuente.' },
];
