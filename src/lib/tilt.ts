/** Rotación pseudoaleatoria estable (mismo texto → mismo ángulo), para que no "salte" entre visitas. */
export function tiltFor(key: string, max = 3): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const unit = ((h >>> 0) % 1000) / 1000; // 0..1
  return Math.round((unit * 2 - 1) * max * 10) / 10;
}
