import { Caladea, Carlito } from 'next/font/google';

/** Titres. */
export const display = Caladea({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

/** Texte courant et libellés. Le sous-ensemble cyrillique sert à « Курсовая ». */
export const body = Carlito({
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  weight: ['400', '700'],
  variable: '--font-body',
  display: 'swap',
});
