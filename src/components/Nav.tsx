'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Urgences' },
  { href: '/items', label: 'Tout' },
  { href: '/items/new', label: 'Ajouter' },
];

export default function Nav() {
  const pathname = usePathname();

  function isCurrent(href: string) {
    if (href === '/') return pathname === '/';
    if (href === '/items') return pathname === '/items';
    return pathname === href;
  }

  return (
    <nav aria-label="Navigation principale">
      {LINKS.map((link) => {
        const current = isCurrent(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={current ? 'on' : undefined}
            aria-current={current ? 'page' : undefined}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
