'use client';

import { useId, useState, useTransition } from 'react';
import { addSubtask, deleteSubtask, toggleSubtask } from '@/app/actions';
import {
  countdownLabel,
  daysUntil,
  deadlineLabel,
  formatDate,
  urgencyForDeadline,
} from '@/lib/dates';
import { progress, type Subtask } from '@/lib/types';
import ProgressBar from './ProgressBar';

export default function SubtaskList({
  itemId,
  subtasks,
}: {
  itemId: string;
  subtasks: Subtask[];
}) {
  const titleId = useId();
  const dateId = useId();
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [pending, startTransition] = useTransition();
  const { done, total, percent } = progress(subtasks);
  const now = new Date();

  function submit() {
    const clean = title.trim();
    if (!clean) return;
    const date = dueDate || null;
    setTitle('');
    setDueDate('');
    startTransition(() => addSubtask(itemId, clean, date));
  }

  return (
    <section className="panel" aria-labelledby="titre-sous-etapes">
      <div className="panel-head">
        <h2 id="titre-sous-etapes">Sous-étapes</h2>
      </div>

      {total > 0 ? (
        <>
          <ProgressBar percent={percent} done={done} total={total} />
          <ul className="subtasks" style={{ marginTop: 16 }}>
            {subtasks.map((subtask) => {
              const days = subtask.due_date ? daysUntil(subtask.due_date, now) : null;
              const urgency = urgencyForDeadline(subtask.due_date, subtask.done, now);
              return (
                <li key={subtask.id} className={`subtask${subtask.done ? ' done' : ''}`}>
                  <input
                    type="checkbox"
                    id={`sub-${subtask.id}`}
                    checked={subtask.done}
                    onChange={(e) =>
                      startTransition(() => toggleSubtask(subtask.id, e.target.checked, itemId))
                    }
                  />
                  <label htmlFor={`sub-${subtask.id}`}>{subtask.title}</label>
                  {subtask.due_date && days !== null && (
                    <span className={`countdown u-${urgency}`}>
                      <span aria-hidden="true">{countdownLabel(days)}</span>
                      <span className="visually-hidden">
                        {`échéance ${formatDate(subtask.due_date)}, ${deadlineLabel(days)}`}
                      </span>
                    </span>
                  )}
                  <button
                    type="button"
                    className="remove"
                    aria-label={`Supprimer l'étape ${subtask.title}`}
                    onClick={() => startTransition(() => deleteSubtask(subtask.id, itemId))}
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="hint" style={{ marginBottom: 14 }}>
          Découpe cet élément en étapes : chapitres à réviser, parties à rédiger, livrables.
        </p>
      )}

      <div className="add-subtask">
        <div style={{ flex: 1, minWidth: 190 }}>
          <label htmlFor={titleId}>Nouvelle étape</label>
          <input
            id={titleId}
            type="text"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submit();
              }
            }}
          />
        </div>
        <div>
          <label htmlFor={dateId}>Date (facultative)</label>
          <input
            id={dateId}
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={pending || !title.trim()}
          style={{ alignSelf: 'flex-end' }}
        >
          Ajouter
        </button>
      </div>
      <p className="hint">
        Une étape datée fait remonter l&apos;élément dans les urgences si elle arrive avant sa
        propre date limite.
      </p>
    </section>
  );
}
