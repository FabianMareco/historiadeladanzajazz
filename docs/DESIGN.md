# Sistema visual — Historia de la Danza Jazz

Mundo: **un tablero de investigación de corcho/cartón kraft**. Todo lo que aparece está "pinchado" o "pegado" sobre ese tablero. La dirección de arte viene del pedido original y manda sobre cualquier tendencia.

## Materiales y color

| Token | Uso |
|---|---|
| `kraft-300` + ruido SVG | Fondo (tablero). Nunca blanco plano. |
| `paper` | Tarjetas, fichas, papelitos. |
| `ink` | Texto y marcador. Botón principal (`.btn-ink`). |
| `slat` | Listones de madera: separan décadas, enmarcan el árbol del linaje. |
| `thread` (rojo) | **Sólo** el hilo de la línea principal (linaje, collage del inicio). |
| `graphite` | Hilos secundarios del linaje. |
| `highlight-pink` / `highlight-lilac` | Resaltador: estilos de baile, sección actual de la navegación, paso actual de "Ver mi linaje". |
| `cat-*` | Chips y cintas de categoría (texto siempre `ink`). |

Contraste verificado AA: texto tenue mínimo `kraft-700` sobre kraft.

## Tipografía

- **Permanent Marker** (`.marker`): títulos, en mayúsculas. Nunca para texto corrido.
- **Atkinson Hyperlegible**: todo lo demás. Cuerpo 17–22 px, medida ≤ 65 caracteres.
- Números de fechas con `.tabular`. Nacimientos ★ y muertes † (convención del proyecto).

## Objetos

- `.pinned`: papel con chinche roja e inclinación estable (`--tilt` vía `tiltFor(slug)`).
- Linaje: chinche **roja** = línea principal; **gris** = ramas. Instituciones con listón arriba.
- Hilos del linaje: alumno/a de = lleno con flecha · influencia = punteado con flecha · colegas = doble sin flecha · institución = punteado fino. Saltos de generación en arco.
- Borradores (sólo admin): rayado diagonal + contorno punteado + etiqueta "Borrador".

## Movimiento (criterio Emil Kowalski)

- Curvas: `--ease-out` (entradas, hover), `--ease-in-out` (dibujo del hilo), `--ease-drawer` (ficha). Nunca `ease-in`.
- Hover: la tarjeta se endereza y sube 2 px (sólo con puntero fino). Al presionar, `scale(0.98)`.
- **Un momento animado por página**: en el inicio, los papelitos caen y el hilo rojo los une; en el linaje, el recorrido de "Ver mi linaje".
- `prefers-reduced-motion`: se muestra el estado final sin animar.

## Prohibido

- Etiquetas tipo "kicker" sobre los títulos.
- Emojis o glifos como íconos en la interfaz pública: los íconos son SVG propios de trazo redondeado (★ † ⚠ ✔ son marcas de contenido, no íconos).
- Sombras duras desplazadas, texto con degradé, vidrio/blur decorativo.
- Inventar contenido para "llenar" el diseño (fechas, citas, fotos, videos).
