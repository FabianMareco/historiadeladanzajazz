'use client';

import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { memo, type CSSProperties } from 'react';
import { lifeDates, NODE_H, NODE_W, type GraphPerson } from '@/lib/lineage';
import { tiltFor } from '@/lib/tilt';

export type TraceState = 'idle' | 'dim' | 'path' | 'current';

export type PersonNodeData = {
  person: GraphPerson;
  main: boolean;
  trace: TraceState;
  selected: boolean;
  admin: boolean;
  onOpen: (slug: string) => void;
};
export type PersonFlowNode = Node<PersonNodeData, 'person'>;

const hidden = '!h-px !w-px !min-h-0 !min-w-0 !border-0 !bg-transparent';

function initials(name: string) {
  return name
    .replace(/\(.*\)/, '')
    .split(/\s+/)
    .filter((w) => w.length > 2 || /^[A-ZÁÉÍÓÚ]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
}

/** Fechas con ★ y †: los símbolos se leen como palabras en lectores de pantalla. */
function ReadableDates({ text }: { text: string }) {
  const words: Record<string, string> = { '★': 'nacimiento', '†': 'muerte' };
  return text.split(/([★†])/).map((part, i) =>
    words[part] ? (
      <span key={i}>
        <span aria-hidden>{part}</span>
        <span className="sr-only">{words[part]}</span>
      </span>
    ) : (
      part
    ),
  );
}

/** Persona o institución pinchada en el tablero del linaje. */
function PersonNodeImpl({ data }: NodeProps<PersonFlowNode>) {
  const { person: p, main, trace, selected, admin, onOpen } = data;
  const inst = p.kind === 'institucion';
  const dates = lifeDates(p);
  const tilt = trace === 'idle' ? tiltFor(p.slug, 1.6) : 0;
  const pending = admin && (p.status === 'draft' || !p.verified);

  return (
    <div
      className="lineage-node group relative"
      data-trace={trace}
      data-main={main || undefined}
      data-selected={selected || undefined}
      style={
        {
          width: NODE_W,
          height: NODE_H,
          '--tilt': `${tilt}deg`,
        } as CSSProperties
      }
    >
      <Handle type="target" position={Position.Top} id="t" className={hidden} isConnectable={false} />
      <Handle type="source" position={Position.Bottom} id="b" className={hidden} isConnectable={false} />
      <Handle type="source" position={Position.Right} id="r" className={hidden} isConnectable={false} />
      <Handle type="target" position={Position.Left} id="l" className={hidden} isConnectable={false} />

      <button
        type="button"
        onClick={() => onOpen(p.slug)}
        className={`lineage-card nodrag nopan flex h-full w-full items-center gap-3 p-2.5 text-left ${inst ? 'lineage-card--inst' : ''} ${
          p.status === 'draft' ? 'lineage-card--draft' : ''
        }`}
      >
        {inst ? (
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center bg-ink text-paper">
            <svg
              viewBox="0 0 32 32"
              className="h-8 w-8"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 12 16 5l12 7M7 13v11M13 13v11M19 13v11M25 13v11M4 27h24" />
            </svg>
          </span>
        ) : p.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- fotos de Storage, tamaño chico fijo
          <img src={p.photoUrl} alt="" className="h-16 w-12 shrink-0 object-cover grayscale-[35%]" loading="lazy" />
        ) : (
          <span aria-hidden className="lineage-avatar grid h-16 w-12 shrink-0 place-items-center">
            <span className="marker text-lg">{initials(p.name)}</span>
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-[15px] leading-tight font-bold [text-wrap:balance]">{p.name}</span>
          {dates && (
            <span className="tabular mt-1 block text-[13px] whitespace-nowrap text-kraft-900">
              <span className="sr-only">, </span>
              <ReadableDates text={dates} />
            </span>
          )}
          {!inst && p.roles.length > 0 && (
            <span className="mt-0.5 block truncate text-[12px] text-kraft-700">{p.roles.slice(0, 2).join(' · ')}</span>
          )}
        </span>
        <span className="sr-only">. Ver ficha</span>
      </button>
      {pending && (
        <span className="absolute -top-2.5 right-1 rounded-sm bg-ink px-1.5 py-0.5 text-[11px] font-bold text-paper">
          {p.status === 'draft' ? 'Borrador' : '⚠'}
        </span>
      )}
    </div>
  );
}

export const PersonNode = memo(PersonNodeImpl);

export type GroupNodeData = { label: string; width: number; height: number };
export type GroupFlowNode = Node<GroupNodeData, 'group-box'>;

/** Recuadro de lápiz para las personas sin relaciones cargadas todavía. */
function GroupNodeImpl({ data }: NodeProps<GroupFlowNode>) {
  return (
    <div className="lineage-group pointer-events-none" style={{ width: data.width, height: data.height }}>
      <span className="lineage-group__label">{data.label}</span>
    </div>
  );
}
export const GroupNode = memo(GroupNodeImpl);
