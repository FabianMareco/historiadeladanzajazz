import type { Metadata, Viewport } from 'next';
import { Atkinson_Hyperlegible, Permanent_Marker } from 'next/font/google';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { AuthProvider } from '@/lib/auth/AuthProvider';
import { AdminRoot } from '@/components/admin/AdminRoot';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ServiceWorker } from '@/components/pwa/ServiceWorker';
import '../globals.css';

const marker = Permanent_Marker({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-permanent-marker',
  display: 'swap',
});

const atkinson = Atkinson_Hyperlegible({
  weight: ['400', '700'],
  style: 'normal',
  subsets: ['latin'],
  variable: '--font-atkinson',
  display: 'swap',
});

// Cursiva sólo en 400 (títulos de libros en APA, citas): un archivo menos que precargar.
// La negrita cursiva, que casi no se usa, la sintetiza el navegador.
const atkinsonItalic = Atkinson_Hyperlegible({
  weight: '400',
  style: 'italic',
  subsets: ['latin'],
  variable: '--font-atkinson-italic',
  display: 'swap',
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Site' });
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
    title: { default: t('title'), template: `%s · ${t('title')}` },
    description: t('description'),
    authors: [{ name: t('author') }],
    openGraph: { type: 'website', siteName: t('title'), locale },
    appleWebApp: { capable: true, title: 'Danza Jazz', statusBarStyle: 'default' },
  };
}

export const viewport: Viewport = {
  themeColor: '#cfad7c',
  width: 'device-width',
  initialScale: 1,
};

export default async function LocaleLayout({ children, modal, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const messages = await getMessages({ locale });

  return (
    <html lang={locale} className={`${marker.variable} ${atkinson.variable} ${atkinsonItalic.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AuthProvider>
            <AdminRoot>
              <SiteHeader />
              <main id="contenido" className="flex-1">
                {children}
              </main>
              {modal}
              <SiteFooter />
              <ServiceWorker />
            </AdminRoot>
          </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
