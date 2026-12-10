import type { SeedLineage } from './types';

/**
 * Relaciones del linaje. Sólo lo que está afirmado en el texto del proyecto.
 * Lo que falta confirmar entra como borrador ⚠ (no se ve en el sitio público).
 */
const ok = { status: 'published', verified: true } as const;
const check = { status: 'published', verified: false } as const;
const draft = { status: 'draft', verified: false } as const;

export const lineage: SeedLineage[] = [
  // Denishawn
  { from: 'ruth-st-denis', to: 'denishawn', type: 'institucion', note: 'Fundadora de Denishawn junto a Ted Shawn.', ...ok },
  { from: 'ted-shawn', to: 'denishawn', type: 'institucion', note: 'Fundador de Denishawn junto a Ruth St. Denis.', ...ok },
  { from: 'ruth-st-denis', to: 'ted-shawn', type: 'colega', note: 'Fundaron juntos Denishawn.', ...ok },

  // Línea principal
  { from: 'jack-cole', to: 'denishawn', type: 'alumno_de', note: 'Jack Cole se formó en Denishawn.', ...ok },
  { from: 'matt-mattox', to: 'jack-cole', type: 'alumno_de', note: 'Bailarín de Jack Cole.', ...check },
  { from: 'paul-steffens', to: 'matt-mattox', type: 'colega', note: 'Contemporáneos y compañeros. Steffens no fue alumno de Mattox.', ...ok },
  { from: 'noemi-coelho', to: 'paul-steffens', type: 'alumno_de', ...ok },
  { from: 'manuel-vallejos', to: 'noemi-coelho', type: 'alumno_de', ...ok },
  { from: 'cecilia-guterman', to: 'manuel-vallejos', type: 'alumno_de', ...ok },
  { from: 'fabian-mareco', to: 'manuel-vallejos', type: 'alumno_de', ...ok },
  { from: 'fabian-mareco', to: 'cecilia-guterman', type: 'alumno_de', note: 'Toma clases con Cecilia Guterman en la actualidad.', ...ok },

  // A verificar: no se sabe qué tipo de relación hubo. No se publica hasta confirmarla.
  {
    from: 'paul-steffens',
    to: 'jack-cole',
    type: 'influencia',
    note: '⚠ A verificar: relación de Paul Steffens con Jack Cole (¿alumno, colega, influencia?). No confirmar sin fuente.',
    ...draft,
  },

  // Instituciones en Argentina
  { from: 'manuel-vallejos', to: 'una', type: 'institucion', note: 'Docente fundacional de la cátedra de Técnica de Jazz.', ...ok },
  { from: 'fabian-mareco', to: 'una', type: 'institucion', note: 'Estudiante de Composición Coreográfica.', ...ok },
  { from: 'cecilia-guterman', to: 'ccc', type: 'institucion', note: 'Dirige la investigación sobre Manuel Vallejos.', ...draft },
  { from: 'fabian-mareco', to: 'ccc', type: 'institucion', note: 'Integra el equipo de investigación sobre Manuel Vallejos.', ...draft },

  // Ramas secundarias
  { from: 'bob-fosse', to: 'jack-cole', type: 'influencia', ...ok },
  { from: 'gwen-verdon', to: 'jack-cole', type: 'alumno_de', note: '⚠ Bailarina y asistente de Jack Cole: confirmar con fuente.', ...draft },
  { from: 'julio-bocca', to: 'manuel-vallejos', type: 'colega', note: '⚠ Trabajaron juntos en el video «Do It»: confirmar tipo de relación.', ...draft },
];
