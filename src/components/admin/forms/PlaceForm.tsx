'use client';

import { deleteField } from 'firebase/firestore';
import { useState, type FormEvent } from 'react';
import { useAdminActions } from '@/lib/admin/actions';
import { useAdminData, useLive } from '@/lib/admin/AdminData';
import { byRoute } from '@/lib/map';
import { slugify } from '@/lib/plain';
import { placeSchema, type Place } from '@/lib/schema';
import { FormActions, FormError, Select, StatusFields, TextInput, toInt } from '../fields';

type Draft = Omit<Place, 'createdAt' | 'updatedAt' | 'deletedAt' | 'i18n'>;

const PREV = '__anterior';
const NONE = '__ninguna';

const toNum = (v: string) => {
  const n = parseFloat(v.replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};

/** Parada del mapa del viaje. */
export default function PlaceForm({ id, onDone }: { id?: string; onDone: () => void }) {
  const { places, ready } = useAdminData();
  const live = useLive('places');
  const actions = useAdminActions();
  const existing = id ? places.find((p) => p.id === id) : undefined;
  const nextOrder = Math.max(0, ...live.map((p) => p.routeOrder)) + 1;
  const [d, setD] = useState<Draft>(
    existing ?? {
      slug: '',
      name: '',
      lat: 0,
      lng: 0,
      description: '',
      yearFrom: null,
      yearTo: null,
      routeOrder: nextOrder,
      status: 'draft',
      verified: false,
    },
  );
  const [lat, setLat] = useState(existing ? String(existing.lat) : '');
  const [lng, setLng] = useState(existing ? String(existing.lng) : '');
  const [from, setFrom] = useState(existing?.routeFrom === undefined ? PREV : existing.routeFrom === null ? NONE : existing.routeFrom);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  if (id && !existing) return <p className="pb-6">{ready ? 'No se encontró la parada.' : 'Cargando…'}</p>;

  // Pegar "-34.60, -58.38" (como lo copia Google Maps) en la latitud completa las dos
  const onLat = (v: string) => {
    const pair = v.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (pair) {
      setLat(pair[1]);
      setLng(pair[2]);
    } else setLat(v);
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const slug = existing?.slug ?? slugify(d.name);
    const routeFrom = from === PREV ? undefined : from === NONE ? null : from;
    const parsed = placeSchema.safeParse({ ...d, slug, lat: toNum(lat), lng: toNum(lng), routeFrom });
    if (!parsed.success) {
      const i = parsed.error.issues[0];
      return setError(`Revisá «${i.path.join('.')}»: ${i.message}`);
    }
    setSaving(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- campos del servidor
      const { createdAt, updatedAt, deletedAt, ...data } = parsed.data;
      // Sin "routeFrom" = llega desde la anterior: hay que borrar el campo si existía
      const payload = routeFrom === undefined ? { ...data, routeFrom: deleteField() } : data;
      await actions.save('places', slug, existing ? payload : data, !existing);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  const others = live.filter((p) => p.id !== existing?.id).sort((a, b) => byRoute({ ...a, slug: a.id }, { ...b, slug: b.id }));

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <TextInput label="Nombre" value={d.name} onChange={(v) => set('name', v)} required placeholder="Ej.: Chicago" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput
          label="Latitud"
          value={lat}
          onChange={onLat}
          required
          hint="Podés pegar «latitud, longitud» de Google Maps acá."
          placeholder="-34.60"
        />
        <TextInput label="Longitud" value={lng} onChange={setLng} required placeholder="-58.38" />
      </div>
      <TextInput label="Descripción" value={d.description} onChange={(v) => set('description', v)} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextInput
          label="Desde (año)"
          type="number"
          value={d.yearFrom}
          onChange={(v) => set('yearFrom', toInt(v))}
          hint="Para el deslizador de época."
        />
        <TextInput label="Hasta (año)" type="number" value={d.yearTo} onChange={(v) => set('yearTo', toInt(v))} />
        <TextInput label="Orden en la ruta" type="number" value={d.routeOrder} onChange={(v) => set('routeOrder', toInt(v) ?? 0)} />
      </div>
      <Select
        label="La ruta llega desde"
        value={from}
        onChange={(v) => setFrom(v || PREV)}
        options={[
          { value: PREV, label: 'La parada anterior en el orden' },
          { value: NONE, label: 'Ninguna (empieza un recorrido)' },
          ...others.map((p) => ({ value: p.id, label: p.name })),
        ]}
        hint="Las rutas de la trata, por ejemplo, salen todas de África."
      />
      <StatusFields status={d.status} verified={d.verified} onStatus={(v) => set('status', v)} onVerified={(v) => set('verified', v)} />
      <p className="text-sm">Para vincular tarjetas a esta parada, elegila en el campo «Lugar» de cada tarjeta.</p>
      <FormError error={error} />
      <FormActions
        saving={saving}
        onCancel={onDone}
        submitLabel={existing ? 'Guardar cambios' : 'Crear parada'}
        extra={
          existing && (
            <button
              type="button"
              className="rounded px-3 py-2 font-bold text-red-900 underline"
              onClick={async () => {
                if (!confirm('¿Mandar la parada a la papelera?')) return;
                await actions.trash('places', existing.id);
                onDone();
              }}
            >
              Mandar a la papelera
            </button>
          )
        }
      />
    </form>
  );
}
