import { daysUntil } from './dates';
import { effectiveDeadline } from './urgency';
import {
  PRIORITY_WEIGHT,
  STATUS_WEIGHT,
  TYPE_WEIGHT,
  isItemPriority,
  isItemStatus,
  isItemType,
  type Item,
  type ItemPriority,
  type ItemStatus,
  type ItemType,
} from './types';

export const SORT_KEYS = ['date', 'priorite', 'type', 'statut', 'titre'] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const SORT_LABELS: Record<SortKey, string> = {
  date: 'Date limite',
  priorite: 'Priorité',
  type: 'Type',
  statut: 'Statut',
  titre: 'Titre',
};

export interface Query {
  type: ItemType | 'tous';
  status: ItemStatus | 'tous';
  priority: ItemPriority | 'toutes';
  sort: SortKey;
}

export const DEFAULT_QUERY: Query = {
  type: 'tous',
  status: 'tous',
  priority: 'toutes',
  sort: 'date',
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseQuery(params: Record<string, string | string[] | undefined>): Query {
  const type = first(params.type);
  const status = first(params.status);
  const priority = first(params.priority);
  const sort = first(params.sort);

  return {
    type: isItemType(type) ? type : 'tous',
    status: isItemStatus(status) ? status : 'tous',
    priority: isItemPriority(priority) ? priority : 'toutes',
    sort: SORT_KEYS.includes(sort as SortKey) ? (sort as SortKey) : 'date',
  };
}

export function filterItems(items: Item[], query: Query): Item[] {
  return items.filter((item) => {
    if (query.type !== 'tous' && item.type !== query.type) return false;
    if (query.status !== 'tous' && item.status !== query.status) return false;
    if (query.priority !== 'toutes' && item.priority !== query.priority) return false;
    return true;
  });
}

/**
 * Rang de date = échéance effective (élément ou sous-étape la plus urgente).
 * Sans aucune date : toujours en fin de liste.
 */
function dateRank(item: Item, now: Date): number {
  const { date } = effectiveDeadline(item);
  if (!date) return Number.MAX_SAFE_INTEGER;
  return daysUntil(date, now);
}

export function sortItems(items: Item[], sort: SortKey, now: Date = new Date()): Item[] {
  const copy = [...items];
  const byDate = (a: Item, b: Item) => dateRank(a, now) - dateRank(b, now);

  copy.sort((a, b) => {
    switch (sort) {
      case 'priorite':
        return PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority] || byDate(a, b);
      case 'type':
        return TYPE_WEIGHT[a.type] - TYPE_WEIGHT[b.type] || byDate(a, b);
      case 'statut':
        return STATUS_WEIGHT[a.status] - STATUS_WEIGHT[b.status] || byDate(a, b);
      case 'titre':
        return a.title.localeCompare(b.title, 'fr');
      case 'date':
      default:
        return byDate(a, b) || PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
    }
  });

  return copy;
}

export function queryToSearchParams(query: Query): string {
  const params = new URLSearchParams();
  if (query.type !== 'tous') params.set('type', query.type);
  if (query.status !== 'tous') params.set('status', query.status);
  if (query.priority !== 'toutes') params.set('priority', query.priority);
  if (query.sort !== 'date') params.set('sort', query.sort);
  const s = params.toString();
  return s ? `?${s}` : '';
}
