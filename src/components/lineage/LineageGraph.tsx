"use client";

import "@xyflow/react/dist/base.css";
import {
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
} from "react";
import {
  layoutLineage,
  NODE_H,
  NODE_W,
  validEdges,
  LINEAGE_META,
  type GraphEdge,
  type GraphPerson,
} from "@/lib/lineage";
import {
  GroupNode,
  PersonNode,
  type GroupFlowNode,
  type PersonFlowNode,
  type TraceState,
} from "./PersonNode";
import { ThreadEdge, type ThreadFlowEdge } from "./ThreadEdge";

export type Trace = {
  ids: Set<string>;
  edgeIds: Set<string>;
  current: string[];
} | null;
export type CameraTarget = {
  ids: string[] | "all";
  key: number;
  maxZoom?: number;
} | null;

type Props = {
  people: GraphPerson[];
  edges: GraphEdge[];
  admin: boolean;
  selected: string | null;
  onSelect: (slug: string) => void;
  trace: Trace;
  camera: CameraTarget;
  /** Personas para el primer encuadre (la línea principal). */
  initialIds: string[];
};

const nodeTypes = { person: PersonNode, "group-box": GroupNode };
const edgeTypes = { thread: ThreadEdge };

const ARIA = {
  "controls.ariaLabel": "Controles del árbol",
  "controls.zoomIn.ariaLabel": "Acercar",
  "controls.zoomOut.ariaLabel": "Alejar",
  "controls.fitView.ariaLabel": "Ver el árbol completo",
  "controls.interactive.ariaLabel": "Bloquear o desbloquear",
  "node.a11yDescription.default": "",
  "node.a11yDescription.keyboardDisabled": "",
  "edge.a11yDescription.default": "",
  "handle.ariaLabel": "",
};

const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Graph({
  people,
  edges: rawEdges,
  admin,
  selected,
  onSelect,
  trace,
  camera,
  initialIds,
}: Props) {
  const flow = useReactFlow();
  const wrap = useRef<HTMLDivElement>(null);
  const edges = useMemo(() => validEdges(people, rawEdges), [people, rawEdges]);
  // Ancho: generaciones de izquierda a derecha; angosto (celular): de arriba hacia abajo.
  const [direction, setDirection] = useState<"TB" | "LR">(() =>
    window.innerWidth >= 900 ? "LR" : "TB",
  );
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setDirection(entry.contentRect.width >= 900 ? "LR" : "TB"),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const layout = useMemo(
    () => layoutLineage(people, edges, direction),
    [people, edges, direction],
  );
  const byId = useMemo(() => new Map(people.map((p) => [p.slug, p])), [people]);

  const nodes = useMemo<Node[]>(() => {
    const out: (PersonFlowNode | GroupFlowNode)[] = layout.groups.map((g) => ({
      id: g.id,
      type: "group-box",
      position: { x: g.x, y: g.y },
      data: { label: g.label, width: g.width, height: g.height },
      selectable: false,
      focusable: false,
      zIndex: -1,
    }));
    for (const p of people) {
      const pos = layout.positions.get(p.slug);
      if (!pos) continue;
      let state: TraceState = "idle";
      if (trace)
        state = trace.current.includes(p.slug)
          ? "current"
          : trace.ids.has(p.slug)
            ? "path"
            : "dim";
      out.push({
        id: p.slug,
        type: "person",
        position: pos,
        width: NODE_W,
        height: NODE_H,
        data: {
          person: p,
          main: p.branch === "principal",
          trace: state,
          selected: selected === p.slug,
          admin,
          onOpen: onSelect,
        },
        focusable: false,
        selectable: false,
      });
    }
    return out;
  }, [people, layout, trace, selected, admin, onSelect]);

  const flowEdges = useMemo<Edge[]>(() => {
    return edges.map((e): ThreadFlowEdge => {
      const a = layout.positions.get(e.from)!;
      const b = layout.positions.get(e.to)!;
      // Misma generación: hilo recto entre vecinos. Distinta: de quien enseña/influye/funda hacia quien aprende.
      const sameRank =
        (layout.ranks.get(e.from) ?? -1) === (layout.ranks.get(e.to) ?? -2);
      const along = (p: { x: number; y: number }) =>
        direction === "TB" ? p.y : p.x;
      const across = (p: { x: number; y: number }) =>
        direction === "TB" ? p.x : p.y;
      const [src, tgt] = sameRank
        ? across(a) <= across(b)
          ? [e.from, e.to]
          : [e.to, e.from]
        : along(a) <= along(b)
          ? [e.from, e.to]
          : [e.to, e.from];
      const flowsDown = (direction === "TB") !== sameRank;
      const main =
        byId.get(e.from)?.branch === "principal" &&
        byId.get(e.to)?.branch === "principal" &&
        e.type !== "influencia" &&
        e.status !== "draft";
      const color = main ? "#b3261e" : "#3d342b";
      // La flecha apunta a quien aprende o recibe la influencia (`from`).
      const arrow =
        e.type === "alumno_de" || e.type === "influencia"
          ? { type: MarkerType.ArrowClosed, color, width: 16, height: 16 }
          : undefined;
      return {
        id: e.id,
        type: "thread",
        source: src,
        target: tgt,
        sourceHandle: flowsDown ? "b" : "r",
        targetHandle: flowsDown ? "t" : "l",
        markerEnd: arrow && tgt === e.from ? arrow : undefined,
        markerStart: arrow && src === e.from ? arrow : undefined,
        focusable: false,
        selectable: false,
        zIndex: main ? 1 : 0,
        data: {
          type: e.type,
          main,
          trace: trace ? (trace.edgeIds.has(e.id) ? "path" : "dim") : "idle",
          draft: e.status === "draft",
          unverified: e.verified === false,
          admin,
          straight: sameRank,
          bow:
            !sameRank &&
            Math.abs(
              (layout.ranks.get(e.from) ?? 0) - (layout.ranks.get(e.to) ?? 0),
            ) > 1 &&
            Math.abs(across(a) - across(b)) < 8
              ? direction
              : null,
          label: `${byId.get(e.from)?.name} ${LINEAGE_META[e.type].label} ${byId.get(e.to)?.name}${e.note ? ` — ${e.note}` : ""}`,
        },
      };
    });
  }, [edges, layout, byId, trace, admin, direction]);

  // Cámara: encuadra lo pedido (paso del recorrido, persona elegida o todo).
  useEffect(() => {
    if (!camera) return;
    const ids =
      camera.ids === "all"
        ? undefined
        : camera.ids
            .filter((id) => layout.positions.has(id))
            .map((id) => ({ id }));
    if (ids && !ids.length) return;
    flow.fitView({
      nodes: ids,
      duration: reduced() ? 0 : 700,
      padding: 0.25,
      maxZoom: camera.maxZoom ?? 1.1,
    });
  }, [camera, flow, layout]);

  // Con teclado: si el foco cae en una tarjeta fuera de la vista, la trae.
  const onFocus = useCallback(
    (ev: FocusEvent<HTMLDivElement>) => {
      const el = (ev.target as HTMLElement).closest<HTMLElement>(
        ".react-flow__node",
      );
      const box = wrap.current?.getBoundingClientRect();
      if (!el || !box) return;
      const r = el.getBoundingClientRect();
      const inside =
        r.left >= box.left &&
        r.right <= box.right &&
        r.top >= box.top &&
        r.bottom <= box.bottom;
      if (inside) return;
      const pos = layout.positions.get(el.dataset.id ?? "");
      if (pos)
        flow.setCenter(pos.x + NODE_W / 2, pos.y + NODE_H / 2, {
          zoom: flow.getZoom(),
          duration: reduced() ? 0 : 300,
        });
    },
    [flow, layout],
  );

  return (
    <div ref={wrap} className="lineage-flow h-full w-full" onFocus={onFocus}>
      <ReactFlow
        nodes={nodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{
          nodes: initialIds
            .filter((id) => layout.positions.has(id))
            .map((id) => ({ id })),
          padding: 0.2,
          maxZoom: 1,
        }}
        minZoom={0.2}
        maxZoom={1.75}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable={false}
        edgesFocusable={false}
        elementsSelectable={false}
        zoomOnDoubleClick={false}
        ariaLabelConfig={ARIA}
        aria-label="Árbol del linaje"
      >
        <Controls
          showInteractive={false}
          position="bottom-right"
          className="lineage-controls"
        />
      </ReactFlow>
    </div>
  );
}

export default function LineageGraph(props: Props) {
  return (
    <ReactFlowProvider>
      <Graph {...props} />
    </ReactFlowProvider>
  );
}
