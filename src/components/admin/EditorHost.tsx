'use client';

import dynamic from 'next/dynamic';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export type EditorRequest =
  | { kind: 'event'; id?: string }
  | { kind: 'media'; mediaType: 'image' | 'video' | 'material'; eventId?: string }
  | { kind: 'note'; id?: string; eventId?: string; personId?: string }
  | { kind: 'source'; id?: string }
  | { kind: 'person'; id?: string }
  | { kind: 'relation'; id?: string; from?: string }
  | { kind: 'place'; id?: string }
  | { kind: 'style'; id?: string }
  | { kind: 'page'; id: string };

type EditorContextValue = { open: (r: EditorRequest) => void };

const EditorContext = createContext<EditorContextValue>({ open: () => undefined });

export const useEditor = () => useContext(EditorContext);

// Los formularios sólo se descargan cuando un admin los abre
const EventForm = dynamic(() => import('./forms/EventForm'));
const MediaForm = dynamic(() => import('./forms/MediaForm'));
const NoteForm = dynamic(() => import('./forms/NoteForm'));
const SourceForm = dynamic(() => import('./forms/SourceForm'));
const PersonForm = dynamic(() => import('./forms/PersonForm'));
const RelationForm = dynamic(() => import('./forms/RelationForm'));
const PlaceForm = dynamic(() => import('./forms/PlaceForm'));
const StyleForm = dynamic(() => import('./forms/StyleForm'));
const PageForm = dynamic(() => import('./forms/PageForm'));

const TITLES: Record<EditorRequest['kind'], [string, string]> = {
  event: ['Nueva tarjeta', 'Editar tarjeta'],
  media: ['Agregar', 'Agregar'],
  note: ['Nueva nota', 'Editar nota'],
  source: ['Nueva fuente', 'Editar fuente'],
  person: ['Nueva persona', 'Editar persona'],
  relation: ['Nueva relación', 'Editar relación'],
  place: ['Nueva parada del mapa', 'Editar parada'],
  style: ['Nuevo estilo', 'Editar estilo'],
  page: ['Editar texto', 'Editar texto'],
};

const MEDIA_TITLES = { image: 'Agregar foto', video: 'Agregar video', material: 'Agregar material' } as const;

export function EditorHost({ children }: { children: ReactNode }) {
  // Pila de editores: abrir "nueva persona" desde una tarjeta no cierra la tarjeta.
  const [stack, setStack] = useState<{ key: number; request: EditorRequest }[]>([]);
  const open = useCallback((request: EditorRequest) => setStack((s) => [...s, { key: Date.now(), request }]), []);
  const closeKey = useCallback((key: number) => setStack((s) => s.filter((x) => x.key !== key)), []);
  const value = useMemo(() => ({ open }), [open]);

  return (
    <EditorContext.Provider value={value}>
      {children}
      {stack.map(({ key, request }) => (
        <EditorPanel key={key} request={request} onClose={() => closeKey(key)} />
      ))}
    </EditorContext.Provider>
  );
}

function EditorPanel({ request, onClose: close }: { request: EditorRequest; onClose: () => void }) {
  return (
        <EditorDialog
          title={
            request.kind === 'media'
              ? MEDIA_TITLES[request.mediaType]
              : TITLES[request.kind]['id' in request && request.id ? 1 : 0]
          }
          onClose={close}
        >
          {request.kind === 'event' && <EventForm id={request.id} onDone={close} />}
          {request.kind === 'media' && <MediaForm mediaType={request.mediaType} eventId={request.eventId} onDone={close} />}
          {request.kind === 'note' && <NoteForm id={request.id} eventId={request.eventId} personId={request.personId} onDone={close} />}
          {request.kind === 'source' && <SourceForm id={request.id} onDone={close} />}
          {request.kind === 'person' && <PersonForm id={request.id} onDone={close} />}
          {request.kind === 'relation' && <RelationForm id={request.id} from={request.from} onDone={close} />}
          {request.kind === 'place' && <PlaceForm id={request.id} onDone={close} />}
          {request.kind === 'style' && <StyleForm id={request.id} onDone={close} />}
          {request.kind === 'page' && <PageForm id={request.id} onDone={close} />}
        </EditorDialog>
  );
}

function EditorDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (confirm('¿Cerrar sin guardar?')) onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-ink/60 sm:m-auto sm:h-auto sm:max-h-[94dvh] sm:w-[min(46rem,96vw)]"
    >
      <div className="flex h-full flex-col overflow-y-auto bg-paper px-5 pt-5 shadow-2xl sm:max-h-[94dvh] sm:px-8">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="marker text-2xl sm:text-3xl">{title}</h2>
          <button
            type="button"
            onClick={() => confirm('¿Cerrar sin guardar?') && onClose()}
            className="rounded border-2 border-ink px-3 py-1 text-sm font-bold"
          >
            Cerrar ✕
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
