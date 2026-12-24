import { ogCard, OG_SIZE } from '@/lib/og';

export const alt = 'Historia de la Danza Jazz: un tablero de investigación vivo';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image() {
  return ogCard({
    over: 'Un tablero de investigación vivo',
    title: 'Historia de la danza jazz',
    text: 'De las raíces africanas a Buenos Aires: el tablero, el mapa del viaje, el linaje y las raíces.',
  });
}
