/** Minúsculas y sin tildes, para buscar "musica" y encontrar "música". */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** true si todas las palabras de la búsqueda aparecen en el texto. */
export function matchesQuery(haystack: string, query: string): boolean {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const h = normalize(haystack);
  return words.every((w) => h.includes(w));
}
