import type { SeedPlace } from './types';

/**
 * Paradas del mapa del viaje. Coordenadas de regiones: aproximadas.
 * La ruta sigue el relato del sitio (no un trayecto literal): las rutas de la trata salen de África
 * (`routeFrom`) y desde Virginia el hilo sigue en orden hasta Buenos Aires.
 */
export const places: SeedPlace[] = [
  { slug: 'africa-occidental', name: 'África Occidental', lat: 8.0, lng: -1.0, description: 'Golfo de Guinea y costa occidental de África.', yearFrom: 1500, yearTo: 1866, routeOrder: 1, routeFrom: null, status: 'published', verified: true },
  { slug: 'africa-central', name: 'África Central', lat: -6.0, lng: 14.5, description: 'Región del Congo y Angola.', yearFrom: 1500, yearTo: 1866, routeOrder: 2, routeFrom: null, status: 'published', verified: true },
  { slug: 'caribe', name: 'Caribe', lat: 18.5, lng: -72.5, description: 'Islas del Caribe: uno de los principales destinos de la trata.', yearFrom: 1500, yearTo: 1866, routeOrder: 3, routeFrom: 'africa-occidental', status: 'published', verified: true },
  { slug: 'brasil', name: 'Brasil (Salvador de Bahía)', lat: -12.97, lng: -38.5, description: 'El mayor destino de la trata transatlántica en América.', yearFrom: 1530, yearTo: 1856, routeOrder: 4, routeFrom: 'africa-central', status: 'published', verified: true },
  { slug: 'rio-de-la-plata', name: 'Río de la Plata', lat: -34.9, lng: -57.5, description: 'Buenos Aires y Montevideo como puertos de la trata.', yearFrom: 1580, yearTo: 1840, routeOrder: 5, routeFrom: 'africa-central', status: 'published', verified: false },
  { slug: 'virginia', name: 'Virginia (Point Comfort)', lat: 37.0, lng: -76.31, description: 'Llegada de africanos esclavizados a la colonia inglesa (1619).', yearFrom: 1619, yearTo: 1619, routeOrder: 6, routeFrom: 'africa-occidental', status: 'published', verified: true },
  { slug: 'nueva-orleans', name: 'Nueva Orleans (Congo Square)', lat: 29.959, lng: -90.068, description: 'Encuentros dominicales de tambor y danza.', yearFrom: 1790, yearTo: 1850, routeOrder: 7, status: 'published', verified: false },
  { slug: 'harlem', name: 'Harlem (Savoy Ballroom)', lat: 40.817, lng: -73.938, description: 'Salón de baile donde nace el Lindy Hop.', yearFrom: 1926, yearTo: 1958, routeOrder: 8, status: 'published', verified: true },
  { slug: 'hollywood', name: 'Hollywood', lat: 34.098, lng: -118.327, description: 'Jack Cole en los estudios de cine.', yearFrom: 1940, yearTo: 1960, routeOrder: 9, status: 'published', verified: false },
  { slug: 'broadway', name: 'Broadway', lat: 40.759, lng: -73.985, description: 'El teatro musical de Nueva York.', yearFrom: 1920, yearTo: 2026, routeOrder: 10, status: 'published', verified: true },
  { slug: 'buenos-aires', name: 'Buenos Aires', lat: -34.603, lng: -58.381, description: 'El Modern Jazz llega a la Argentina y se forma un linaje propio.', yearFrom: 1950, yearTo: 2026, routeOrder: 11, status: 'published', verified: true },
];
