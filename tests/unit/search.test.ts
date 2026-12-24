import { describe, expect, it } from 'vitest';
import { matchesQuery } from '@/lib/search';

describe('búsqueda', () => {
  it('ignora tildes y mayúsculas', () => {
    expect(matchesQuery('Música de Congo Square', 'musica congo')).toBe(true);
    expect(matchesQuery('Raíces', 'RAICES')).toBe(true);
  });
  it('exige todas las palabras', () => {
    expect(matchesQuery('Lindy Hop en Harlem', 'lindy savoy')).toBe(false);
  });
  it('búsqueda vacía coincide con todo', () => {
    expect(matchesQuery('x', '   ')).toBe(true);
  });
});

import { slugify } from '@/lib/plain';

describe('slugify', () => {
  it('arma slugs limpios', () => {
    expect(slugify('★ Nace Jack Cole')).toBe('nace-jack-cole');
    expect(slugify('Lindy Hop, Jitterbug y swing')).toBe('lindy-hop-jitterbug-y-swing');
    expect(slugify('Cátedra de Técnica de Jazz — UNA')).toBe('catedra-de-tecnica-de-jazz-una');
  });
});
