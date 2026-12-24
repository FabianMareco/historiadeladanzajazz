import { describe, expect, it } from 'vitest';
import { eraFromYear, subEraFromYear } from '@/lib/eras';
import { tiltFor } from '@/lib/tilt';
import { eventSchema, lineageId } from '@/lib/schema';

describe('eras', () => {
  it('ubica años en su fila del tablero', () => {
    expect(eraFromYear(1619)).toBe('pre1900');
    expect(eraFromYear(1899)).toBe('pre1900');
    expect(eraFromYear(1900)).toBe('1900');
    expect(eraFromYear(1911)).toBe('1910');
    expect(eraFromYear(1950)).toBe('1950');
    expect(eraFromYear(2026)).toBe('2020');
    expect(eraFromYear(2031)).toBe('2020');
    expect(eraFromYear(null)).toBeNull();
  });

  it('subdivide antes de 1900 por siglos', () => {
    expect(subEraFromYear(1520)).toBe('s16-17');
    expect(subEraFromYear(1619)).toBe('s16-17');
    expect(subEraFromYear(1790)).toBe('s18');
    expect(subEraFromYear(1865)).toBe('s19');
    expect(subEraFromYear(1911)).toBeNull();
  });
});

describe('tiltFor', () => {
  it('es estable y acotado', () => {
    expect(tiltFor('Charleston')).toBe(tiltFor('Charleston'));
    for (const k of ['a', 'Lindy Hop', 'Jack Cole', 'x'.repeat(50)]) {
      expect(Math.abs(tiltFor(k, 3))).toBeLessThanOrEqual(3);
    }
  });
});

describe('schema', () => {
  it('exige crédito y alt en fotos', () => {
    const r = eventSchema.safeParse({
      slug: 'prueba',
      title: 'Prueba',
      year: 1920,
      era: '1920',
      category: 'estilo',
      media: [{ id: 'm1', type: 'image', url: 'https://example.com/a.jpg', caption: '' }],
    });
    expect(r.success).toBe(false);
  });

  it('acepta un evento mínimo y aplica valores por defecto', () => {
    const r = eventSchema.parse({ slug: 'cakewalk', title: 'Cakewalk', year: 1850, era: 'pre1900', category: 'estilo' });
    expect(r.status).toBe('draft');
    expect(r.verified).toBe(false);
    expect(r.media).toEqual([]);
  });

  it('rechaza slugs inválidos', () => {
    expect(eventSchema.safeParse({ slug: 'Con Espacios', title: 'x', year: null, era: '1900', category: 'contexto' }).success).toBe(false);
  });

  it('la arista "colega" tiene el mismo id en ambos sentidos', () => {
    expect(lineageId({ from: 'matt-mattox', to: 'paul-steffens', type: 'colega' })).toBe(
      lineageId({ from: 'paul-steffens', to: 'matt-mattox', type: 'colega' }),
    );
    expect(lineageId({ from: 'jack-cole', to: 'denishawn', type: 'alumno_de' })).toBe('jack-cole__alumno_de__denishawn');
  });
});

import { compareEvents, defaultOrder, orderBetween } from '@/lib/order';

describe('orden del tablero', () => {
  it('por defecto es cronológico dentro de la fila', () => {
    const a = { era: '1920' as const, order: defaultOrder(1921), title: 'B' };
    const b = { era: '1920' as const, order: defaultOrder(1928), title: 'A' };
    const c = { era: '1910' as const, order: defaultOrder(1915), title: 'C' };
    expect([b, a, c].sort(compareEvents).map((x) => x.title)).toEqual(['C', 'B', 'A']);
  });
  it('soltar entre dos vecinas queda en el medio', () => {
    expect(orderBetween(1000, 2000)).toBe(1500);
    expect(orderBetween(undefined, 2000)).toBe(1000);
    expect(orderBetween(1000, undefined)).toBe(2000);
  });
});
