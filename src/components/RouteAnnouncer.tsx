'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

function titleFor(pathname: string): string {
  if (pathname === '/') return 'Urgences';
  if (pathname === '/items') return 'Tous les éléments';
  if (pathname === '/items/new') return 'Ajouter un élément';
  if (pathname.endsWith('/edit')) return "Modification d'un élément";
  return "Détail d'un élément";
}

/**
 * Annonce la page atteinte aux lecteurs d'écran après chaque navigation.
 * Le premier rendu ne dit rien : le titre de la page suffit à l'arrivée.
 */
export default function RouteAnnouncer() {
  const pathname = usePathname();
  const [message, setMessage] = useState('');
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setMessage(titleFor(pathname));
  }, [pathname]);

  return (
    <p aria-live="polite" aria-atomic="true" className="visually-hidden">
      {message}
    </p>
  );
}
