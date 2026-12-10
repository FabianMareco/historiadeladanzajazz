'use client';

import { MarkdownField, TextInput } from '../fields';

export type I18n = Partial<Record<'en' | 'pt', Record<string, string>>>;

const LANGS = [
  { code: 'en', label: 'Inglés' },
  { code: 'pt', label: 'Portugués' },
] as const;

/**
 * Traducciones opcionales de los textos de un documento.
 * Lo que quede vacío se muestra en español en las versiones en otros idiomas.
 */
export function TranslationFields({
  value,
  onChange,
  fields,
}: {
  value: I18n;
  onChange: (v: I18n) => void;
  fields: { key: string; label: string; markdown?: boolean; rows?: number }[];
}) {
  const count = LANGS.reduce((n, l) => n + Object.values(value[l.code] ?? {}).filter((s) => s.trim()).length, 0);
  const set = (lang: 'en' | 'pt', key: string, text: string) => onChange({ ...value, [lang]: { ...value[lang], [key]: text } });
  return (
    <details className="rounded border-2 border-dashed border-ink/40 p-3">
      <summary className="cursor-pointer font-bold">
        Traducciones (inglés y portugués){count > 0 && <span className="font-normal"> · {count} campo{count > 1 ? 's' : ''}</span>}
      </summary>
      <p className="mt-2 text-sm text-kraft-900">Opcional. Lo que quede vacío se muestra en español en la versión en ese idioma.</p>
      {LANGS.map((l) => (
        <fieldset key={l.code} className="mt-4 space-y-3">
          <legend className="marker text-lg">{l.label}</legend>
          {fields.map((f) =>
            f.markdown ? (
              <MarkdownField key={f.key} label={`${f.label} (${l.label.toLowerCase()})`} value={value[l.code]?.[f.key] ?? ''} onChange={(v) => set(l.code, f.key, v)} rows={f.rows ?? 4} />
            ) : (
              <TextInput key={f.key} label={`${f.label} (${l.label.toLowerCase()})`} value={value[l.code]?.[f.key] ?? ''} onChange={(v) => set(l.code, f.key, v)} />
            ),
          )}
        </fieldset>
      ))}
    </details>
  );
}

/** Quita los campos vacíos; devuelve undefined si no queda ninguna traducción. */
export function cleanI18n(v: I18n): I18n | undefined {
  const out: I18n = {};
  for (const { code } of LANGS) {
    const entries = Object.entries(v[code] ?? {}).filter(([, s]) => s.trim());
    if (entries.length) out[code] = Object.fromEntries(entries.map(([k, s]) => [k, s.trim()]));
  }
  return Object.keys(out).length ? out : undefined;
}
