# Historia de la Danza Jazz — Plan técnico (propuesta para aprobar)

> Estado: **pendiente de OK**. No se escribe código de la app hasta la aprobación.

## 1. Decisiones de stack

| Tema | Propuesta | Por qué |
|---|---|---|
| Framework | Next.js 15 (App Router) + TypeScript estricto + Tailwind CSS v4 | Lo pedido. |
| Datos | Firestore | Alcanza para todo el modelo; **no hace falta MongoDB**. |
| Archivos | Firebase Storage (fotos ≤ 10 MB, PDF ≤ 25 MB, video corto ≤ 50 MB) | Límites en las reglas de Storage. |
| Auth | Firebase Auth con Google | Lista de admins en Firestore (`admins/{email}`), **no** en variable de entorno: las reglas de seguridad no pueden leer variables de entorno, sí documentos. La variable `ADMIN_EMAILS` sólo se usa para crear esa lista al correr el seed. |
| Render público | Server Components leen Firestore en el servidor (Admin SDK) con ISR; al guardar desde el admin se llama a `/api/revalidate` (verifica el token del admin) | Páginas rápidas, SEO y Open Graph por tarjeta, buen Lighthouse móvil. |
| Edición | Client Components con el SDK web de Firebase | Edición en vivo sin recargar. |
| Linaje | `@xyflow/react` + `elkjs` (layout automático en capas) | El árbol se ordena solo aunque se sumen personas. |
| Mapa | `maplibre-gl` + tiles de **OpenFreeMap** (gratis, sin API key) | Vectorial, se puede teñir a tono kraft; ruta animada con una línea GeoJSON. |
| Animación | `framer-motion` (desactivada con `prefers-reduced-motion`) | |
| Reordenar | `@dnd-kit` | Accesible por teclado. |
| Validación | `zod` (mismos esquemas en formularios, seed, import/export) | |
| Markdown | `react-markdown` + `remark-gfm` (sin HTML crudo) | Seguro contra XSS. |
| i18n | `next-intl`, ES por defecto sin prefijo (`/`), luego `/en`, `/pt` | Textos de interfaz en `messages/*.json`; contenido traducible con campo `i18n` (ver modelo). |
| Tipografías | Títulos: **Permanent Marker** (marcador). Cuerpo: **Atkinson Hyperlegible** (muy legible, pensada para baja visión; funciona bien en proyector) | Alternativa de cuerpo: Inter. |
| Tests | Vitest (utilidades y esquemas), `@firebase/rules-unit-testing` (reglas), Playwright (humo + accesibilidad con axe) | |
| Desarrollo local | Firebase Emulator Suite (Auth, Firestore, Storage) | Se puede trabajar y correr el seed sin tocar producción. |
| PWA | `@serwist/next` (fase 8) | Uso offline del tablero en clase. |

## 2. Estructura de carpetas

```
historiadeladanzajazz/
├─ docs/
│  ├─ PLAN.md
│  └─ referencias/tablero.jpg        ← foto del tablero (subirla)
├─ messages/                          ← textos de interfaz: es.json, en.json, pt.json
├─ public/                            ← íconos, textura kraft (SVG/WebP liviano), manifest
├─ scripts/
│  ├─ seed.ts                         ← idempotente (ver §5)
│  ├─ seed-data/                      ← events.ts, people.ts, lineage.ts, places.ts, sources.ts, styles.ts, raices.md
│  └─ export.ts / import.ts           ← backup JSON por línea de comandos
├─ firebase/
│  ├─ firestore.rules
│  ├─ storage.rules
│  └─ firestore.indexes.json
├─ firebase.json                      ← config de emuladores
├─ src/
│  ├─ app/
│  │  └─ [locale]/
│  │     ├─ page.tsx                  ← Inicio (hero + 4 accesos)
│  │     ├─ tablero/page.tsx
│  │     ├─ evento/[slug]/page.tsx    ← URL compartible (+ modal interceptado desde el tablero)
│  │     ├─ @modal/(.)evento/[slug]/  ← ruta interceptada → modal sobre el tablero
│  │     ├─ mapa/page.tsx
│  │     ├─ linaje/page.tsx
│  │     ├─ persona/[slug]/page.tsx
│  │     ├─ raices/page.tsx
│  │     ├─ estilos/page.tsx
│  │     ├─ presentar/page.tsx
│  │     ├─ estudio/page.tsx
│  │     ├─ bibliografia/page.tsx
│  │     └─ admin/                    ← papelera, exportar/importar, admins, borradores
│  │  ├─ api/revalidate/route.ts
│  │  └─ opengraph-image / sitemap / robots
│  ├─ components/
│  │  ├─ board/      (BoardRow, PinnedCard, Filters, Search, ZoomToggle)
│  │  ├─ event/      (EventModal, MediaGallery, VideoEmbed, SourceList)
│  │  ├─ lineage/    (LineageGraph, PersonNode, EdgeTypes)
│  │  ├─ map/        (JourneyMap, EraSlider)
│  │  ├─ admin/      (AddButton, forms/*, EditPencil, StatusBadge, Uploader)
│  │  └─ ui/         (Highlighter, Marker titles, Polaroid, Dialog, Chip)
│  ├─ lib/
│  │  ├─ firebase/   (client.ts, admin.ts, queries.ts)
│  │  ├─ schema/     (zod: event, person, lineage, place, source, note, style)
│  │  ├─ eras.ts     (año → década / sub-época)
│  │  ├─ media.ts    (parseo de URLs YouTube / Vimeo / Drive → embed)
│  │  └─ apa.ts
│  └─ i18n/
├─ tests/  (unit, rules, e2e)
├─ .env.example
└─ README.md
```

## 3. Modelo de datos final (Firestore)

Cambios respecto del borrador, y por qué:

1. **`dateLabel`** en eventos: muchas fechas son difusas ("c. 1790", "fines de los 20", "1865 / 1871"). `year` sigue siendo el número para ordenar y filtrar; `dateLabel` es lo que se muestra.
2. **Varias categorías**: `category` (principal, define el color) + `extraCategories` (para "Persona / Argentina", "Tecnología / Contexto"). Los filtros miran las dos.
3. **`era` calculada** a partir de `year` (no se escribe a mano, así no se desincroniza) + `subEra` para antes de 1900 (`s16-17`, `s18`, `s19`).
4. **Instituciones dentro de `people`** con `kind: 'persona' | 'institucion'` (Denishawn, UNA, CCC): así una arista puede unir persona ↔ institución sin dos colecciones.
5. **`places` sin `eventIds`**: el vínculo vive sólo en el evento (`placeId`), una única fuente de verdad. Se agrega `routeOrder` para la ruta animada.
6. **`lineage` con `verified`, `status` y `sourceIds`** (la relación Steffens ↔ Cole entra como `verified:false`).
7. **Colecciones nuevas**: `styles` (sección Estilos), `pages` (textos largos editables: Raíces, Inicio), `admins`.
8. **Notas privadas en colección aparte**: las reglas de Firestore protegen documentos, no campos; por eso las notas privadas no pueden ir dentro del evento.
9. Campos comunes en todo lo editable: `status`, `verified`, `createdAt`, `updatedAt`, `deletedAt` (papelera), `i18n` opcional.

> Nota de transparencia: `verified` es invisible en la interfaz pública, pero técnicamente cualquiera que consulte la API de Firestore de un documento publicado puede leer ese campo. No es información sensible, así que lo acepto; si preferís ocultarlo del todo, se mueve a una colección `review/` sólo para admins.

```ts
type Status = 'draft' | 'published';
type Category = 'contexto' | 'estilo' | 'persona' | 'tecnologia' | 'argentina' | 'linaje';
type Era = 'pre1900' | '1900' | '1910' | '1920' | '1930' | '1940' | '1950'
         | '1960' | '1970' | '1980' | '1990' | '2000' | '2010' | '2020';

interface Editable {
  status: Status;
  verified: boolean;            // ✔ / ⚠
  createdAt: Timestamp; updatedAt: Timestamp;
  deletedAt?: Timestamp | null; // papelera
  i18n?: Partial<Record<'en' | 'pt', Record<string, string>>>; // traducciones de campos de texto
}

// events/{slug}   (el id del documento ES el slug → seed sin duplicados)
interface Event extends Editable {
  slug: string;
  title: string;
  year: number | null;          // null = fecha desconocida (⚠)
  yearEnd?: number | null;
  approx: boolean;
  dateLabel: string;            // "c. 1790", "1939–1945"
  era: Era;                     // calculada
  subEra?: 's16-17' | 's18' | 's19';
  category: Category;
  extraCategories: Category[];
  isDance: boolean;             // para "Mostrar solo danza"
  summary: string;
  body: string;                 // markdown
  placeId?: string | null;
  personIds: string[];
  media: MediaItem[];
  sourceIds: string[];
  tags: string[];
  order: number;                // orden dentro de la fila (saltos de 1000)
}

interface MediaItem {
  id: string;
  type: 'image' | 'youtube' | 'vimeo' | 'drive' | 'video' | 'pdf' | 'link';
  url: string;                  // URL externa o de Storage
  storagePath?: string;         // si se subió a Storage (para borrarlo)
  caption: string;
  credit: string;               // obligatorio en fotos
  alt?: string;                 // obligatorio en imágenes
  kind?: 'material';            // PDFs/archivos descargables
}

// people/{slug}
interface Person extends Editable {
  slug: string;
  kind: 'persona' | 'institucion';
  name: string;
  born?: number | null; died?: number | null;   // ★ / †
  bornLabel?: string; diedLabel?: string;
  bio: string;                  // markdown
  photo?: MediaItem | null;
  roles: string[];              // bailarín, coreógrafo, docente…
  country?: string;
  branch: 'principal' | 'secundaria' | 'argentina';
}

// lineage/{fromSlug__type__toSlug}
interface LineageEdge extends Editable {
  from: string; to: string;     // ids de people
  type: 'alumno_de' | 'influencia' | 'colega';  // 'from' es alumno/a de 'to'
  note?: string;
  sourceIds: string[];
}

// places/{slug}
interface Place extends Editable {
  name: string; lat: number; lng: number;
  description: string;
  yearFrom?: number; yearTo?: number;   // para el deslizador de época
  routeOrder: number;
}

// sources/{slug}
interface Source extends Editable {
  apa: string;                  // referencia formateada
  authors: string; year?: number; title: string;   // para ordenar y filtrar
  type: 'libro' | 'articulo' | 'video' | 'web' | 'programa' | 'entrevista' | 'otro';
  url?: string; notes?: string;
}

// notes/{autoId}
interface Note {
  eventId?: string; personId?: string;
  body: string; visibility: 'public' | 'private';
  createdAt: Timestamp; updatedAt: Timestamp; deletedAt?: Timestamp | null;
}

// styles/{slug}   → sección "Estilos del jazz"
interface Style extends Editable {
  name: string; summary: string; traits: string[];
  personIds: string[]; eventIds: string[]; media: MediaItem[]; order: number;
}

// pages/{raices|inicio}   → texto largo editable (scrollytelling por secciones)
interface Page extends Editable { sections: { id: string; title: string; body: string; mediaId?: string }[] }

// admins/{email}   → { addedAt, addedBy }
```

### Reglas de seguridad (resumen)

- `isAdmin()` = `request.auth != null && request.auth.token.email_verified && exists(/admins/$(email))`.
- Lectura pública: `status == 'published' && deletedAt == null`. Admins leen todo.
- `notes`: lectura pública sólo si `visibility == 'public'` y no borrada.
- `admins`: lectura sólo admins; escritura sólo admins (no podés quitarte a vos mismo desde la interfaz).
- Escritura en todo: sólo admins, validando tipos y campos principales en la regla.
- Storage: lectura pública; escritura sólo admins, con límites de tamaño y tipos MIME (`image/*`, `application/pdf`, `video/mp4|webm`).
- Tests automáticos de reglas con el emulador.

## 4. Diseño visual (dirección)

- Fondo kraft con textura SVG generada (ruido + fibras), sin imagen pesada.
- Filas por década separadas por "listones" (madera clara) con el año en vertical, tenue, a la izquierda.
- Estilos de baile con resaltador rosa/lila (`<mark>` con borde irregular); contexto en negro.
- Tarjetas = papeles/polaroids con chinche, rotación pseudoaleatoria **estable** (derivada del slug, para que no salte entre visitas) y sombra.
- Colores de categoría verificados con contraste AA sobre kraft.
- Modo proyector: tipografía más grande y alto contraste en "Presentar".
- Celular: filas con scroll horizontal por década y sticky del año; modal a pantalla completa.

## 5. Seed idempotente

- IDs deterministas (slug) para todo → correrlo dos veces no duplica.
- Por defecto **sólo crea lo que no existe** (no pisa lo que editaste desde el admin).
- `npm run seed -- --force` sobreescribe los campos sembrados (con confirmación).
- `npm run seed -- --emulator` apunta a los emuladores.
- Todo lo marcado ⚠ entra con `verified: false`; fechas desconocidas quedan en `null` con `dateLabel: "⚠ fecha a completar"`.
- Las personas "a completar" entran como `status: 'draft'`.
- Sin fotos descargadas: placeholders con iniciales / siluetas SVG. Sin IDs de video inventados.

## 6. Fases (un commit por fase)

1. **Setup**: Next.js, Tailwind, next-intl, Firebase (client + admin), Auth Google, lista de admins, reglas + tests de reglas, emuladores, `.env.example`, README, configuración de Vercel.
2. **Tablero**: seed, filas por década, tarjetas, filtros, buscador, solo danza/contexto, zoom, modal con flechas, `/evento/[slug]`.
3. **Admin**: botón "+ Agregar" (tarjeta, foto, video, nota, material, fuente, persona, relación), lápiz, drag & drop, borrador/publicado, verificado, papelera, exportar/importar JSON, revalidación.
4. **Linaje** (React Flow + ELK), ficha de persona, "Ver mi linaje".
5. **Mapa del viaje** con ruta animada y deslizador de época.
6. **Raíces** (scrollytelling, con marcadores `[CITA A COMPLETAR — Stearns p. __]`) y **Estilos**.
7. **Presentar** (diapositivas por década, teclado y swipe) y **Bibliografía** APA.
8. **Estudio** (quiz/flashcards), traducciones EN/PT, SEO + Open Graph por tarjeta, PWA, pulido y Lighthouse ≥ 90.

## 7. Lo que necesito de vos (no lo puedo hacer yo)

- **Proyecto de Firebase**: crearlo en console.firebase.google.com, activar Firestore, Storage y Auth con Google, y pasarme la config web (son claves públicas). La **cuenta de servicio** (privada) va sólo en las variables de entorno de Vercel, nunca en el chat ni en el repo.
- **Vercel**: importar el repo de GitHub y cargar las variables de `.env.example`. Mientras tanto, desarrollo y pruebo todo contra los emuladores.
- **Foto del tablero** en `docs/referencias/tablero.jpg` (no está en el repo).
