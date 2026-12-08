'use client';

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useState } from 'react';
import { useEditor } from '@/components/admin/EditorHost';
import { useAdminActions } from '@/lib/admin/actions';
import { orderBetween } from '@/lib/order';
import { BoardCard } from './BoardCard';
import type { BoardEvent } from './Board';

type Props = { events: BoardEvent[]; compact: boolean; admin: boolean; sortable: boolean };

export function CardRow({ events, compact, admin, sortable }: Props) {
  const listCls = `flex gap-x-5 gap-y-6 px-1 pt-3 ${
    compact ? 'flex-wrap gap-x-3 gap-y-4' : 'snap-x snap-mandatory overflow-x-auto pb-4 md:flex-wrap md:overflow-visible'
  }`;
  if (admin && sortable) return <SortableRow events={events} compact={compact} className={listCls} />;
  return (
    <ul className={listCls}>
      {events.map((e) => (
        <li key={e.slug} className="relative shrink-0">
          <BoardCard event={e} compact={compact} admin={admin} />
          {admin && <AdminCardTools event={e} />}
        </li>
      ))}
    </ul>
  );
}

function SortableRow({ events, compact, className }: { events: BoardEvent[]; compact: boolean; className: string }) {
  const actions = useAdminActions();
  const [error, setError] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = events.findIndex((e) => e.slug === active.id);
    const to = events.findIndex((e) => e.slug === over.id);
    const moved = arrayMove(events, from, to);
    const newOrder = orderBetween(moved[to - 1]?.order, moved[to + 1]?.order);
    try {
      setError(null);
      await actions.reorder(String(active.id), newOrder);
    } catch {
      setError('No se pudo guardar el nuevo orden.');
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: {
          draggable: 'Para mover una tarjeta, presioná espacio, movela con las flechas y soltala con espacio. Escape cancela.',
        },
      }}
    >
      <SortableContext items={events.map((e) => e.slug)} strategy={rectSortingStrategy}>
        <ul className={className}>
          {events.map((e) => (
            <SortableCard key={e.slug} event={e} compact={compact} />
          ))}
        </ul>
      </SortableContext>
      {error && <p role="alert" className="mt-2 font-bold text-red-900">{error}</p>}
    </DndContext>
  );
}

function SortableCard({ event, compact }: { event: BoardEvent; compact: boolean }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: event.slug });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`relative shrink-0 ${isDragging ? 'z-20 opacity-80' : ''}`}
    >
      <BoardCard event={event} compact={compact} admin />
      <AdminCardTools event={event}>
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Mover «${event.title}»`}
          title="Arrastrar para reordenar"
          className="flex h-8 w-8 cursor-grab touch-none items-center justify-center rounded-full border-2 border-ink bg-paper text-sm font-bold shadow active:cursor-grabbing"
        >
          ⠿
        </button>
      </AdminCardTools>
    </li>
  );
}

/** Lápiz (y otras herramientas) sobre la tarjeta. */
function AdminCardTools({ event, children }: { event: BoardEvent; children?: React.ReactNode }) {
  const editor = useEditor();
  return (
    <div className="absolute -right-2 -top-3 z-10 flex gap-1">
      {children}
      <button
        type="button"
        onClick={() => editor.open({ kind: 'event', id: event.slug })}
        aria-label={`Editar «${event.title}»`}
        title="Editar"
        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink bg-paper text-sm shadow hover:bg-kraft-100"
      >
        ✎
      </button>
    </div>
  );
}
