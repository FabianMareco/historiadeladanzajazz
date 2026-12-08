"use client";

import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getStraightPath,
  type Edge,
  type EdgeProps,
} from "@xyflow/react";
import { memo } from "react";
import type { LineageType } from "@/lib/schema";

export type ThreadEdgeData = {
  type: LineageType;
  main: boolean;
  /** Recorrido de "Ver mi linaje": 'path' resalta, 'dim' apaga. */
  trace: "idle" | "dim" | "path";
  draft: boolean;
  unverified: boolean;
  admin: boolean;
  straight: boolean;
  /** Salta generaciones: se curva para no pasar por encima de otras tarjetas. */
  bow: null | "LR" | "TB";
  label: string;
};
export type ThreadFlowEdge = Edge<ThreadEdgeData, "thread">;

const LIFT = 104;

/** Arco que sale y entra en la dirección del árbol pero pasa por arriba (o al costado) de las tarjetas. */
function bowPath(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  dir: "LR" | "TB",
): [string, number, number] {
  if (dir === "LR") {
    const dx = (tx - sx) * 0.35;
    const top = Math.min(sy, ty) - LIFT;
    return [
      `M${sx},${sy} C${sx + dx},${top} ${tx - dx},${top} ${tx},${ty}`,
      (sx + tx) / 2,
      top + LIFT * 0.25,
    ];
  }
  const dy = (ty - sy) * 0.35;
  const side = Math.max(sx, tx) + LIFT * 1.6;
  return [
    `M${sx},${sy} C${side},${sy + dy} ${side},${ty - dy} ${tx},${ty}`,
    side - LIFT * 0.4,
    (sy + ty) / 2,
  ];
}

/**
 * Hilos del tablero: rojo para la línea principal, grafito para el resto.
 * alumno/a de = hilo lleno con flecha · influencia = punteado con flecha ·
 * colega = doble, sin flecha · institución = trazo fino de lápiz.
 */
function ThreadEdgeImpl(props: EdgeProps<ThreadFlowEdge>) {
  const {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    data,
    markerEnd,
    markerStart,
  } = props;
  if (!data) return null;
  const [path, labelX, labelY] = data.bow
    ? bowPath(sourceX, sourceY, targetX, targetY, data.bow)
    : data.straight
      ? getStraightPath({ sourceX, sourceY, targetX, targetY })
      : getBezierPath({
          sourceX,
          sourceY,
          targetX,
          targetY,
          sourcePosition,
          targetPosition,
          curvature: 0.35,
        });

  const color = data.main ? "var(--color-thread)" : "var(--color-graphite)";
  const width = data.main ? 3 : data.type === "institucion" ? 1.5 : 2;
  const opacity = data.trace === "dim" ? 0.16 : data.draft ? 0.55 : 1;
  const dash =
    data.type === "influencia"
      ? "2 7"
      : data.draft
        ? "8 6"
        : data.type === "institucion"
          ? "1 4"
          : undefined;
  const common = {
    transition:
      "opacity 300ms var(--ease-out), stroke-width 300ms var(--ease-out)",
    opacity,
  };

  return (
    <>
      {data.type === "colega" ? (
        <>
          {/* Doble línea: trazo ancho y un hilo de papel encima */}
          <BaseEdge
            id={id}
            path={path}
            interactionWidth={16}
            style={{ ...common, stroke: color, strokeWidth: width + 4 }}
          />
          <path
            d={path}
            fill="none"
            style={{
              ...common,
              stroke: "var(--color-kraft-300)",
              strokeWidth: width - 0.5,
            }}
          />
        </>
      ) : (
        <BaseEdge
          id={id}
          path={path}
          markerEnd={markerEnd}
          markerStart={markerStart}
          interactionWidth={16}
          style={{
            ...common,
            stroke: color,
            strokeWidth: data.trace === "path" ? width + 1.5 : width,
            strokeDasharray: dash,
            strokeLinecap: "round",
          }}
        />
      )}
      {data.admin && (data.unverified || data.draft) && (
        <EdgeLabelRenderer>
          <span
            className="nodrag nopan pointer-events-auto absolute rounded-sm bg-ink px-1.5 py-0.5 text-[11px] font-bold text-paper"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
            title={data.label}
          >
            {data.draft ? "Borrador ⚠" : "⚠"}
          </span>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const ThreadEdge = memo(ThreadEdgeImpl);
