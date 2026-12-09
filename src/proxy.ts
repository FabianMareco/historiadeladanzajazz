import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // Todo menos API, archivos internos de Next y archivos con extensión
  // (las imágenes Open Graph tampoco: su URL ya trae el idioma)
  matcher: '/((?!api|_next|_vercel|.*opengraph-image|.*\\..*).*)',
};
