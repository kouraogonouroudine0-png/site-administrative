import { isClosed, type ItemStatus } from './types';

/** Fuseau de référence de l'app. Une seule constante à changer si besoin. */
export const TIMEZONE = 'Europe/Moscow';

export type Urgency = 'rouge' | 'orange' | 'gris';

const ISO_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const DISPLAY_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'UTC',
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const DAY_MS = 86_400_000;

/** Date du jour au format 'YYYY-MM-DD' dans le fuseau de l'app. */
export function todayISO(now: Date = new Date()): string {
  return ISO_FORMATTER.format(now);
}

function toUTCMillis(isoDate: string): number {
  return Date.parse(`${isoDate}T00:00:00Z`);
}

/**
 * Nombre de jours entiers entre aujourd'hui et la date limite.
 * 0 = aujourd'hui, négatif = en retard.
 */
export function daysUntil(dueDate: string, now: Date = new Date()): number {
  return Math.round((toUTCMillis(dueDate) - toUTCMillis(todayISO(now))) / DAY_MS);
}

/** Code couleur : rouge <= 3 jours, orange <= 7 jours, gris pour le reste. */
export function urgencyForDeadline(
  dueDate: string | null,
  closed: boolean,
  now: Date = new Date(),
): Urgency {
  if (!dueDate || closed) return 'gris';
  const days = daysUntil(dueDate, now);
  if (days <= 3) return 'rouge';
  if (days <= 7) return 'orange';
  return 'gris';
}

export function urgencyOf(
  item: { due_date: string | null; status: ItemStatus },
  now: Date = new Date(),
): Urgency {
  return urgencyForDeadline(item.due_date, isClosed(item.status), now);
}

/** Libellé court style compte à rebours : J-3, J, J+2. */
export function countdownLabel(days: number): string {
  if (days === 0) return 'J';
  if (days < 0) return `J+${Math.abs(days)}`;
  return `J-${days}`;
}

/** Phrase lisible pour l'échéance. */
export function deadlineLabel(days: number): string {
  if (days === 0) return "aujourd'hui";
  if (days === 1) return 'demain';
  if (days === -1) return "en retard d'un jour";
  if (days < 0) return `en retard de ${Math.abs(days)} jours`;
  return `dans ${days} jours`;
}

/** Date affichée en français, ex. « lun. 15 sept. 2026 ». */
export function formatDate(isoDate: string): string {
  return DISPLAY_FORMATTER.format(new Date(`${isoDate}T00:00:00Z`));
}

/** Horodatage court pour la date d'analyse. */
export function formatTimestamp(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}
