import Link from 'next/link';
import { notFound } from 'next/navigation';
import ItemForm from '@/components/ItemForm';
import { getItem } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export default async function EditItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await getItem(id);

  if (!item) notFound();

  return (
    <>
      <Link href={`/items/${item.id}`} className="back">
        ← Retour
      </Link>
      <h1>Modifier</h1>
      <ItemForm item={item} />
    </>
  );
}
