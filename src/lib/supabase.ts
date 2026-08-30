import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Item, Subtask } from './types';

let cached: SupabaseClient | null = null;

/**
 * Client Supabase avec la clé service_role.
 * Ce module ne doit jamais être importé depuis un composant client.
 */
export function getSupabase(): SupabaseClient {
  if (cached) return cached;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Configuration manquante : renseigne SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local (ou dans les variables d'environnement Vercel).",
    );
  }

  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}

function normalize(row: Record<string, unknown>): Item {
  const subtasks = (row.subtasks as Subtask[] | null) ?? [];
  return {
    ...(row as unknown as Item),
    subtasks: [...subtasks].sort(
      (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at),
    ),
  };
}

export async function getItems(): Promise<Item[]> {
  const { data, error } = await getSupabase()
    .from('items')
    .select('*, subtasks(*)')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Lecture impossible : ${error.message}`);
  return (data ?? []).map(normalize);
}

export async function getItem(id: string): Promise<Item | null> {
  const { data, error } = await getSupabase()
    .from('items')
    .select('*, subtasks(*)')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(`Lecture impossible : ${error.message}`);
  return data ? normalize(data) : null;
}
