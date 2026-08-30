import Link from 'next/link';
import { notFound } from 'next/navigation';
import AnalysisPanel from '@/components/AnalysisPanel';
import DeleteItemButton from '@/components/DeleteItemButton';
import SubtaskList from '@/components/SubtaskList';
import {
  countdownLabel,
  daysUntil,
  deadlineLabel,
  formatDate,
  urgencyForDeadline,
} from '@/lib/dates';
import { getItem } from '@/lib/supabase';
import { effectiveDeadline } from '@/lib/urgency';
import { PRIORITY_LABELS, STATUS_LABELS, TYPE_LABELS, isClosed } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const now = new Date();
  const item = await getItem(id);

  if (!item) notFound();

  const closed = isClosed(item.status);
  const days = item.due_date ? daysUntil(item.due_date, now) : null;
  const urgency = urgencyForDeadline(item.due_date, closed, now);
  const effective = effectiveDeadline(item);

  return (
    <>
      <Link href="/items" className="back">
        ← Tous les éléments
      </Link>

      <h1>{item.title}</h1>

      <div className="card-meta" style={{ marginBottom: 20 }}>
        <span className="badge">{TYPE_LABELS[item.type]}</span>
        <span className={`badge prio-${item.priority}`}>
          Priorité {PRIORITY_LABELS[item.priority].toLowerCase()}
        </span>
        <span>{STATUS_LABELS[item.status]}</span>
        {item.due_date && days !== null ? (
          <span className={`countdown u-${urgency}`}>
            {countdownLabel(days)} · {formatDate(item.due_date)} ({deadlineLabel(days)})
          </span>
        ) : (
          <span>sans date limite</span>
        )}
      </div>

      {effective.from === 'subtask' && effective.subtask && (
        <p className="driver">
          Étape la plus urgente : {effective.subtask.title} ·{' '}
          {deadlineLabel(daysUntil(effective.subtask.due_date as string, now))}
        </p>
      )}

      {item.description && <p>{item.description}</p>}

      <div className="btn-row" style={{ margin: '20px 0 28px' }}>
        <Link href={`/items/${item.id}/edit`} className="btn">
          Modifier
        </Link>
        <DeleteItemButton itemId={item.id} title={item.title} />
      </div>

      <SubtaskList itemId={item.id} subtasks={item.subtasks} />

      {item.type === 'projet' && (
        <AnalysisPanel
          itemId={item.id}
          initialAnalysis={item.analysis}
          analyzedAt={item.analyzed_at}
        />
      )}
    </>
  );
}
