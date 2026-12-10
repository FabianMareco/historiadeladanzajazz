# Historia de la Danza Jazz

Sitio interactivo —un tablero de investigación vivo— que recorre la historia de la danza jazz desde sus raíces africanas hasta su llegada y desarrollo en Argentina.

Investigación y contenido: **Fabián Mareco**.

- Plan técnico, estructura y modelo de datos: [`docs/PLAN.md`](docs/PLAN.md)
- Stack: Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Firebase (Firestore, Storage, Auth con Google) · next-intl · Vercel

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Setup, Firebase, Auth, reglas de seguridad | ✔ |
| 2 | Tablero con datos semilla, filtros, buscador, modal | ✔ |
| 3 | Administración ("+ Agregar", edición, Storage, papelera, backup) | ✔ |
| 4 | Linaje (árbol, fichas de persona, "Ver mi linaje") | ✔ |
| 5 | Mapa del viaje (ruta animada, deslizador de época) | ✔ |
| 6 | Raíces (scrollytelling) y Estilos | ✔ |
| 7 | Modo presentación y bibliografía | ✔ |
| 8 | Modo estudio, i18n, SEO, Open Graph, PWA, rendimiento | ✔ |

## Requisitos

- Node.js 22 o superior
- Java 21+ (sólo para los emuladores de Firebase en desarrollo)

## Instalación

```bash
npm install
cp .env.example .env.local   # y completalo (ver abajo)
npm run dev                  # http://localhost:3000
```

Sin Firebase configurado el sitio igual funciona: muestra el **contenido semilla incluido en el código** (`src/content/seed/`), y la administración avisa que falta configurar. Con Firebase configurado, el contenido sale de Firestore.

### Desarrollo con emuladores (sin tocar producción)

En una terminal:

```bash
npm run emulators            # Auth, Firestore, Storage + UI en http://localhost:4000
```

En otra:

```bash
npm run seed -- --emulator
npm run admins:add -- --emulator tu-email@gmail.com
npm run dev:emulators
```

## Configurar Firebase (una sola vez)

1. Creá un proyecto en <https://console.firebase.google.com>.
2. **Firestore Database** → Crear base de datos (modo producción; región sugerida `southamerica-east1`).
3. **Storage** → Comenzar.
4. **Authentication** → Método de acceso → habilitá **Google**. En *Configuración → Dominios autorizados* agregá el dominio de Vercel.
5. **Configuración del proyecto → Tus apps → Web (`</>`)**: copiá la configuración a las variables `NEXT_PUBLIC_FIREBASE_*`.
6. **Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada**. Guardá el JSON **fuera del repo** y convertilo a base64 para `FIREBASE_SERVICE_ACCOUNT_KEY`:
   ```bash
   base64 -w0 ruta/al/service-account.json
   ```
   (en macOS: `base64 -i ruta/al/service-account.json`)
7. Publicá las reglas e índices:
   ```bash
   npx firebase login
   npx firebase use --add      # elegí tu proyecto
   npm run deploy:rules
   ```
8. Dá permisos de edición (los emails van a la colección `admins`):
   ```bash
   GOOGLE_APPLICATION_CREDENTIALS=ruta/al/service-account.json npm run admins:add -- tu-email@gmail.com
   ```

9. Cargá el contenido semilla:
   ```bash
   GOOGLE_APPLICATION_CREDENTIALS=ruta/al/service-account.json npm run seed
   ```

## Secciones del sitio

| Ruta | Qué es |
|---|---|
| `/tablero` | Línea de tiempo década por década, con filtros, buscador e interruptor «Solo danza» |
| `/mapa` | El viaje de África a Buenos Aires: ruta animada, deslizador de época, «Recorrer el viaje» |
| `/linaje` | Árbol de maestras y maestros, fichas, «Ver mi linaje» y vista de lista |
| `/raices` | La tesis, contada con scroll; los recuadros punteados `[CITA A COMPLETAR — Stearns p. __]` marcan citas a completar con el libro |
| `/estilos` | Los estilos del jazz con rasgos, referentes y videos |
| `/bibliografia` | Fuentes en APA, con las tarjetas que las citan |
| `/presentar` | Modo clase a pantalla completa: flechas o deslizar, `F` pantalla completa, alto contraste |
| `/estudio` | Quiz, tarjetas de memoria y ordenar en el tiempo (sólo usa relaciones verificadas) |

## Contenido semilla

Está en `src/content/seed/` (tarjetas, personas, lugares, fuentes y notas privadas con las correcciones del tablero físico).

- `npm run seed` es **idempotente**: los IDs son los slugs, así que correrlo de nuevo no duplica nada.
- Sin `--force`, sólo crea lo que falta: **no pisa lo que editaste desde el admin**.
- `npm run seed -- --force` sobreescribe los campos sembrados (pide confirmación; `--yes` la saltea).
- Lo marcado ⚠ entra con `verified: false`; las fechas desconocidas quedan vacías y van a la fila «Sin fecha».
- Las personas «a completar» entran como **borrador**: no se ven en el sitio público hasta publicarlas.

## Cómo se edita (admin)

1. Entrá a `/admin` y tocá **Entrar con Google**. Sólo pueden editar los mails que están en la colección `admins` (se agregan con `npm run admins:add` o desde el mismo panel, sección **Editores**).
2. Con la sesión abierta, el sitio entero pasa a modo edición:
   - Botón flotante **+ Agregar**: tarjeta, foto, video, material, nota, fuente, persona o relación. Si estás dentro de una tarjeta, lo que agregás queda asociado a ella.
   - Lápiz ✎ en cada tarjeta del tablero y botones **Editar / + Foto / + Video / + Material / + Nota** dentro de cada tarjeta abierta.
   - En el tablero aparece la manija ⠿ para **arrastrar y reordenar** dentro de la fila (también con teclado: Espacio, flechas, Espacio). El orden se guarda solo.
   - Los borradores se ven rayados y con la etiqueta *Borrador*; las marcas ✔ Verificado / ⚠ A verificar sólo las ve el admin. Hay filtros "Sólo borradores" y "Sólo ⚠".
3. Las fotos piden **pie, crédito y texto alternativo** (obligatorios). Se achican a WebP de 2000 px antes de subir. Videos: link de YouTube/Vimeo/Drive o archivo de hasta 50 MB.
4. Las notas pueden ser **públicas** o **privadas** (las privadas sólo las ve el admin).
5. **Papelera**: borrar manda a la papelera (en `/admin`), desde donde se restaura o se borra definitivamente (esto último borra también los archivos subidos).
6. **Backup**: en `/admin` → *Exportar JSON* descarga todo el contenido; *Importar JSON* lo valida y lo vuelve a cargar (no borra lo que no venga en el archivo).

Cada cambio se ve enseguida en el sitio público (las páginas cacheadas se invalidan al guardar).

> Con los emuladores (`npm run dev:emulators`), el popup de Google es simulado: elegí "Add new account" y usá un mail que hayas agregado con `npx tsx scripts/add-admins.mts --emulator tu@mail.com`.

## Variables de entorno

Ver [`.env.example`](.env.example).

| Variable | Secreta | Para qué |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | no | URL pública (Open Graph, sitemap) |
| `NEXT_PUBLIC_FIREBASE_*` | no | Configuración web de Firebase |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | **sí** | Lectura en el servidor y verificación de admins |
| `ADMIN_EMAILS` | no | Emails a cargar con `npm run admins:add` |
| `NEXT_PUBLIC_USE_FIREBASE_EMULATORS` | no | `true` para usar los emuladores locales |

## Deploy en Vercel

1. En <https://vercel.com/new> importá el repo de GitHub (framework: Next.js, sin cambios de build).
2. En *Settings → Environment Variables* cargá todas las variables de `.env.example` (no cargues `NEXT_PUBLIC_USE_FIREBASE_EMULATORS`, o ponelo en `false`).
3. Deploy. Después agregá el dominio de Vercel en Firebase → Authentication → Dominios autorizados.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run dev:emulators` | Desarrollo contra los emuladores |
| `npm run emulators` | Levanta los emuladores de Firebase |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run lint` · `npm run typecheck` | Calidad de código |
| `npm test` | Tests unitarios (Vitest) |
| `npm run test:rules` | Tests de las reglas de seguridad (con emuladores) |
| `npm run seed` | Carga el contenido semilla (`--emulator`, `--force`) |
| `npm run admins:add` | Agrega admins (`--emulator` para local) |
| `npm run deploy:rules` | Publica reglas e índices de Firestore y Storage |

## Idiomas (inglés y portugués)

El sitio está preparado para tres idiomas; por ahora se publica sólo en español (el idioma de la investigación). Para sumar inglés y/o portugués:

1. Copiá `messages/es.json` a `messages/en.json` y `messages/pt.json`, y traducí los textos (menú, títulos, descripciones).
2. En `src/i18n/routing.ts` sumá los idiomas: `locales: ['es', 'en', 'pt']`.
3. Deploy. Se activan solos: las URL `/en/…` y `/pt/…`, el selector de idioma en el pie, los `hreflang` y el sitemap.

El **contenido** (tarjetas) se traduce desde la administración: cada tarjeta tiene una sección desplegable *Traducciones* con título, fecha, resumen y texto en inglés y portugués. Lo que quede vacío se muestra en español, con un aviso en el pie. Todos los documentos aceptan el campo `i18n` (ver `docs/PLAN.md`), así que se puede sumar el mismo formulario a personas, estilos o fuentes. Varios textos de las vistas interactivas todavía están escritos en los componentes: hay que pasarlos a `messages/*.json` antes de publicar otro idioma.

## SEO, Open Graph y PWA

- Cada página tiene título, descripción, URL canónica y `hreflang`. `sitemap.xml` y `robots.txt` se generan solos (la administración y el modo presentación no se indexan).
- Cada tarjeta y cada persona tiene su imagen para compartir (una tarjeta clavada sobre kraft) en `…/opengraph-image`.
- Se puede instalar como app (manifest con atajos a Tablero, Presentar, Mapa y Linaje). El *service worker* (`public/sw.js`) guarda las secciones principales para **usar el sitio sin conexión en clase**: siempre intenta traer lo último publicado y, si no hay red, muestra la copia guardada. Si cambiás `sw.js`, subí `VERSION` para renovar la copia.
- Rendimiento: el SDK de Firebase (~250 KB) sólo se descarga en `/admin` o si en ese navegador hay una sesión de admin abierta; quien visita el sitio no lo carga. Lighthouse móvil (mediana de 3 corridas, build de producción): rendimiento 92–95 en casi todas las páginas, 87–89 en Linaje (el árbol interactivo); accesibilidad, buenas prácticas y SEO 100.

## Seguridad

- Lectura pública sólo de contenido **publicado** y fuera de la papelera; las notas privadas sólo las ven admins.
- Escritura sólo para emails en la colección `admins` con email verificado. Un admin no puede quitarse a sí mismo.
- Storage: escritura sólo admins; imágenes ≤ 10 MB, materiales ≤ 25 MB, videos (mp4/webm) ≤ 50 MB.
- La cuenta de servicio nunca va al repo (`.gitignore` excluye `.env*` y `service-account*.json`).
