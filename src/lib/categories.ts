import type { Category } from './schema';

export const CATEGORY_META: Record<Category, { label: string; short: string; className: string; dot: string }> = {
  contexto: { label: 'Contexto histórico', short: 'Contexto', className: 'bg-cat-contexto', dot: 'bg-[#8b7355]' },
  estilo: { label: 'Estilo de baile', short: 'Estilo', className: 'bg-cat-estilo', dot: 'bg-[#c2185b]' },
  persona: { label: 'Persona', short: 'Persona', className: 'bg-cat-persona', dot: 'bg-[#1565c0]' },
  tecnologia: { label: 'Hito tecnológico / medios', short: 'Tecnología', className: 'bg-cat-tecnologia', dot: 'bg-[#a67c00]' },
  argentina: { label: 'Argentina', short: 'Argentina', className: 'bg-cat-argentina', dot: 'bg-[#00838f]' },
  linaje: { label: 'Linaje', short: 'Linaje', className: 'bg-cat-linaje', dot: 'bg-[#2e7d32]' },
};
