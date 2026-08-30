import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="empty" style={{ marginTop: 48 }}>
      <p>Cette page n&apos;existe pas ou l&apos;élément a été supprimé.</p>
      <Link href="/" className="btn">
        Revenir aux urgences
      </Link>
    </div>
  );
}
