import type { LineageType } from "@/lib/schema";

/**
 * Lógica pura del linaje: textos, layout por generaciones y recorrido hacia las raíces.
 * Sin React ni Firebase, para poder probarla y usarla en servidor y cliente.
 */

export const LINEAGE_META: Record<
  LineageType,
  { label: string; plural: string; inverse: string; sentence: string }
> = {
  alumno_de: {
    label: "fue alumno/a de",
    plural: "Maestros/as",
    inverse: "Alumnos/as",
    sentence: "fue alumno/a de",
  },
  influencia: {
    label: "recibió la influencia de",
    plural: "Influencias",
    inverse: "Influyó en",
    sentence: "recibió la influencia de",
  },
  colega: {
    label: "fue colega / contemporáneo/a de",
    plural: "Colegas",
    inverse: "Colegas",
    sentence: "fue colega y contemporáneo/a de",
  },
  institucion: {
    label: "formó parte de",
    plural: "Instituciones",
    inverse: "Integrantes",
    sentence: "formó parte de",
  },
};

export type GraphPerson = {
  slug: string;
  name: string;
  kind: "persona" | "institucion";
  branch: "principal" | "secundaria" | "argentina";
  born?: number | null;
  died?: number | null;
  bornLabel?: string;
  diedLabel?: string;
  roles: string[];
  bio?: string;
  country?: string;
  photoUrl?: string | null;
  photoAlt?: string;
  status?: "draft" | "published";
  verified?: boolean;
};

export type GraphEdge = {
  id: string;
  from: string;
  to: string;
  type: LineageType;
  note?: string;
  status?: "draft" | "published";
  verified?: boolean;
};

export const NODE_W = 212;
export const NODE_H = 104;
const GAP_X = 56;
const GAP_Y = 96;
const STEP_X = NODE_W + GAP_X;
const STEP_Y = NODE_H + GAP_Y;

const BRANCH_ORDER = { secundaria: 0, principal: 1, argentina: 2 } as const;

/** Sólo aristas entre personas que existen (y no consigo mismas). */
export function validEdges(
  people: GraphPerson[],
  edges: GraphEdge[],
): GraphEdge[] {
  const ids = new Set(people.map((p) => p.slug));
  return edges.filter(
    (e) => e.from !== e.to && ids.has(e.from) && ids.has(e.to),
  );
}

/** Instituciones que tienen alumnos/as: van debajo de quienes las fundaron o dirigieron. */
function teachingInstitutions(
  people: GraphPerson[],
  edges: GraphEdge[],
): Set<string> {
  const inst = new Set(
    people.filter((p) => p.kind === "institucion").map((p) => p.slug),
  );
  return new Set(
    edges
      .filter((e) => e.type === "alumno_de" && inst.has(e.to))
      .map((e) => e.to),
  );
}

/** Generación (fila) de cada persona: maestros arriba, alumnos abajo; colegas en la misma fila. */
export function computeRanks(
  people: GraphPerson[],
  edges: GraphEdge[],
): Map<string, number> {
  const rank = new Map(people.map((p) => [p.slug, 0]));
  const teaching = teachingInstitutions(people, edges);
  const get = (id: string) => rank.get(id) ?? 0;
  // Relajación iterativa con tope (tolera ciclos por datos mal cargados).
  for (let i = 0; i < people.length + 5; i++) {
    let changed = false;
    const lift = (id: string, min: number) => {
      if (get(id) < min) {
        rank.set(id, min);
        changed = true;
      }
    };
    for (const e of edges) {
      if (e.type === "alumno_de" || e.type === "influencia")
        lift(e.from, get(e.to) + 1);
      else if (e.type === "colega") {
        const m = Math.max(get(e.from), get(e.to));
        lift(e.from, m);
        lift(e.to, m);
      } else if (e.type === "institucion" && teaching.has(e.to))
        lift(e.to, get(e.from) + 1);
    }
    if (!changed) break;
  }
  // Instituciones sin alumnos/as: al costado de su integrante más antiguo.
  for (const p of people) {
    if (p.kind !== "institucion" || teaching.has(p.slug)) continue;
    const members = edges
      .filter((e) => e.type === "institucion" && e.to === p.slug)
      .map((e) => get(e.from));
    if (members.length) rank.set(p.slug, Math.min(...members));
  }
  return rank;
}

export type LayoutGroup = {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
};
export type Layout = {
  positions: Map<string, { x: number; y: number }>;
  ranks: Map<string, number>;
  /** Personas sin relaciones cargadas: se muestran agrupadas al costado. */
  loose: string[];
  groups: LayoutGroup[];
};

/** Ubica a cada persona: filas por generación y orden por baricentro para que las líneas se crucen poco. */
export function layoutLineage(
  people: GraphPerson[],
  rawEdges: GraphEdge[],
  direction: "TB" | "LR" = "TB",
): Layout {
  const edges = validEdges(people, rawEdges);
  const linked = new Set(edges.flatMap((e) => [e.from, e.to]));
  const connected = people.filter((p) => linked.has(p.slug));
  const loosePeople = people.filter((p) => !linked.has(p.slug));
  const ranks = computeRanks(connected, edges);
  const byId = new Map(people.map((p) => [p.slug, p]));

  const rows = new Map<number, string[]>();
  for (const p of connected) {
    const r = ranks.get(p.slug) ?? 0;
    rows.set(r, [...(rows.get(r) ?? []), p.slug]);
  }
  const rankList = [...rows.keys()].sort((a, b) => a - b);
  const initial = (a: string, b: string) => {
    const pa = byId.get(a)!;
    const pb = byId.get(b)!;
    return (
      BRANCH_ORDER[pa.branch] - BRANCH_ORDER[pb.branch] ||
      (pa.born ?? 9999) - (pb.born ?? 9999) ||
      pa.name.localeCompare(pb.name, "es")
    );
  };

  // Vecinos "de arriba" de cada nodo (maestros, influencias, fundadores) para el baricentro.
  const teaching = teachingInstitutions(people, edges);
  const parents = new Map<string, string[]>();
  const peers = new Map<string, string[]>();
  const add = (m: Map<string, string[]>, k: string, v: string) =>
    m.set(k, [...(m.get(k) ?? []), v]);
  for (const e of edges) {
    if (e.type === "alumno_de" || e.type === "influencia")
      add(parents, e.from, e.to);
    else if (e.type === "institucion" && teaching.has(e.to))
      add(parents, e.to, e.from);
    else {
      add(peers, e.from, e.to);
      add(peers, e.to, e.from);
    }
  }

  const x = new Map<string, number>();
  for (const r of rankList) {
    const ids = rows.get(r)!;
    const desired = new Map<string, number>();
    for (const id of ids) {
      const ps = (parents.get(id) ?? []).filter((p) => x.has(p));
      if (ps.length)
        desired.set(id, ps.reduce((s, p) => s + x.get(p)!, 0) / ps.length);
    }
    // Quien no tiene maestros ubicados se acomoda junto a su colega o institución.
    for (const id of ids) {
      if (desired.has(id)) continue;
      const peer = (peers.get(id) ?? []).find(
        (p) => desired.has(p) || x.has(p),
      );
      if (peer)
        desired.set(
          id,
          (desired.get(peer) ?? x.get(peer)!) +
            (initial(id, peer) < 0 ? -0.5 : 0.5) * STEP_X,
        );
    }
    const ordered = [...ids].sort((a, b) => {
      const da = desired.get(a);
      const db = desired.get(b);
      if (da !== undefined && db !== undefined && da !== db) return da - db;
      return initial(a, b);
    });
    // Sin solaparse: se respeta el orden y la separación mínima, y se centra sobre lo deseado.
    const pos: number[] = [];
    ordered.forEach((id, i) => {
      const want = desired.get(id) ?? (i === 0 ? 0 : pos[i - 1] + STEP_X);
      pos.push(i === 0 ? want : Math.max(want, pos[i - 1] + STEP_X));
    });
    const withWish = ordered
      .map((id, i) => [desired.get(id), pos[i]] as const)
      .filter(([d]) => d !== undefined);
    if (withWish.length) {
      const shift =
        withWish.reduce((s, [d, p]) => s + (d! - p), 0) / withWish.length;
      for (let i = 0; i < pos.length; i++) pos[i] += shift;
    } else {
      const mid = (pos[0] + pos[pos.length - 1]) / 2;
      for (let i = 0; i < pos.length; i++) pos[i] -= mid;
    }
    ordered.forEach((id, i) => x.set(id, pos[i]));
  }

  // TB: generaciones de arriba hacia abajo. LR: de izquierda a derecha (como una línea de tiempo).
  const LR_STEP_X = NODE_W + 96;
  const LR_STEP_Y = NODE_H + 36;
  const positions = new Map<string, { x: number; y: number }>();
  for (const p of connected) {
    const cross = x.get(p.slug) ?? 0;
    const r = ranks.get(p.slug) ?? 0;
    positions.set(
      p.slug,
      direction === "TB"
        ? { x: Math.round(cross), y: r * STEP_Y }
        : { x: r * LR_STEP_X, y: Math.round((cross / STEP_X) * LR_STEP_Y) },
    );
  }

  // Personas sin relaciones: grillas por rama, al costado (TB) o debajo (LR) del árbol.
  const groups: LayoutGroup[] = [];
  const all = [...positions.values()];
  const maxX = all.length ? Math.max(...all.map((p) => p.x)) : -STEP_X;
  const maxY = all.length ? Math.max(...all.map((p) => p.y)) : -STEP_Y;
  const minX = all.length ? Math.min(...all.map((p) => p.x)) : 0;
  let groupX = direction === "TB" ? maxX + STEP_X + GAP_X : minX;
  let nextY = direction === "TB" ? 0 : maxY + NODE_H + GAP_Y;
  const baseY = nextY;
  const GROUPS: {
    branch: GraphPerson["branch"][];
    id: string;
    label: string;
  }[] = [
    {
      branch: ["principal", "secundaria"],
      id: "grupo-otras",
      label: "Otras ramas · relaciones a completar",
    },
    {
      branch: ["argentina"],
      id: "grupo-argentina",
      label: "En Argentina · relaciones a completar",
    },
  ];
  for (const g of GROUPS) {
    const members = loosePeople
      .filter((p) => g.branch.includes(p.branch))
      .sort((a, b) => initial(a.slug, b.slug));
    if (!members.length) continue;
    const pad = 24;
    const head = 40;
    const cols = Math.min(direction === "TB" ? 2 : 4, members.length);
    const rowsN = Math.ceil(members.length / cols);
    let top = nextY;
    if (direction === "TB") {
      // A la altura de la primera persona conectada de esa rama, sin pisar el grupo anterior.
      const anchorRanks = connected
        .filter((p) => g.branch.includes(p.branch) && p.branch !== "principal")
        .map((p) => ranks.get(p.slug) ?? 0);
      top = Math.max(
        nextY,
        anchorRanks.length ? Math.min(...anchorRanks) * STEP_Y : 0,
      );
    }
    members.forEach((p, i) => {
      positions.set(p.slug, {
        x: groupX + pad + (i % cols) * STEP_X,
        y: top + head + pad + Math.floor(i / cols) * (NODE_H + 32),
      });
    });
    const width = pad * 2 + cols * STEP_X - GAP_X;
    const height = head + pad * 2 + rowsN * (NODE_H + 32) - 32;
    groups.push({ id: g.id, label: g.label, x: groupX, y: top, width, height });
    if (direction === "TB") {
      nextY = top + height + GAP_Y;
      if (nextY > (Math.max(...rankList, 0) + 1) * STEP_Y)
        groupX += width + GAP_X;
    } else {
      groupX += width + GAP_X;
      nextY = baseY;
    }
  }

  return { positions, ranks, loose: loosePeople.map((p) => p.slug), groups };
}

export type AncestryStep = {
  /** Personas que se suman al camino en este paso. */
  ids: string[];
  /** Aristas recorridas en este paso. */
  edgeIds: string[];
  /** Frases para narrar el paso. */
  sentences: string[];
};

/**
 * "Ver mi linaje": desde una persona hacia atrás (maestros, influencias, colegas,
 * fundadores de instituciones donde se estudió), por niveles, hasta las raíces.
 */
export function ancestry(
  start: string,
  people: GraphPerson[],
  rawEdges: GraphEdge[],
): AncestryStep[] {
  const edges = validEdges(people, rawEdges);
  const byId = new Map(people.map((p) => [p.slug, p]));
  const name = (id: string) => byId.get(id)?.name ?? id;
  if (!byId.has(start)) return [];
  const seen = new Set([start]);
  const steps: AncestryStep[] = [
    { ids: [start], edgeIds: [], sentences: [`Empieza en ${name(start)}.`] },
  ];
  let frontier = [start];

  const upward = (
    id: string,
  ): { next: string; edge: GraphEdge; sentence: string }[] => {
    const out: { next: string; edge: GraphEdge; sentence: string }[] = [];
    for (const e of edges) {
      if ((e.type === "alumno_de" || e.type === "influencia") && e.from === id)
        out.push({
          next: e.to,
          edge: e,
          sentence: `${name(e.from)} ${LINEAGE_META[e.type].sentence} ${name(e.to)}.`,
        });
      else if (e.type === "colega" && (e.from === id || e.to === id)) {
        const other = e.from === id ? e.to : e.from;
        out.push({
          next: other,
          edge: e,
          sentence: `${name(id)} ${LINEAGE_META.colega.sentence} ${name(other)}.`,
        });
      } else if (
        e.type === "institucion" &&
        e.to === id &&
        byId.get(id)?.kind === "institucion"
      )
        out.push({
          next: e.from,
          edge: e,
          sentence: `${name(e.from)} ${LINEAGE_META.institucion.sentence} ${name(e.to)}.`,
        });
    }
    return out;
  };

  while (frontier.length) {
    const step: AncestryStep = { ids: [], edgeIds: [], sentences: [] };
    for (const id of frontier) {
      for (const u of upward(id)) {
        if (seen.has(u.next)) {
          // Arista entre dos personas ya en el camino (p. ej., dos maestros colegas): se resalta igual.
          if (
            !step.edgeIds.includes(u.edge.id) &&
            !steps.some((s) => s.edgeIds.includes(u.edge.id))
          )
            step.edgeIds.push(u.edge.id);
          continue;
        }
        seen.add(u.next);
        step.ids.push(u.next);
        step.edgeIds.push(u.edge.id);
        step.sentences.push(u.sentence);
      }
    }
    if (!step.ids.length) break;
    steps.push(step);
    frontier = step.ids;
  }
  return steps;
}

/** Relaciones de una persona, agrupadas para la ficha. */
export function relationsOf(slug: string, edges: GraphEdge[]) {
  const out = {
    maestros: [] as GraphEdge[],
    alumnos: [] as GraphEdge[],
    influencias: [] as GraphEdge[],
    influyoEn: [] as GraphEdge[],
    colegas: [] as GraphEdge[],
    instituciones: [] as GraphEdge[],
    integrantes: [] as GraphEdge[],
  };
  for (const e of edges) {
    if (e.type === "alumno_de") {
      if (e.from === slug) out.maestros.push(e);
      if (e.to === slug) out.alumnos.push(e);
    } else if (e.type === "influencia") {
      if (e.from === slug) out.influencias.push(e);
      if (e.to === slug) out.influyoEn.push(e);
    } else if (e.type === "colega") {
      if (e.from === slug || e.to === slug) out.colegas.push(e);
    } else {
      if (e.from === slug) out.instituciones.push(e);
      if (e.to === slug) out.integrantes.push(e);
    }
  }
  return out;
}

/** "★ 1950 † 2021" con las etiquetas manuales si existen. */
export function lifeDates(
  p: Pick<GraphPerson, "born" | "died" | "bornLabel" | "diedLabel" | "kind">,
): string {
  const b = p.bornLabel || (p.born ? String(p.born) : "");
  const d = p.diedLabel || (p.died ? String(p.died) : "");
  if (p.kind === "institucion") return b ? `desde ${b}` : "";
  return [b && `★ ${b}`, d && `† ${d}`].filter(Boolean).join(" ");
}
