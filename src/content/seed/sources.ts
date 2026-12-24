import type { SeedSource } from './types';

export const sources: SeedSource[] = [
  {
    slug: 'stearns-1994',
    apa: 'Stearns, M., & Stearns, J. (1994). *Jazz dance: The story of American vernacular dance*. Da Capo Press. (Obra original publicada en 1968)',
    authors: 'Stearns, Marshall; Stearns, Jean',
    year: 1994,
    title: 'Jazz Dance: The Story of American Vernacular Dance',
    type: 'libro',
    notes: 'Edición original: Macmillan, 1968.',
    verified: true,
  },
  {
    slug: 'giordano-1978',
    apa: 'Giordano, G. (1978). *Anthology of American jazz dance*. Orion Publishing House.',
    authors: 'Giordano, Gus',
    year: 1978,
    title: 'Anthology of American Jazz Dance',
    type: 'libro',
    verified: true,
  },
  {
    slug: 'casalla-1995',
    apa: 'Casalla, B. (1995). *Jazz: Orígenes y evolución*. Ediciones Alfonsina.',
    authors: 'Casalla, B.',
    year: 1995,
    title: 'Jazz – Orígenes y evolución',
    type: 'libro',
    verified: false,
  },
  {
    slug: 'programa-tecnica-jazz-una-2025',
    apa: 'Guterman, C. (2025). *Programa de Técnica de Jazz I y II* [Programa de cátedra]. Universidad Nacional de las Artes.',
    authors: 'Cátedra Guterman',
    year: 2025,
    title: 'Programa de Técnica de Jazz I y II',
    type: 'programa',
    verified: false,
  },
];
