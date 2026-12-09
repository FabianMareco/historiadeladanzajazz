'use client';

import { useMemo, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { useAdminData, useLive } from '@/lib/admin/AdminData';
import { matchesQuery } from '@/lib/search';
import { useEditor, type EditorRequest } from '../EditorHost';

type Tab = 'pendientes' | 'personas' | 'relaciones' | 'fuentes' | 'paradas' | 'estilos' | 'notas';

const LINEAGE_LABEL = { alumno_de: 'alumno/a de', influencia: 'influencia de', colega: 'colega de', institucion: 'formó parte de' } as const;

export function ContentPanel() {
  const { ready } = useAdminData();
  const events = useLive('events');
  const people = useLive('people');
  const sources = useLive('sources');
  const lineage = useLive('lineage');
  const notes = useLive('notes');
  const places = useLive('places');
  const styles = useLive('styles');
  const editor = useEditor();
  const [tab, setTab] = useState<Tab>('pendientes');
  const [q, setQ] = useState('');

  const personName = (id: string) => people.find((p) => p.id === id)?.name ?? id;
  const eventTitle = (id?: string | null) => events.find((e) => e.id === id)?.title;

  const rows = useMemo(() => {
    type Row = { key: string; title: string; meta: string; draft: boolean; verified: boolean | null; edit: EditorRequest; href?: string };
    const all: Record<Tab, Row[]> = {
      pendientes: [
        ...events.filter((e) => e.status === 'draft' || !e.verified).map((e) => ({ key: `e-${e.id}`, title: e.title, meta: `Tarjeta · ${e.dateLabel || 'sin fecha'}`, draft: e.status === 'draft', verified: e.verified, edit: { kind: 'event', id: e.id } as EditorRequest, href: `/evento/${e.id}` })),
        ...people.filter((p) => p.status === 'draft' || !p.verified).map((p) => ({ key: `p-${p.id}`, title: p.name, meta: 'Persona', draft: p.status === 'draft', verified: p.verified, edit: { kind: 'person', id: p.id } as EditorRequest })),
        ...lineage.filter((l) => l.status === 'draft' || !l.verified).map((l) => ({ key: `l-${l.id}`, title: `${personName(l.from)} → ${personName(l.to)}`, meta: `Relación · ${LINEAGE_LABEL[l.type]}`, draft: l.status === 'draft', verified: l.verified, edit: { kind: 'relation', id: l.id } as EditorRequest })),
        ...places.filter((p) => p.status === 'draft' || !p.verified).map((p) => ({ key: `pl-${p.id}`, title: p.name, meta: 'Parada del mapa', draft: p.status === 'draft', verified: p.verified, edit: { kind: 'place', id: p.id } as EditorRequest, href: `/mapa?parada=${p.id}` })),
        ...sources.filter((s) => s.status === 'draft' || !s.verified).map((s) => ({ key: `s-${s.id}`, title: s.apa.replace(/\*/g, ''), meta: 'Fuente', draft: s.status === 'draft', verified: s.verified, edit: { kind: 'source', id: s.id } as EditorRequest })),
      ],
      personas: people
        .map((p) => ({ key: p.id, title: p.name, meta: [p.kind === 'institucion' ? 'Institución' : null, p.born ? `★ ${p.born}` : null, p.died ? `† ${p.died}` : null].filter(Boolean).join(' · ') || '—', draft: p.status === 'draft', verified: p.verified, edit: { kind: 'person', id: p.id } as EditorRequest }))
        .sort((a, b) => a.title.localeCompare(b.title, 'es')),
      relaciones: lineage.map((l) => ({ key: l.id, title: `${personName(l.from)} — ${LINEAGE_LABEL[l.type]} — ${personName(l.to)}`, meta: l.note || '', draft: l.status === 'draft', verified: l.verified, edit: { kind: 'relation', id: l.id } as EditorRequest })),
      fuentes: sources.map((s) => ({ key: s.id, title: s.apa.replace(/\*/g, ''), meta: s.type, draft: s.status === 'draft', verified: s.verified, edit: { kind: 'source', id: s.id } as EditorRequest })),
      paradas: [...places]
        .sort((a, b) => a.routeOrder - b.routeOrder)
        .map((p) => ({ key: p.id, title: `${p.routeOrder}. ${p.name}`, meta: [p.yearFrom, p.yearTo].filter((y) => y != null).join('–') || '—', draft: p.status === 'draft', verified: p.verified, edit: { kind: 'place', id: p.id } as EditorRequest })),
      estilos: [...styles]
        .sort((a, b) => a.order - b.order)
        .map((st) => ({ key: st.id, title: st.name, meta: st.traits.slice(0, 3).join(' · ') || '—', draft: st.status === 'draft', verified: st.verified, edit: { kind: 'style', id: st.id } as EditorRequest, href: '/estilos' })),
      notas: notes.map((n) => ({ key: n.id, title: n.body.slice(0, 120), meta: `${n.visibility === 'private' ? 'Privada' : 'Pública'} · ${eventTitle(n.eventId) ?? (n.personId ? personName(n.personId) : '')}`, draft: false, verified: null, edit: { kind: 'note', id: n.id } as EditorRequest })),
    };
    return all[tab].filter((r) => matchesQuery(`${r.title} ${r.meta}`, q));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- personName/eventTitle derivan de people/events
  }, [tab, q, events, people, sources, lineage, notes, places, styles]);

  const NEW: Partial<Record<Tab, [string, EditorRequest]>> = {
    personas: ['+ Persona', { kind: 'person' }],
    relaciones: ['+ Relación', { kind: 'relation' }],
    fuentes: ['+ Fuente', { kind: 'source' }],
    paradas: ['+ Parada', { kind: 'place' }],
    estilos: ['+ Estilo', { kind: 'style' }],
    notas: ['+ Nota', { kind: 'note' }],
  };
  const TABS: [Tab, string][] = [
    ['pendientes', 'Pendientes'],
    ['personas', `Personas (${people.length})`],
    ['relaciones', `Relaciones (${lineage.length})`],
    ['fuentes', `Fuentes (${sources.length})`],
    ['paradas', `Paradas (${places.length})`],
    ['estilos', `Estilos (${styles.length})`],
    ['notas', `Notas (${notes.length})`],
  ];

  if (!ready) return <p>Cargando contenido…</p>;

  return (
    <section aria-labelledby="contenido-admin" className="space-y-4">
      <h2 id="contenido-admin" className="marker text-3xl">
        Contenido
      </h2>
      <p>
        {events.filter((e) => e.status === 'published').length} tarjetas publicadas · {events.filter((e) => e.status === 'draft').length} borradores ·{' '}
        {events.filter((e) => !e.verified).length} a verificar. Las tarjetas se editan desde el{' '}
        <Link href="/tablero" className="font-bold underline">
          tablero
        </Link>
        .
      </p>
      <div role="tablist" aria-label="Secciones" className="flex flex-wrap gap-2">
        {TABS.map(([t, label]) => (
          <button key={t} role="tab" type="button" aria-selected={tab === t} onClick={() => setTab(t)} className="rounded border-2 border-ink px-3 py-1 font-bold aria-selected:bg-ink aria-selected:text-paper">
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <input type="search" aria-label="Filtrar" placeholder="Filtrar…" value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 rounded border-2 border-ink bg-white px-3 py-1.5" />
        {NEW[tab] && (
          <button type="button" onClick={() => editor.open(NEW[tab]![1])} className="marker rounded bg-ink px-4 py-1.5 text-paper">
            {NEW[tab]![0]}
          </button>
        )}
      </div>
      <ul role="tabpanel" className="divide-y divide-ink/15 rounded bg-paper/80">
        {rows.map((r) => (
          <li key={r.key} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="font-bold">{r.title}</p>
              <p className="text-sm text-kraft-900">
                {r.meta}
                {r.draft && ' · Borrador'}
                {r.verified === false && ' · ⚠ A verificar'}
              </p>
            </div>
            {r.href && (
              <Link href={r.href} className="text-sm underline">
                Ver
              </Link>
            )}
            <button type="button" onClick={() => editor.open(r.edit)} className="rounded border-2 border-ink px-3 py-1 text-sm font-bold">
              ✎ Editar
            </button>
          </li>
        ))}
        {!rows.length && <li className="px-3 py-4 text-kraft-900">{tab === 'pendientes' ? '¡Nada pendiente!' : 'Vacío.'}</li>}
      </ul>
    </section>
  );
}
