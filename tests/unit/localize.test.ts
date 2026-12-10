import { describe, expect, it } from 'vitest';
import { isTranslated, localize } from '@/lib/content/localize';

const doc = {
  slug: 'lindy-hop',
  title: 'Lindy Hop',
  summary: 'Nace en el Savoy',
  year: 1928,
  i18n: { en: { title: 'Lindy Hop (EN)', summary: '', slug: 'otro', year: '1', inventado: 'x' } },
};

describe('localize', () => {
  it('reemplaza sólo campos de texto existentes con traducción no vacía', () => {
    const en = localize(doc, 'en');
    expect(en.title).toBe('Lindy Hop (EN)');
    expect(en.summary).toBe('Nace en el Savoy'); // vacía: queda en español
    expect(en.slug).toBe('lindy-hop'); // el slug nunca se traduce
    expect(en.year).toBe(1928); // no es texto
    expect('inventado' in en).toBe(false);
  });
  it('sin traducción devuelve el mismo documento', () => {
    expect(localize(doc, 'pt')).toBe(doc);
    expect(localize(doc, 'es')).toBe(doc);
  });
  it('isTranslated', () => {
    expect(isTranslated(doc, 'en')).toBe(true);
    expect(isTranslated(doc, 'pt')).toBe(false);
  });
});
