import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import Nav from '@/components/Nav';
import RouteAnnouncer from '@/components/RouteAnnouncer';
import { body, display } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: 'Suivi — examens, devoirs, projets',
  description: 'Tableau de bord personnel des échéances et des projets.',
};

export const viewport: Viewport = {
  themeColor: '#eef1f4',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${display.variable} ${body.variable}`}>
      <body>
        <a href="#contenu" className="skip-link">
          Aller au contenu
        </a>

        <header className="masthead">
          <div className="masthead-inner">
            <Link href="/" className="brand">
              Suivi
            </Link>
            <Nav />
          </div>
        </header>

        <main className="container" id="contenu" tabIndex={-1}>
          {children}
        </main>

        <RouteAnnouncer />
      </body>
    </html>
  );
}
