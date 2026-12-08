import type { SeedPerson } from './types';

/**
 * Personas e instituciones (para el linaje, fase 4).
 * Las relaciones (aristas) se cargan en la fase 4.
 * Fechas desconocidas: vacías. Todo lo agregado para completar: borrador y ⚠.
 */
const draft = { status: 'draft', verified: false } as const;

export const people: SeedPerson[] = [
  // Instituciones
  { slug: 'denishawn', kind: 'institucion', name: 'Denishawn', born: 1915, bornLabel: '1915', bio: 'Escuela y compañía fundada en Los Ángeles por Ruth St. Denis y Ted Shawn.', branch: 'principal', country: 'EE.UU.', status: 'published', verified: false },
  { slug: 'una', kind: 'institucion', name: 'Universidad Nacional de las Artes (UNA)', bio: 'Universidad pública argentina. Allí Manuel Vallejos fue docente fundacional de la cátedra de Técnica de Jazz.', branch: 'argentina', country: 'Argentina', status: 'published', verified: true },
  { slug: 'ccc', kind: 'institucion', name: 'Centro Cultural de la Cooperación (CCC)', bio: 'Sede del equipo de investigación sobre Manuel Vallejos dirigido por Cecilia Guterman.', branch: 'argentina', country: 'Argentina', ...draft },

  // Línea principal
  { slug: 'ruth-st-denis', name: 'Ruth St. Denis', born: 1879, died: 1968, roles: ['bailarina', 'coreógrafa'], branch: 'principal', country: 'EE.UU.', ...draft },
  { slug: 'ted-shawn', name: 'Ted Shawn', born: 1891, died: 1972, roles: ['bailarín', 'coreógrafo'], branch: 'principal', country: 'EE.UU.', ...draft },
  { slug: 'jack-cole', name: 'Jack Cole', born: 1911, died: 1974, roles: ['bailarín', 'coreógrafo', 'docente'], bio: 'Considerado el padre de la técnica del jazz teatral. Formado en Denishawn.', branch: 'principal', country: 'EE.UU.', status: 'published', verified: true },
  { slug: 'matt-mattox', name: 'Matt Mattox', born: 1921, died: 2013, roles: ['bailarín', 'coreógrafo', 'docente'], bio: 'Bailarín de Jack Cole y creador de su propia técnica de jazz.', branch: 'principal', country: 'EE.UU.', ...draft },
  { slug: 'paul-steffens', name: 'Paul Steffens', roles: ['bailarín', 'docente'], bio: 'Contemporáneo y colega de Matt Mattox (no su alumno). Maestro de Noemí Coelho. ⚠ Relación con Jack Cole a verificar.', branch: 'principal', ...draft },
  { slug: 'noemi-coelho', name: 'Noemí Coelho', roles: ['bailarina', 'docente'], bio: 'Pionera del Modern Jazz en Argentina.', branch: 'principal', country: 'Argentina', ...draft },
  { slug: 'manuel-vallejos', name: 'Manuel Vallejos', born: 1950, died: 2021, roles: ['bailarín', 'docente'], bio: 'Docente fundacional de la cátedra de Técnica de Jazz de la UNA.', branch: 'principal', country: 'Argentina', status: 'published', verified: true },
  { slug: 'cecilia-guterman', name: 'Cecilia Guterman', roles: ['bailarina', 'docente', 'investigadora'], bio: 'Alumna de Manuel Vallejos. Dirige la investigación sobre Vallejos en el CCC.', branch: 'principal', country: 'Argentina', ...draft },
  { slug: 'fabian-mareco', name: 'Fabián Mareco', roles: ['bailarín', 'investigador'], bio: 'Bailarín, estudiante de Composición Coreográfica (UNA) e integrante del equipo de investigación sobre Manuel Vallejos (CCC). Autor de este sitio.', branch: 'principal', country: 'Argentina', ...draft },

  // Ramas secundarias
  { slug: 'gwen-verdon', name: 'Gwen Verdon', born: 1925, died: 2000, roles: ['bailarina', 'actriz'], branch: 'secundaria', country: 'EE.UU.', ...draft },
  { slug: 'bob-fosse', name: 'Bob Fosse', born: 1927, died: 1987, roles: ['coreógrafo', 'director'], branch: 'secundaria', country: 'EE.UU.', ...draft },
  { slug: 'luigi', name: 'Luigi (Eugene Louis Faccuito)', born: 1925, died: 2015, roles: ['bailarín', 'docente'], branch: 'secundaria', country: 'EE.UU.', ...draft },
  { slug: 'gus-giordano', name: 'Gus Giordano', born: 1923, died: 2008, roles: ['bailarín', 'coreógrafo', 'docente'], branch: 'secundaria', country: 'EE.UU.', ...draft },
  { slug: 'jerome-robbins', name: 'Jerome Robbins', born: 1918, died: 1998, roles: ['coreógrafo', 'director'], branch: 'secundaria', country: 'EE.UU.', ...draft },
  { slug: 'fran-hatchett', name: 'Fran Hatchett', roles: ['docente'], branch: 'secundaria', ...draft },

  // Argentina
  { slug: 'rodolfo-olguin', name: 'Rodolfo Olguín', branch: 'argentina', country: 'Argentina', ...draft },
  { slug: 'elizabeth-de-chaperouge', name: 'Elizabeth de Chaperouge', branch: 'argentina', country: 'Argentina', ...draft },
  { slug: 'bettina-bianchi', name: 'Bettina Bianchi', branch: 'argentina', country: 'Argentina', ...draft },
  { slug: 'malena-palet', name: 'Malena Palet', branch: 'argentina', country: 'Argentina', ...draft },
  { slug: 'julio-bocca', name: 'Julio Bocca', roles: ['bailarín'], branch: 'argentina', country: 'Argentina', ...draft },
];
