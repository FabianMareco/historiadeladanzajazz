import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type MdNode = { type: string; value?: string; children?: MdNode[]; data?: Record<string, unknown> };

/** Marcadores de cita pendientes, ej. «[CITA A COMPLETAR — Stearns p. __]». */
export const CITE_TODO = /\[CITA A COMPLETAR[^\]]*\]/g;

/**
 * Convierte los marcadores de cita pendientes en una etiqueta visible (<mark>),
 * para que se vean como notas de trabajo y no como texto del relato.
 */
function remarkCiteTodo() {
  const walk = (node: MdNode) => {
    if (!node.children) return;
    node.children = node.children.flatMap((child) => {
      if (child.type !== 'text' || !child.value || !child.value.includes('[CITA A COMPLETAR')) {
        walk(child);
        return [child];
      }
      const out: MdNode[] = [];
      let last = 0;
      for (const m of child.value.matchAll(CITE_TODO)) {
        if (m.index! > last) out.push({ type: 'text', value: child.value.slice(last, m.index) });
        const label = m[0].slice(1, -1).replace(/^CITA A COMPLETAR\s*—?\s*/, '');
        out.push({ type: 'citeTodo', data: { hName: 'mark', hChildren: [{ type: 'text', value: label || 'fuente' }] } });
        last = m.index! + m[0].length;
      }
      if (last < child.value.length) out.push({ type: 'text', value: child.value.slice(last) });
      return out;
    });
  };
  return (tree: MdNode) => walk(tree);
}

/** Markdown seguro (sin HTML crudo). Links externos en pestaña nueva. */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkCiteTodo]}
        components={{
          a: ({ href, children: c }) => {
            const external = href?.startsWith('http');
            return (
              <a
                href={href}
                className="font-bold underline underline-offset-2"
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {c}
              </a>
            );
          },
          p: ({ children: c }) => <p className="mb-4 last:mb-0">{c}</p>,
          blockquote: ({ children: c }) => <blockquote className="mb-4 border-l-4 border-slat pl-4 italic">{c}</blockquote>,
          ul: ({ children: c }) => <ul className="mb-4 list-disc pl-6">{c}</ul>,
          ol: ({ children: c }) => <ol className="mb-4 list-decimal pl-6">{c}</ol>,
          h2: ({ children: c }) => <h3 className="marker mb-2 mt-6 text-xl">{c}</h3>,
          h3: ({ children: c }) => <h4 className="mb-2 mt-4 font-bold">{c}</h4>,
          mark: ({ children: c }) => (
            <mark className="cite-todo">
              <span className="sr-only">Cita a completar: </span>
              <span aria-hidden>cita a completar · </span>
              {c}
            </mark>
          ),
          img: () => null,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
