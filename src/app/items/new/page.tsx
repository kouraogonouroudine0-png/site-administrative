import Link from 'next/link';
import ItemForm from '@/components/ItemForm';

export const dynamic = 'force-dynamic';

export default function NewItemPage() {
  return (
    <>
      <Link href="/items" className="back">
        ← Tous les éléments
      </Link>
      <h1>Ajouter un élément</h1>
      <p className="lede">
        La date limite est obligatoire pour un examen, une курсовая ou une deadline.
      </p>
      <ItemForm />
    </>
  );
}
