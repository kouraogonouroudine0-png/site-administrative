import Link from 'next/link';
import {
  countdownLabel,
  daysUntil,
  deadlineLabel,
  formatDate,
  urgencyForDeadline,
} from '@/lib/dates';
import { effectiveDeadline } from '@/lib/urgency';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TYPE_LABELS,
  isClosed,
  progress,
  type Item,
} from '@/lib/types';
import ProgressBar from './ProgressBar';

export default function ItemCard({ item, now }: { item: Item; now: Date }) {
  const closed = isClosed(item.status);
  const effective = effectiveDeadline(item);
  const urgency = urgencyForDeadline(effective.date, closed, now);
  const days = effective.date ? daysUntil(effective.date, now) : null;
  const { done, total, percent } = progress(item.subtasks);

  return (
    <Link href={`/items/${item.id}`} className={`card u-${urgency}${closed ? ' is-closed' : ''}`}>
      <div className="card-top">
        <h3 className="card-title">{item.title}</h3>
        {days !== null && (
          <span className={`countdown u-${urgency}`} aria-hidden="true">
            {countdownLabel(days)}
          </span>
        )}
      </div>

      <div className="card-meta">
        <span className="badge">{TYPE_LABELS[item.type]}</span>
        <span className={`badge prio-${item.priority}`}>
          Priorité {PRIORITY_LABELS[item.priority].toLowerCase()}
        </span>
        <span>{STATUS_LABELS[item.status]}</span>
        {item.due_date ? (
          <span>
            {formatDate(item.due_date)}
            {!closed ? ` · ${deadlineLabel(daysUntil(item.due_date, now))}` : ''}
          </span>
        ) : (
          <span>sans date limite</span>
        )}
      </div>

      {effective.from === 'subtask' && effective.subtask && days !== null && (
        <p className="driver">
          Étape la plus urgente : {effective.subtask.title} · {deadlineLabel(days)}
        </p>
      )}

      {item.description && <p className="card-desc">{item.description}</p>}

      {total > 0 && <ProgressBar percent={percent} done={done} total={total} />}
    </Link>
  );
}
