import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** Markdown seguro (sin HTML crudo). Links externos en pestaña nueva. */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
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
          img: () => null,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
