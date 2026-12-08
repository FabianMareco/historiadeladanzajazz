import { describe, expect, it } from "vitest";
import { seedLineage, seedPeople } from "@/content/seed";
import {
  ancestry,
  layoutLineage,
  NODE_H,
  NODE_W,
  type GraphEdge,
  type GraphPerson,
} from "@/lib/lineage";

const live = <T extends { status: string; deletedAt?: string | null }>(x: T) =>
  x.status === "published" && !x.deletedAt;
const toPerson = (p: (typeof seedPeople)[number]): GraphPerson => ({
  ...p,
  photoUrl: null,
});
const publicPeople = seedPeople.filter(live).map(toPerson);
const ids = new Set(publicPeople.map((p) => p.slug));
const publicEdges: GraphEdge[] = seedLineage
  .filter(live)
  .filter((e) => ids.has(e.from) && ids.has(e.to));
const has = (from: string, type: string, to: string) =>
  publicEdges.some((e) => e.from === from && e.type === type && e.to === to);

describe("linaje semilla", () => {
  it("ids únicos y personas existentes", () => {
    const all = new Set(seedPeople.map((p) => p.slug));
    expect(new Set(seedLineage.map((l) => l.id)).size).toBe(seedLineage.length);
    for (const l of seedLineage) {
      expect(all).toContain(l.from);
      expect(all).toContain(l.to);
    }
  });

  it("línea principal pública como la describe el proyecto", () => {
    expect(has("jack-cole", "alumno_de", "denishawn")).toBe(true);
    expect(has("matt-mattox", "alumno_de", "jack-cole")).toBe(true);
    expect(has("paul-steffens", "colega", "matt-mattox")).toBe(true);
    expect(has("noemi-coelho", "alumno_de", "paul-steffens")).toBe(true);
    expect(has("manuel-vallejos", "alumno_de", "noemi-coelho")).toBe(true);
    expect(has("cecilia-guterman", "alumno_de", "manuel-vallejos")).toBe(true);
    expect(has("fabian-mareco", "alumno_de", "cecilia-guterman")).toBe(true);
    expect(has("fabian-mareco", "alumno_de", "manuel-vallejos")).toBe(true);
  });

  it("Steffens no es alumno de Mattox y su relación con Cole no es pública", () => {
    expect(
      publicEdges.some(
        (e) => e.from === "paul-steffens" && e.type === "alumno_de",
      ),
    ).toBe(false);
    expect(
      publicEdges.some(
        (e) =>
          [e.from, e.to].includes("paul-steffens") &&
          [e.from, e.to].includes("jack-cole"),
      ),
    ).toBe(false);
    const steffensCole = seedLineage.find(
      (e) => e.from === "paul-steffens" && e.to === "jack-cole",
    );
    expect(steffensCole?.status).toBe("draft");
    expect(steffensCole?.verified).toBe(false);
  });
});

describe("ver mi linaje", () => {
  it("desde Fabián llega hasta las raíces de Denishawn", () => {
    const steps = ancestry("fabian-mareco", publicPeople, publicEdges);
    const order = steps.map((s) => s.ids);
    expect(order[0]).toEqual(["fabian-mareco"]);
    expect(order[1].sort()).toEqual(["cecilia-guterman", "manuel-vallejos"]);
    const reached = order.flat();
    for (const id of [
      "noemi-coelho",
      "paul-steffens",
      "matt-mattox",
      "jack-cole",
      "denishawn",
      "ruth-st-denis",
      "ted-shawn",
    ])
      expect(reached).toContain(id);
    // No baja hacia otras ramas ni a instituciones donde sólo se enseñó
    expect(reached).not.toContain("bob-fosse");
    expect(reached).not.toContain("una");
    const iSteffens = order.findIndex((s) => s.includes("paul-steffens"));
    const iMattox = order.findIndex((s) => s.includes("matt-mattox"));
    expect(iMattox).toBe(iSteffens + 1);
    expect(steps.flatMap((s) => s.sentences).join(" ")).toContain(
      "Paul Steffens fue colega y contemporáneo/a de Matt Mattox.",
    );
  });

  it("persona inexistente: sin pasos; ciclos no cuelgan", () => {
    expect(ancestry("nadie", publicPeople, publicEdges)).toEqual([]);
    const a: GraphPerson = {
      slug: "a",
      name: "A",
      kind: "persona",
      branch: "principal",
      roles: [],
    };
    const b: GraphPerson = { ...a, slug: "b", name: "B" };
    const cyc: GraphEdge[] = [
      { id: "1", from: "a", to: "b", type: "alumno_de" },
      { id: "2", from: "b", to: "a", type: "alumno_de" },
    ];
    expect(ancestry("a", [a, b], cyc).flatMap((s) => s.ids)).toEqual([
      "a",
      "b",
    ]);
    expect(layoutLineage([a, b], cyc).positions.size).toBe(2);
  });
});

describe("layout", () => {
  const layout = layoutLineage(publicPeople, publicEdges);
  const y = (id: string) => layout.positions.get(id)!.y;

  it("ubica a todas las personas, sin superponerse", () => {
    expect(layout.positions.size).toBe(publicPeople.length);
    const boxes = [...layout.positions.entries()];
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const [, p] = boxes[i];
        const [, q] = boxes[j];
        const overlap =
          Math.abs(p.x - q.x) < NODE_W && Math.abs(p.y - q.y) < NODE_H;
        expect(overlap, `${boxes[i][0]} / ${boxes[j][0]}`).toBe(false);
      }
  });

  it("maestros arriba de alumnos; colegas en la misma fila", () => {
    expect(y("ruth-st-denis")).toBeLessThan(y("denishawn"));
    expect(y("denishawn")).toBeLessThan(y("jack-cole"));
    expect(y("jack-cole")).toBeLessThan(y("matt-mattox"));
    expect(y("paul-steffens")).toBe(y("matt-mattox"));
    expect(y("noemi-coelho")).toBeGreaterThan(y("paul-steffens"));
    expect(y("cecilia-guterman")).toBeLessThan(y("fabian-mareco"));
    expect(y("una")).toBe(y("manuel-vallejos"));
  });

  it("las personas sin relaciones van agrupadas", () => {
    expect(layout.loose).toContain("luigi");
    expect(layout.loose).toContain("rodolfo-olguin");
    expect(layout.groups.length).toBeGreaterThan(0);
  });
});

describe("layout horizontal (pantallas anchas)", () => {
  const layout = layoutLineage(publicPeople, publicEdges, "LR");
  it("generaciones de izquierda a derecha, sin superponerse", () => {
    const x = (id: string) => layout.positions.get(id)!.x;
    expect(x("denishawn")).toBeLessThan(x("jack-cole"));
    expect(x("paul-steffens")).toBe(x("matt-mattox"));
    expect(x("cecilia-guterman")).toBeLessThan(x("fabian-mareco"));
    const boxes = [...layout.positions.values()];
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++)
        expect(
          Math.abs(boxes[i].x - boxes[j].x) < NODE_W &&
            Math.abs(boxes[i].y - boxes[j].y) < NODE_H,
        ).toBe(false);
  });
});
