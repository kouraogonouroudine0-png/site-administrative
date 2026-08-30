import Link from 'next/link';
import ItemCard from '@/components/ItemCard';
import { SORT_KEYS, SORT_LABELS, filterItems, parseQuery, sortItems } from '@/lib/query';
import { getItems } from '@/lib/supabase';
import {
  PRIORITY_LABELS,
  PRIORITY_VALUES,
  STATUS_LABELS,
  STATUS_VALUES,
  TYPE_LABELS,
  TYPE_VALUES,
  type Item,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const now = new Date();
  const query = parseQuery(await searchParams);

  let items: Item[];
  try {
    items = await getItems();
  } catch (err) {
    return (
      <>
        <h1>Tout</h1>
        <p className="alert" role="alert">
          {err instanceof Error ? err.message : 'Connexion impossible.'}
        </p>
      </>
    );
  }

  const visible = sortItems(filterItems(items, query), query.sort, now);

  return (
    <>
      <h1>Tout</h1>
      <p className="lede" aria-live="polite">
        {visible.length} élément{visible.length > 1 ? 's' : ''} sur {items.length}.
      </p>

      <form className="filters" method="get" aria-label="Filtrer et trier la liste">
        <div className="field">
          <label htmlFor="f-type">Type</label>
          <select id="f-type" name="type" defaultValue={query.type}>
            <option value="tous">Tous</option>
            {TYPE_VALUES.map((value) => (
              <option key={value} value={value}>
                {TYPE_LABELS[value]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="f-status">Statut</label>
          <select id="f-status" name="status" defaultValue={query.status}>
            <option value="tous">Tous</option>
            {STATUS_VALUES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="f-priority">Priorité</label>
          <select id="f-priority" name="priority" defaultValue={query.priority}>
            <option value="toutes">Toutes</option>
            {PRIORITY_VALUES.map((value) => (
              <option key={value} value={value}>
                {PRIORITY_LABELS[value]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="f-sort">Trier par</label>
          <select id="f-sort" name="sort" defaultValue={query.sort}>
            {SORT_KEYS.map((value) => (
              <option key={value} value={value}>
                {SORT_LABELS[value]}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className="btn-primary">
          Appliquer
        </button>
      </form>

      {visible.length === 0 ? (
        <div className="empty">
          <p>Aucun élément ne correspond à ces filtres.</p>
          <Link href="/items" className="btn">
            Réinitialiser
          </Link>
        </div>
      ) : (
        visible.map((item) => <ItemCard key={item.id} item={item} now={now} />)
      )}
    </>
  );
}
