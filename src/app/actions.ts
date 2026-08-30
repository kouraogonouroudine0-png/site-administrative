'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';
import {
  isItemPriority,
  isItemStatus,
  isItemType,
  type Analysis,
  type ItemPriority,
  type ItemStatus,
  type ItemType,
} from '@/lib/types';

export interface FormState {
  error?: string;
}

interface ItemValues {
  title: string;
  type: ItemType;
  description: string | null;
  due_date: string | null;
  status: ItemStatus;
  priority: ItemPriority;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseItemForm(formData: FormData): { values: ItemValues } | { error: string } {
  const title = String(formData.get('title') ?? '').trim();
  const type = formData.get('type');
  const status = formData.get('status');
  const priority = formData.get('priority');
  const description = String(formData.get('description') ?? '').trim();
  const dueDate = String(formData.get('due_date') ?? '').trim();

  if (!title) return { error: 'Donne un titre à cet élément.' };
  if (!isItemType(type)) return { error: 'Choisis un type.' };
  if (!isItemStatus(status)) return { error: 'Choisis un statut.' };
  if (!isItemPriority(priority)) return { error: 'Choisis une priorité.' };
  if (dueDate && !DATE_RE.test(dueDate)) return { error: 'Date limite invalide.' };
  if (type !== 'projet' && !dueDate) {
    return { error: 'La date limite est obligatoire, sauf pour un projet perso.' };
  }

  return {
    values: {
      title,
      type,
      description: description || null,
      due_date: dueDate || null,
      status,
      priority,
    },
  };
}

function refresh(id?: string) {
  revalidatePath('/');
  revalidatePath('/items');
  if (id) revalidatePath(`/items/${id}`);
}

export async function createItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseItemForm(formData);
  if ('error' in parsed) return parsed;

  const { data, error } = await getSupabase()
    .from('items')
    .insert(parsed.values)
    .select('id')
    .single();

  if (error) return { error: `Enregistrement impossible : ${error.message}` };

  refresh(data.id);
  redirect(`/items/${data.id}`);
}

export async function updateItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = String(formData.get('id') ?? '');
  if (!id) return { error: 'Élément introuvable.' };

  const parsed = parseItemForm(formData);
  if ('error' in parsed) return parsed;

  const { error } = await getSupabase().from('items').update(parsed.values).eq('id', id);
  if (error) return { error: `Mise à jour impossible : ${error.message}` };

  refresh(id);
  redirect(`/items/${id}`);
}

export async function deleteItem(formData: FormData): Promise<void> {
  const id = String(formData.get('id') ?? '');
  if (!id) return;

  const { error } = await getSupabase().from('items').delete().eq('id', id);
  if (error) throw new Error(`Suppression impossible : ${error.message}`);

  refresh(id);
  redirect('/items');
}

export async function setStatus(id: string, status: ItemStatus): Promise<void> {
  const { error } = await getSupabase().from('items').update({ status }).eq('id', id);
  if (error) throw new Error(`Mise à jour impossible : ${error.message}`);
  refresh(id);
}

export async function addSubtask(
  itemId: string,
  title: string,
  dueDate: string | null = null,
): Promise<void> {
  const clean = title.trim();
  if (!clean) return;

  const due = dueDate && DATE_RE.test(dueDate) ? dueDate : null;

  const { count } = await getSupabase()
    .from('subtasks')
    .select('id', { count: 'exact', head: true })
    .eq('item_id', itemId);

  const { error } = await getSupabase()
    .from('subtasks')
    .insert({ item_id: itemId, title: clean, due_date: due, position: count ?? 0 });

  if (error) throw new Error(`Ajout impossible : ${error.message}`);
  refresh(itemId);
}

export async function toggleSubtask(id: string, done: boolean, itemId: string): Promise<void> {
  const { error } = await getSupabase().from('subtasks').update({ done }).eq('id', id);
  if (error) throw new Error(`Mise à jour impossible : ${error.message}`);
  refresh(itemId);
}

export async function deleteSubtask(id: string, itemId: string): Promise<void> {
  const { error } = await getSupabase().from('subtasks').delete().eq('id', id);
  if (error) throw new Error(`Suppression impossible : ${error.message}`);
  refresh(itemId);
}

export type StepSource = 'mvp' | 'complet';

/**
 * Reprend les étapes de la dernière analyse et les ajoute comme sous-étapes.
 * `source` choisit entre les étapes du MVP et celles du plan complet.
 */
export async function importAnalysisSteps(
  itemId: string,
  source: StepSource = 'complet',
): Promise<void> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from('items')
    .select('analysis')
    .eq('id', itemId)
    .single();

  if (error) throw new Error(`Lecture impossible : ${error.message}`);

  const analysis = data?.analysis as Analysis | null;
  const steps = source === 'mvp' ? analysis?.mvp?.etapes : analysis?.etapes;
  if (!steps?.length) return;

  const { count } = await supabase
    .from('subtasks')
    .select('id', { count: 'exact', head: true })
    .eq('item_id', itemId);

  const start = count ?? 0;
  const rows = steps.map((step, index) => ({
    item_id: itemId,
    title: step.titre,
    position: start + index,
  }));

  const { error: insertError } = await supabase.from('subtasks').insert(rows);
  if (insertError) throw new Error(`Ajout impossible : ${insertError.message}`);
  refresh(itemId);
}
