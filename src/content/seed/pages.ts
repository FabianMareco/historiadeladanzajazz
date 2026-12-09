import type { SeedPage } from './types';

/**
 * Páginas de texto largo, editables desde el admin.
 * Raíces: la tesis del sitio. No hay citas textuales inventadas: donde hace falta
 * respaldo bibliográfico quedan marcadores «[CITA A COMPLETAR — Stearns p. __]».
 */
export const pages: SeedPage[] = [
  {
    slug: 'raices',
    title: 'Raíces',
    status: 'published',
    verified: false,
    sections: [
      {
        id: 'muchos-pueblos',
        title: 'Muchos pueblos, muchas danzas',
        body: `África Occidental y Central no eran una sola cultura: eran cientos de pueblos, con lenguas, religiones y formas de moverse muy distintas. En algunos, la danza se apoyaba en el trabajo de cadera; en otros, en los saltos; en otros, en gestos y ritmos propios.

La danza no era un espectáculo aparte: acompañaba el trabajo, los ritos, las fiestas y la vida en comunidad. [CITA A COMPLETAR — Stearns p. __]`,
      },
      {
        id: 'la-trata',
        title: 'El encuentro forzado',
        body: `Desde el **siglo XVI**, la trata transatlántica arrancó a millones de personas de esos pueblos y las trasladó por la fuerza a América. En los barcos y en las plantaciones, personas que no compartían lengua ni costumbres quedaron juntas.

Las personas esclavizadas perdieron casi todo lo que podían llevar consigo. Lo que no se les podía quitar —el ritmo, la memoria del cuerpo, la forma de moverse— viajó con ellas. [CITA A COMPLETAR — Stearns p. __]`,
      },
      {
        id: 'caldo',
        title: 'El caldo de cultivo',
        body: `Para comunicarse y expresarse, esas tradiciones distintas empezaron a combinarse. La cadera de unos se encontró con los saltos de otros; un gesto se volvió respuesta a otro gesto.

Esa mezcla —forzada, dolorosa y a la vez creativa— es, para esta investigación, el **caldo de cultivo** de la danza jazz. Después se sumaron otras influencias europeas y americanas, pero la base rítmica y corporal viene de acá.`,
      },
      {
        id: 'rasgos',
        title: 'Lo que pasa al jazz',
        body: `Algunos rasgos de esas danzas siguen vivos en la técnica de jazz que se enseña hoy:

- **Rodillas flexionadas y centro de gravedad bajo**: el cuerpo cerca de la tierra. [CITA A COMPLETAR — Stearns p. __]
- **Aislamientos** de cadera, torso, hombros y cabeza: cada parte del cuerpo puede llevar su propio ritmo. [CITA A COMPLETAR — Stearns p. __]
- **Improvisación**: la danza se crea en el momento, en diálogo con la música. [CITA A COMPLETAR — Stearns p. __]
- **Llamada y respuesta**: entre quien baila y quien toca, entre una persona y el grupo. [CITA A COMPLETAR — Stearns p. __]
- **Impulso rítmico**: el movimiento empuja hacia adelante, siempre sobre el pulso. [CITA A COMPLETAR — Stearns p. __]`,
      },
      {
        id: 'congo-square',
        title: 'Del círculo a la plaza',
        body: `En **Congo Square**, en Nueva Orleans, las personas africanas y afrodescendientes se reunían los domingos a tocar el tambor y bailar en ronda. Para el tablero, ese es el «origen del jazz dance».

De ahí en adelante el caldo cambia de forma muchas veces: el **cakewalk**, el **Charleston**, el **Lindy Hop** en el Savoy Ballroom, las big bands. Con **Jack Cole**, en los estudios de Hollywood, toma una forma técnica, académica y más explosiva, y deja descendientes como **Matt Mattox**.`,
      },
      {
        id: 'linaje-vivo',
        title: 'El linaje sigue vivo',
        body: `En la rama que llega a la Argentina aparece **Paul Steffens**, contemporáneo y compañero de Mattox. De Steffens aprende **Noemí Coelho**, pionera del Modern Jazz en el país; de Coelho, **Manuel Vallejos** (1950–2021), docente fundacional de la cátedra de Técnica de Jazz de la UNA.

Vallejos fue maestro de **Cecilia Guterman** y de quien escribe este sitio, que hoy toma clases con Cecilia. La historia no termina en un libro: sigue en cada clase.`,
      },
    ],
  },
];
