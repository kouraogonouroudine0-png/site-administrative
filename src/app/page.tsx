import Link from 'next/link';
import ItemCard from '@/components/ItemCard';
import { daysUntil } from '@/lib/dates';
import { sortItems } from '@/lib/query';
import { getItems } from '@/lib/supabase';
import { effectiveDeadline, effectiveUrgency } from '@/lib/urgency';
import { isClosed, type Item } from '@/lib/types';

export const dynamic = 'force-dynamic';

function Section({ title, items, now }: { title: string; items: Item[]; now: Date }) {
  if (items.length === 0) return null;
  return (
    <section aria-label={title}>
      <h2>
        {title} <span className="count">{items.length}</span>
      </h2>
      {items.map((item) => (
        <ItemCard key={item.id} item={item} now={now} />
      ))}
    </section>
  );
}

export default async function HomePage() {
  const now = new Date();

  let items: Item[];
  try {
    items = await getItems();
  } catch (err) {
    return (
      <>
        <h1>Urgences</h1>
        <p className="alert" role="alert">
          {err instanceof Error ? err.message : 'Connexion impossible.'}
        </p>
      </>
    );
  }

  const open = items.filter((item) => !isClosed(item.status));

  // L'échéance retenue est la plus proche entre celle de l'élément
  // et celle de ses sous-étapes non cochées.
  const dated = sortItems(
    open.filter((item) => effectiveDeadline(item).date),
    'date',
    now,
  );

  const rouge = dated.filter((item) => effectiveUrgency(item, now) === 'rouge');
  const orange = dated.filter((item) => effectiveUrgency(item, now) === 'orange');
  const plusTard = dated.filter((item) => effectiveUrgency(item, now) === 'gris');
  const sansDate = open.filter((item) => !effectiveDeadline(item).date);
  const enRetard = rouge.filter(
    (item) => daysUntil(effectiveDeadline(item).date as string, now) < 0,
  );

  return (
    <>
      <h1>Urgences</h1>
      <p className="lede">Ce qui tombe en premier, puis le reste.</p>

      <div className="statusbar">
        <div>
          <div className="value">{enRetard.length}</div>
          <div className="label">En retard</div>
        </div>
        <div>
          <div className="value" style={{ color: 'var(--rouge)' }}>
            {rouge.length}
          </div>
          <div className="label">3 jours ou moins</div>
        </div>
        <div>
          <div className="value" style={{ color: 'var(--orange)' }}>
            {orange.length}
          </div>
          <div className="label">7 jours ou moins</div>
        </div>
        <div>
          <div className="value">{sansDate.length}</div>
          <div className="label">Sans date limite</div>
        </div>
      </div>

      {open.length === 0 && (
        <div className="empty" style={{ marginTop: 24 }}>
          <p>Rien à suivre pour le moment.</p>
          <Link href="/items/new" className="btn btn-primary">
            Ajouter un élément
          </Link>
        </div>
      )}

      <Section title="Urgent · 3 jours ou moins" items={rouge} now={now} />
      <Section title="Bientôt · 7 jours ou moins" items={orange} now={now} />
      <Section title="Plus tard" items={plusTard} now={now} />
      <Section title="Sans date limite" items={sansDate} now={now} />
    </>
  );
}
