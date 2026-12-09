import type { CSSProperties } from 'react';

/**
 * Ilustración abstracta de Raíces: 28 marcas de cuatro "culturas de movimiento"
 * (formas distintas) que se reacomodan según la sección: separadas, apretadas,
 * mezcladas, en onda, en ronda y en un hilo. Decorativa (aria-hidden).
 */

const CULTURES = 4;
const PER = 7;
const N = CULTURES * PER;
const C = 200;

type Pt = [number, number];

/** Orden mezclado: una de cada cultura, alternadas (0,1,2,3,0,1,…). */
const mixed = (i: number) => {
  const c = i % CULTURES;
  const k = Math.floor(i / CULTURES);
  return c * PER + k;
};

function scene(name: string): Pt[] {
  const pts: Pt[] = new Array(N);
  switch (name) {
    case 'muchos-pueblos': {
      const centers: Pt[] = [
        [108, 112],
        [296, 104],
        [112, 296],
        [290, 288],
      ];
      for (let c = 0; c < CULTURES; c++)
        for (let k = 0; k < PER; k++) {
          const a = (k / PER) * Math.PI * 2 + c;
          const r = k === 0 ? 0 : 40;
          pts[c * PER + k] = [centers[c][0] + Math.cos(a) * r, centers[c][1] + Math.sin(a) * r];
        }
      return pts;
    }
    case 'la-trata': {
      // Todas apretadas en una franja angosta, mezcladas sin elección
      for (let i = 0; i < N; i++) {
        const col = i % 14;
        const row = Math.floor(i / 14);
        pts[mixed(i)] = [70 + col * 20, 188 + row * 24];
      }
      return pts;
    }
    case 'rasgos': {
      for (let i = 0; i < N; i++) {
        const x = 36 + (i * 328) / (N - 1);
        pts[mixed(i)] = [x, C + 70 * Math.sin(i * 0.52)];
      }
      return pts;
    }
    case 'congo-square': {
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 - Math.PI / 2;
        pts[mixed(i)] = [C + Math.cos(a) * 140, C + Math.sin(a) * 140];
      }
      return pts;
    }
    case 'linaje-vivo': {
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1);
        pts[mixed(i)] = [C + Math.sin(t * Math.PI * 3) * 26 * (1 - t), 30 + t * 340];
      }
      return pts;
    }
    case 'caldo':
    default: {
      // Espiral de girasol: todo mezclado alrededor de un centro
      for (let i = 0; i < N; i++) {
        const a = i * 2.39996;
        const r = 14 * Math.sqrt(i + 1);
        pts[mixed(i)] = [C + Math.cos(a) * r, C + Math.sin(a) * r];
      }
      return pts;
    }
  }
}

const COLORS = ['var(--color-ink)', 'var(--color-thread)', 'var(--color-graphite)', 'var(--color-kraft-700)'];

function Shape({ culture }: { culture: number }) {
  const fill = COLORS[culture];
  switch (culture) {
    case 0:
      return <circle r={8} fill={fill} />;
    case 1:
      return <path d="M0 -10 L9 7 L-9 7 Z" fill={fill} />;
    case 2:
      return <rect x={-7} y={-7} width={14} height={14} rx={2} transform="rotate(45)" fill={fill} />;
    default:
      return <rect x={-11} y={-3.5} width={22} height={7} rx={3.5} fill={fill} />;
  }
}

export function RootsScene({ active }: { active: string }) {
  const pts = scene(active);
  return (
    <svg viewBox="0 0 400 400" className="roots-scene h-full w-full" data-scene={active} aria-hidden>
      {active === 'linaje-vivo' && (
        <path d="M200 26 V374" stroke="var(--color-thread)" strokeWidth={3} className="roots-thread" pathLength={1} />
      )}
      {active === 'congo-square' && (
        <circle cx={C} cy={C} r={140} fill="none" stroke="var(--color-kraft-700)" strokeOpacity={0.35} strokeDasharray="3 7" />
      )}
      {pts.map(([x, y], i) => {
        const culture = Math.floor(i / PER);
        return (
          <g
            key={i}
            className="roots-mark"
            style={{ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`, transitionDelay: `${(i % 9) * 35}ms` } as CSSProperties}
          >
            <g className={`roots-move roots-move--${culture}`} style={{ animationDelay: `${(i * 0.37) % 1.6}s` }}>
              <Shape culture={culture} />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
