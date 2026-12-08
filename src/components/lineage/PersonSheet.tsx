import type { ReactNode } from "react";
import { Markdown } from "@/components/ui/Markdown";
import { CATEGORY_META } from "@/lib/categories";
import {
  lifeDates,
  relationsOf,
  type GraphEdge,
  type GraphPerson,
} from "@/lib/lineage";
import type { Category } from "@/lib/schema";

export type SheetEvent = {
  slug: string;
  title: string;
  dateLabel: string;
  category: Category;
  isDance: boolean;
};
export type SheetNote = { id: string; body: string };

type Props = {
  person: GraphPerson;
  edges: GraphEdge[];
  names: Map<string, string>;
  events: SheetEvent[];
  notes: SheetNote[];
  /** Cómo enlazar a otra persona (botón en el árbol, link en la página). */
  personLink: (slug: string, name: string) => ReactNode;
  eventLink: (e: SheetEvent) => ReactNode;
  headingId?: string;
  as?: "h1" | "h2";
  admin?: boolean;
  tools?: ReactNode;
};

/** Ficha de una persona o institución: datos, relaciones y sus tarjetas del tablero. */
export function PersonSheet({
  person: p,
  edges,
  names,
  events,
  notes,
  personLink,
  eventLink,
  headingId,
  as: H = "h2",
  admin,
  tools,
}: Props) {
  const rel = relationsOf(p.slug, edges);
  const other = (e: GraphEdge) => (e.from === p.slug ? e.to : e.from);
  const inst = p.kind === "institucion";
  const dates = lifeDates(p);

  const groups: [string, GraphEdge[]][] = [
    ["Maestros/as", rel.maestros],
    ["Alumnos/as", rel.alumnos],
    ["Colegas y contemporáneos/as", rel.colegas],
    ["Influencias", rel.influencias],
    ["Influyó en", rel.influyoEn],
    [
      inst ? "Integrantes" : "Instituciones",
      inst ? rel.integrantes : rel.instituciones,
    ],
  ];

  return (
    <article aria-labelledby={headingId} className="space-y-6">
      <header>
        <p className="text-sm font-bold text-kraft-900">
          {inst ? "Institución" : p.roles.join(" · ") || "Persona"}
          {p.country && ` · ${p.country}`}
        </p>
        <H
          id={headingId}
          tabIndex={-1}
          className="marker mt-1 text-3xl [text-wrap:balance] sm:text-4xl"
        >
          {p.name}
        </H>
        {dates && <p className="tabular mt-2 text-lg font-bold">{dates}</p>}
        {admin && (p.status === "draft" || !p.verified) && (
          <p className="mt-2 inline-block rounded-sm bg-ink px-2 py-0.5 text-sm font-bold text-paper">
            {p.status === "draft"
              ? "Borrador · no se ve en el sitio público"
              : "⚠ A verificar"}
          </p>
        )}
      </header>

      {tools}

      {p.bio && (
        <Markdown className="max-w-[65ch] text-[17px] leading-relaxed">
          {p.bio}
        </Markdown>
      )}

      {groups.some(([, list]) => list.length > 0) && (
        <section aria-label="Relaciones">
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {groups
              .filter(([, list]) => list.length > 0)
              .map(([label, list]) => (
                <div key={label}>
                  <dt className="text-sm font-bold tracking-wide text-kraft-900 uppercase">
                    {label}
                  </dt>
                  <dd className="mt-1">
                    <ul className="space-y-1">
                      {list.map((e) => (
                        <li key={e.id}>
                          {personLink(
                            other(e),
                            names.get(other(e)) ?? other(e),
                          )}
                          {admin &&
                            (e.status === "draft" || e.verified === false) && (
                              <span className="ml-1.5 text-sm font-bold">
                                {e.status === "draft" ? "(borrador ⚠)" : "⚠"}
                              </span>
                            )}
                          {e.note && (
                            <span className="block text-sm text-kraft-900">
                              {e.note}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
          </dl>
        </section>
      )}

      {events.length > 0 && (
        <section
          aria-labelledby={headingId ? `${headingId}-tarjetas` : undefined}
        >
          <h3
            id={headingId ? `${headingId}-tarjetas` : undefined}
            className="marker text-xl"
          >
            En el tablero
          </h3>
          <ul className="mt-3 space-y-2">
            {events.map((e) => (
              <li key={e.slug} className="flex items-baseline gap-2">
                <span
                  aria-hidden
                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${CATEGORY_META[e.category].dot}`}
                />
                <span className="min-w-0">
                  <span className="tabular mr-2 text-sm font-bold text-kraft-900">
                    {e.dateLabel}
                  </span>
                  {eventLink(e)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {notes.length > 0 && (
        <section aria-label="Notas">
          <h3 className="marker text-xl">Notas</h3>
          <ul className="mt-3 space-y-3">
            {notes.map((n) => (
              <li key={n.id} className="bg-paper/80 p-3 shadow-sm">
                <Markdown>{n.body}</Markdown>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
