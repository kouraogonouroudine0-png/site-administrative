-- =====================================================================
-- 0002 — date facultative sur les sous-étapes
-- À exécuter uniquement si la base a été créée avant l'ajout de cette
-- colonne. Sans effet si 0001 vient d'être joué (colonne déjà présente).
-- =====================================================================

alter table public.subtasks add column if not exists due_date date;

create index if not exists subtasks_due_idx on public.subtasks (due_date) where done = false;
