import type { SeedStyle } from './types';

/**
 * Estilos del jazz (sección Estilos). Rasgos generales y referentes ya cargados en el linaje.
 * Lo que necesita revisión entra con verified: false. Sin videos: se cargan desde el admin.
 */
export const styles: SeedStyle[] = [
  {
    slug: 'jazz-vernaculo',
    name: 'Jazz vernáculo',
    summary:
      'Las danzas sociales y populares nacidas en las comunidades afroamericanas: se bailan con la música en vivo, en la calle, en el salón y en la fiesta.',
    traits: [
      'Improvisación',
      'Diálogo con la música en vivo',
      'Rodillas flexionadas y peso hacia la tierra',
      'Llamada y respuesta',
      'Baile social, en pareja o en ronda',
    ],
    personIds: [],
    eventIds: ['congo-square', 'cakewalk', 'charleston', 'lindy-hop', 'boogie-woogie'],
    order: 1,
    status: 'published',
    verified: true,
  },
  {
    slug: 'jazz-teatral',
    name: 'Jazz teatral (Theatre Jazz)',
    summary:
      'El jazz llevado al escenario y a la pantalla: al servicio de un personaje y de una historia, en el musical de Broadway y en el cine de Hollywood.',
    traits: [
      'Narrativo: cuenta una historia',
      'Estilización y precisión',
      'Aislamientos marcados',
      'Pensado para la cámara y el escenario',
    ],
    personIds: ['jack-cole', 'bob-fosse', 'gwen-verdon', 'jerome-robbins'],
    eventIds: ['jack-cole-hollywood', 'west-side-story'],
    order: 2,
    status: 'published',
    verified: false,
  },
  {
    slug: 'modern-jazz',
    name: 'Modern Jazz',
    summary:
      'El jazz codificado como técnica de clase, con influencias del ballet y de la danza moderna. Es la rama que llega a la Argentina.',
    traits: [
      'Técnica sistematizada para la enseñanza',
      'Influencia del ballet y la danza moderna',
      'Aislamientos y control del centro',
      'Uso de la clase como laboratorio',
    ],
    personIds: ['matt-mattox', 'luigi', 'gus-giordano', 'paul-steffens', 'noemi-coelho', 'manuel-vallejos'],
    eventIds: ['anthology-of-american-jazz-dance', 'catedra-jazz-una'],
    order: 3,
    status: 'published',
    verified: false,
  },
  {
    slug: 'jazz-lirico',
    name: 'Jazz lírico',
    summary: 'Un jazz más fluido y emotivo, que sigue la melodía y la letra de la música además del ritmo.',
    traits: ['Movimiento fluido y continuo', 'Expresión emocional', 'Base técnica del ballet', 'Sigue la melodía y la letra'],
    personIds: [],
    eventIds: [],
    order: 4,
    status: 'published',
    verified: false,
  },
  {
    slug: 'contemporary-jazz',
    name: 'Contemporary Jazz',
    summary: 'El encuentro del jazz con la danza contemporánea: más trabajo de piso, de peso y de soltura.',
    traits: ['Trabajo de piso', 'Uso del peso y la caída', 'Mezcla con la danza contemporánea', 'Libertad en la forma'],
    personIds: [],
    eventIds: [],
    order: 5,
    status: 'published',
    verified: false,
  },
  {
    slug: 'jazz-fusion',
    name: 'Jazz Fusion',
    summary: 'El jazz combinado con otros estilos —danzas urbanas, latinas, africanas y más—: la mezcla sigue, como en el origen.',
    traits: ['Combinación de estilos', 'Influencia de las danzas urbanas', 'Apertura a otras músicas', 'Continúa la mezcla del origen'],
    personIds: [],
    eventIds: ['street-dance'],
    order: 6,
    status: 'published',
    verified: false,
  },
];
