'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { createItem, updateItem, type FormState } from '@/app/actions';
import {
  PRIORITY_LABELS,
  PRIORITY_VALUES,
  STATUS_LABELS,
  STATUS_VALUES,
  TYPE_LABELS,
  TYPE_VALUES,
  type Item,
  type ItemType,
} from '@/lib/types';

const EMPTY: FormState = {};

export default function ItemForm({ item }: { item?: Item }) {
  const action = item ? updateItem : createItem;
  const [state, formAction, pending] = useActionState(action, EMPTY);
  const [type, setType] = useState<ItemType>(item?.type ?? 'examen');

  const dateRequired = type !== 'projet';

  return (
    <form action={formAction}>
      {item && <input type="hidden" name="id" value={item.id} />}

      <div aria-live="assertive">
        {state.error && (
          <p className="alert" role="alert">
            {state.error}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor="title">Titre</label>
        <input
          id="title"
          name="title"
          type="text"
          required
          maxLength={200}
          defaultValue={item?.title ?? ''}
          placeholder="Ex. Examen d'analyse mathématique"
        />
      </div>

      <div className="grid-2">
        <div className="field">
          <label htmlFor="type">Type</label>
          <select
            id="type"
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value as ItemType)}
          >
            {TYPE_VALUES.map((value) => (
              <option key={value} value={value}>
                {TYPE_LABELS[value]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="due_date">
            Date limite {dateRequired ? '(obligatoire)' : '(facultative)'}
          </label>
          <input
            id="due_date"
            name="due_date"
            type="date"
            required={dateRequired}
            defaultValue={item?.due_date ?? ''}
          />
        </div>
      </div>

      <div className="grid-2">
        <div className="field">
          <label htmlFor="status">Statut</label>
          <select id="status" name="status" defaultValue={item?.status ?? 'a_faire'}>
            {STATUS_VALUES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="priority">Priorité</label>
          <select id="priority" name="priority" defaultValue={item?.priority ?? 'moyenne'}>
            {PRIORITY_VALUES.map((value) => (
              <option key={value} value={value}>
                {PRIORITY_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="description">Description (facultative)</label>
        <textarea
          id="description"
          name="description"
          defaultValue={item?.description ?? ''}
          placeholder="Chapitres à réviser, contenu du projet, contraintes…"
        />
        {type === 'projet' && (
          <p className="hint">
            Plus la description est précise, plus l&apos;analyse du projet sera utile.
          </p>
        )}
      </div>

      <div className="btn-row">
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? 'Enregistrement…' : item ? 'Enregistrer' : 'Ajouter'}
        </button>
        <Link href={item ? `/items/${item.id}` : '/items'} className="btn">
          Annuler
        </Link>
      </div>
    </form>
  );
}
