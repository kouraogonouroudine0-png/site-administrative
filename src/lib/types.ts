export type ItemType = 'examen' | 'koursovaia' | 'deadline' | 'projet';
export type ItemStatus = 'a_faire' | 'en_cours' | 'fait' | 'abandonne';
export type ItemPriority = 'basse' | 'moyenne' | 'haute';

export interface Subtask {
  id: string;
  item_id: string;
  title: string;
  done: boolean;
  due_date: string | null; // 'YYYY-MM-DD'
  position: number;
  created_at: string;
}

export interface AnalysisStep {
  titre: string;
  description: string;
  outils: string[];
  duree_estimee: string;
}

export interface AnalysisTool {
  nom: string;
  raison: string;
}

export interface AnalysisSource {
  titre: string;
  url: string;
}

export type FeasibilityLevel = 'rapide' | 'ambitieux' | 'a_recadrer';

export interface Feasibility {
  niveau: FeasibilityLevel;
  justification: string;
}

/** Version réduite au strict minimum, distincte du plan complet. */
export interface AnalysisMvp {
  titre: string;
  description: string;
  etapes: AnalysisStep[];
}

export interface Analysis {
  /** Absent des analyses produites avant l'ajout du score. */
  faisabilite: Feasibility | null;
  resume: string;
  mvp: AnalysisMvp | null;
  etapes: AnalysisStep[];
  outils: AnalysisTool[];
  pieges: string[];
  sources: AnalysisSource[];
}

export const FEASIBILITY_LABELS: Record<FeasibilityLevel, string> = {
  rapide: 'Faisable rapidement',
  ambitieux: 'Ambitieux',
  a_recadrer: 'À recadrer',
};

export const FEASIBILITY_VALUES = Object.keys(FEASIBILITY_LABELS) as FeasibilityLevel[];

export function isFeasibilityLevel(value: unknown): value is FeasibilityLevel {
  return typeof value === 'string' && (FEASIBILITY_VALUES as string[]).includes(value);
}

export interface Item {
  id: string;
  title: string;
  type: ItemType;
  description: string | null;
  due_date: string | null; // 'YYYY-MM-DD'
  status: ItemStatus;
  priority: ItemPriority;
  analysis: Analysis | null;
  analyzed_at: string | null;
  created_at: string;
  updated_at: string;
  subtasks: Subtask[];
}

export const TYPE_LABELS: Record<ItemType, string> = {
  examen: 'Examen',
  koursovaia: 'Курсовая',
  deadline: 'Deadline',
  projet: 'Projet perso',
};

export const STATUS_LABELS: Record<ItemStatus, string> = {
  a_faire: 'À faire',
  en_cours: 'En cours',
  fait: 'Fait',
  abandonne: 'Abandonné',
};

export const PRIORITY_LABELS: Record<ItemPriority, string> = {
  basse: 'Basse',
  moyenne: 'Moyenne',
  haute: 'Haute',
};

export const TYPE_VALUES = Object.keys(TYPE_LABELS) as ItemType[];
export const STATUS_VALUES = Object.keys(STATUS_LABELS) as ItemStatus[];
export const PRIORITY_VALUES = Object.keys(PRIORITY_LABELS) as ItemPriority[];

/** Poids de tri : plus petit = plus prioritaire. */
export const PRIORITY_WEIGHT: Record<ItemPriority, number> = {
  haute: 0,
  moyenne: 1,
  basse: 2,
};

export const TYPE_WEIGHT: Record<ItemType, number> = {
  examen: 0,
  koursovaia: 1,
  deadline: 2,
  projet: 3,
};

export const STATUS_WEIGHT: Record<ItemStatus, number> = {
  en_cours: 0,
  a_faire: 1,
  fait: 2,
  abandonne: 3,
};

export function isClosed(status: ItemStatus): boolean {
  return status === 'fait' || status === 'abandonne';
}

export function isItemType(value: unknown): value is ItemType {
  return typeof value === 'string' && (TYPE_VALUES as string[]).includes(value);
}

export function isItemStatus(value: unknown): value is ItemStatus {
  return typeof value === 'string' && (STATUS_VALUES as string[]).includes(value);
}

export function isItemPriority(value: unknown): value is ItemPriority {
  return typeof value === 'string' && (PRIORITY_VALUES as string[]).includes(value);
}

/** Progression d'un projet perso, calculée en code. */
export function progress(subtasks: Subtask[]): { done: number; total: number; percent: number } {
  const total = subtasks.length;
  const done = subtasks.filter((s) => s.done).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, percent };
}
