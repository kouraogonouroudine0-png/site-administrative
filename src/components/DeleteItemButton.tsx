'use client';

import { deleteItem } from '@/app/actions';

export default function DeleteItemButton({ itemId, title }: { itemId: string; title: string }) {
  return (
    <form
      action={deleteItem}
      onSubmit={(event) => {
        if (!window.confirm(`Supprimer « ${title} » ? Cette action est définitive.`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={itemId} />
      <button type="submit" className="btn-danger" aria-label={`Supprimer ${title}`}>
        Supprimer
      </button>
    </form>
  );
}
