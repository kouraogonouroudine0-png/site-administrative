import { urgencyForDeadline, type Urgency } from './dates';
import { isClosed, type Item, type Subtask } from './types';

export interface EffectiveDeadline {
  /** Date qui gouverne le classement et la couleur. */
  date: string | null;
  /** D'où vient cette date. */
  from: 'item' | 'subtask' | null;
  /** Sous-étape responsable, quand elle est plus urgente que l'élément. */
  subtask: Subtask | null;
}

/**
 * L'échéance retenue est la plus proche entre la date limite de l'élément
 * et celle de ses sous-étapes non cochées. Une étape urgente tire donc
 * l'élément vers le haut de l'accueil.
 * Un élément fait ou abandonné ne retient que sa propre date.
 */
export function effectiveDeadline(item: Item): EffectiveDeadline {
  const own: EffectiveDeadline = {
    date: item.due_date,
    from: item.due_date ? 'item' : null,
    subtask: null,
  };

  if (isClosed(item.status)) return own;

  let best = own;
  for (const subtask of item.subtasks) {
    if (subtask.done || !subtask.due_date) continue;
    // Les dates ISO se comparent directement en chaînes.
    if (!best.date || subtask.due_date < best.date) {
      best = { date: subtask.due_date, from: 'subtask', subtask };
    }
  }
  return best;
}

/** Couleur d'urgence de l'élément, sous-étapes comprises. */
export function effectiveUrgency(item: Item, now: Date = new Date()): Urgency {
  return urgencyForDeadline(effectiveDeadline(item).date, isClosed(item.status), now);
}
