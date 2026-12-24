'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useAdminActions } from '@/lib/admin/actions';
import { useAdminData, useLive } from '@/lib/admin/AdminData';
import { CATEGORY_META } from '@/lib/categories';
import { ERA_LABELS, eraFromYear, subEraFromYear } from '@/lib/eras';
import { defaultOrder } from '@/lib/order';
import { slugify } from '@/lib/plain';
import { CATEGORIES, ERAS, eventSchema, type Category, type DanceEvent, type Era } from '@/lib/schema';
import { useEditor } from '../EditorHost';
import {
  Checkbox,
  FormActions,
  FormError,
  MarkdownField,
  MultiPick,
  Select,
  StatusFields,
  TextInput,
  toInt,
} from '../fields';
import { MediaListEditor } from './MediaListEditor';
import { cleanI18n, TranslationFields, type I18n } from './TranslationFields';

type Draft = Omit<DanceEvent, 'createdAt' | 'updatedAt' | 'deletedAt' | 'i18n'>;

const blank: Draft = {
  slug: '',
  title: '',
  year: null,
  yearEnd: null,
  approx: false,
  dateLabel: '',
  era: null,
  subEra: null,
  category: 'contexto',
  extraCategories: [],
  isDance: false,
  summary: '',
  body: '',
  placeId: null,
  personIds: [],
  media: [],
  sourceIds: [],
  tags: [],
  status: 'draft',
  verified: false,
  order: 0,
};

/** Etiqueta de fecha sugerida a partir de los años. */
function suggestLabel(d: Pick<Draft, 'year' | 'yearEnd' | 'approx'>) {
  if (d.year == null) return '';
  const base = d.yearEnd && d.yearEnd !== d.year ? `${d.year}–${d.yearEnd}` : `${d.year}`;
  return d.approx ? `c. ${base}` : base;
}

export default function EventForm({ id, onDone }: { id?: string; onDone: () => void }) {
  const { events, ready } = useAdminData();
  const people = useLive('people');
  const sources = useLive('sources');
  const places = useLive('places');
  const actions = useAdminActions();
  const editor = useEditor();
  const existing = id ? events.find((e) => e.id === id) : undefined;

  const [d, setD] = useState<Draft>(() => (existing ? { ...blank, ...existing } : blank));
  const [slugTouched, setSlugTouched] = useState(Boolean(existing));
  const [labelTouched, setLabelTouched] = useState(Boolean(existing?.dateLabel));
  const [tagsText, setTagsText] = useState((existing?.tags ?? []).join(', '));
  const [i18n, setI18n] = useState<I18n>(existing?.i18n ?? {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  const setTitle = (title: string) => setD((p) => ({ ...p, title, slug: slugTouched ? p.slug : slugify(title) }));

  const setYears = (patch: Partial<Pick<Draft, 'year' | 'yearEnd' | 'approx'>>) =>
    setD((p) => {
      const next = { ...p, ...patch };
      const era = next.year != null ? eraFromYear(next.year) : p.era;
      return { ...next, era, subEra: subEraFromYear(next.year), dateLabel: labelTouched ? next.dateLabel : suggestLabel(next) };
    });

  const personOptions = useMemo(
    () =>
      people
        .map((p) => ({ value: p.id, label: `${p.name}${p.born ? ` (${p.born}${p.died ? `–${p.died}` : ''})` : ''}` }))
        .sort((a, b) => a.label.localeCompare(b.label, 'es')),
    [people],
  );
  const sourceOptions = useMemo(() => sources.map((s) => ({ value: s.id, label: s.apa.replace(/\*/g, '') })), [sources]);

  if (id && !existing) {
    return <p className="pb-6">{ready ? 'No se encontró la tarjeta.' : 'Cargando…'}</p>;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const yearChanged = existing && existing.year !== d.year;
    const order = !existing || yearChanged ? defaultOrder(d.year) : d.order;
    const candidate = { ...d, tags, order, era: d.year != null ? eraFromYear(d.year) : d.era, i18n: cleanI18n(i18n) ?? {} };
    const parsed = eventSchema.safeParse(candidate);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(`Revisá «${issue.path.join('.')}»: ${issue.message}`);
      return;
    }
    if (d.year != null && d.yearEnd != null && d.yearEnd < d.year) {
      setError('El año de fin no puede ser anterior al año de inicio.');
      return;
    }
    setSaving(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- campos que maneja el servidor
      const { createdAt, updatedAt, deletedAt, media, ...data } = parsed.data;
      // Los medios se guardan aparte, al instante (ver MediaListEditor)
      await actions.save('events', d.slug, existing ? data : { ...data, media }, !existing);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  async function onTrash() {
    if (!existing || !confirm(`¿Mandar «${existing.title}» a la papelera? Se puede restaurar desde Administración.`)) return;
    setSaving(true);
    try {
      await actions.trash('events', existing.id);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo borrar.');
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <TextInput label="Título" value={d.title} onChange={setTitle} required hint="Para nacimientos y muertes podés usar ★ y †." />
      <TextInput
        label="Slug (URL)"
        value={d.slug}
        onChange={(v) => {
          setSlugTouched(true);
          set('slug', slugify(v));
        }}
        disabled={Boolean(existing)}
        required
        hint={existing ? 'La URL no cambia al editar, para no romper links compartidos.' : `Quedará en /evento/${d.slug || '…'}`}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <TextInput label="Año" type="number" value={d.year} onChange={(v) => setYears({ year: toInt(v) })} hint="Vacío si no se sabe (⚠)." />
        <TextInput label="Año de fin" type="number" value={d.yearEnd} onChange={(v) => setYears({ yearEnd: toInt(v) })} />
        <div className="pt-7">
          <Checkbox label="Fecha aproximada" checked={d.approx} onChange={(v) => setYears({ approx: v })} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput
          label="Fecha como se muestra"
          value={d.dateLabel}
          onChange={(v) => {
            setLabelTouched(true);
            set('dateLabel', v);
          }}
          hint="Ej.: «c. 1790», «Fines de los años 20», «1865 / 1871»."
        />
        <Select<Era>
          label="Fila del tablero"
          value={d.year != null ? eraFromYear(d.year) : d.era}
          onChange={(v) => set('era', v || null)}
          options={ERAS.map((e) => ({ value: e, label: ERA_LABELS[e] }))}
          emptyLabel="Sin fecha"
          hint={d.year != null ? 'Se calcula con el año.' : 'Elegila si no hay año.'}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Select<Category>
          label="Categoría principal"
          value={d.category}
          onChange={(v) => v && setD((p) => ({ ...p, category: v, extraCategories: p.extraCategories.filter((c) => c !== v), isDance: v === 'estilo' ? true : p.isDance }))}
          options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_META[c].label }))}
          required
          hint="Define el color. Los estilos de baile van con resaltador."
        />
        <fieldset>
          <legend className="font-bold">Otras categorías</legend>
          <div className="mt-1 grid grid-cols-2 gap-1">
            {CATEGORIES.filter((c) => c !== d.category).map((c) => (
              <Checkbox
                key={c}
                label={CATEGORY_META[c].short}
                checked={d.extraCategories.includes(c)}
                onChange={(on) => set('extraCategories', on ? [...d.extraCategories, c] : d.extraCategories.filter((x) => x !== c))}
              />
            ))}
          </div>
        </fieldset>
      </div>
      <Checkbox
        label="Es de danza"
        checked={d.isDance}
        onChange={(v) => set('isDance', v)}
        hint="Se muestra con el interruptor «Solo danza». Desmarcalo para contexto histórico o tecnológico."
      />

      <MarkdownField label="Resumen" value={d.summary} onChange={(v) => set('summary', v)} rows={3} hint="Una o dos oraciones: se ve en la tarjeta del tablero." />
      <MarkdownField label="Texto" value={d.body} onChange={(v) => set('body', v)} rows={10} />

      <MultiPick
        label="Personas"
        options={personOptions}
        value={d.personIds}
        onChange={(v) => set('personIds', v)}
        hint={
          <button type="button" className="underline" onClick={() => editor.open({ kind: 'person' })}>
            + Crear persona nueva
          </button>
        }
      />
      <MultiPick
        label="Fuentes"
        options={sourceOptions}
        value={d.sourceIds}
        onChange={(v) => set('sourceIds', v)}
        hint={
          <button type="button" className="underline" onClick={() => editor.open({ kind: 'source' })}>
            + Crear fuente nueva
          </button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Lugar (mapa)"
          value={d.placeId ?? ''}
          onChange={(v) => set('placeId', v || null)}
          options={places.map((p) => ({ value: p.id, label: p.name }))}
          emptyLabel="Ninguno"
        />
        <TextInput label="Etiquetas" value={tagsText} onChange={setTagsText} hint="Separadas por comas." />
      </div>

      {existing && (
        <MediaListEditor
          eventId={existing.id}
          media={existing.media}
          onAdd={(t) => editor.open({ kind: 'media', mediaType: t, eventId: existing.id })}
        />
      )}
      {!existing && <p className="text-sm text-kraft-900">Las fotos, videos y materiales se agregan después de crear la tarjeta.</p>}

      <TranslationFields
        value={i18n}
        onChange={setI18n}
        fields={[
          { key: 'title', label: 'Título' },
          { key: 'dateLabel', label: 'Fecha a mostrar' },
          { key: 'summary', label: 'Resumen', markdown: true, rows: 3 },
          { key: 'body', label: 'Texto', markdown: true, rows: 8 },
        ]}
      />

      <StatusFields status={d.status} verified={d.verified} onStatus={(v) => set('status', v)} onVerified={(v) => set('verified', v)} />

      <FormError error={error} />
      <FormActions
        saving={saving}
        onCancel={onDone}
        submitLabel={existing ? 'Guardar cambios' : 'Crear tarjeta'}
        extra={
          existing && (
            <button type="button" onClick={onTrash} disabled={saving} className="rounded px-3 py-2 font-bold text-red-900 underline">
              Mandar a la papelera
            </button>
          )
        }
      />
    </form>
  );
}
