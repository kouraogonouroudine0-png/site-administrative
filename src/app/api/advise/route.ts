import { NextResponse } from 'next/server';
import { AiCallError, AiConfigError, callModel, getAiConfig } from '@/lib/ai';
import { getSupabase } from '@/lib/supabase';
import { isFeasibilityLevel, type Analysis, type AnalysisStep } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function buildSystemPrompt(webSearch: boolean): string {
  return `Tu es un assistant de planification de projets personnels.

Méthode :
1. ${webSearch
  ? "Utilise l'outil de recherche web pour trouver des projets comparables, les outils et technologies réellement utilisés aujourd'hui, et les difficultés fréquemment rapportées."
  : "Appuie-toi sur ce que tu connais des projets comparables, des outils courants et des difficultés fréquemment rapportées. N'invente jamais d'URL : ne remplis \"sources\" qu'avec des pages officielles dont tu es certain, sinon laisse la liste vide."}
2. Juge la faisabilité du projet tel qu'il est décrit :
   - "rapide" : réalisable en quelques jours à deux semaines par une personne seule ;
   - "ambitieux" : faisable mais long ou techniquement exigeant ;
   - "a_recadrer" : trop large ou trop flou en l'état, à réduire avant de commencer.
3. Propose un MVP : la version la plus réduite qui rende déjà le projet utile. Il doit être nettement plus court que le plan complet, 2 à 4 étapes.
4. Donne enfin le plan complet de réalisation, de A à Z, dans l'ordre chronologique.

Contraintes :
- Plan complet : 5 à 10 étapes, chacune concrète et vérifiable.
- Les étapes du MVP sont un sous-ensemble resserré, pas une copie des premières étapes du plan.
- Les durées sont des ordres de grandeur ("2-3 jours", "1 semaine"), jamais des promesses.
- Écris en français, sauf les noms propres d'outils.

Réponds UNIQUEMENT avec un objet JSON valide, sans texte avant ni après, sans balises Markdown, au format exact suivant :
{
  "faisabilite": { "niveau": "rapide", "justification": "1 à 2 phrases" },
  "resume": "2 à 3 phrases sur l'approche recommandée",
  "mvp": {
    "titre": "Nom court de la version minimale",
    "description": "Ce que fait le MVP et ce qu'il laisse de côté",
    "etapes": [
      { "titre": "Étape", "description": "Quoi faire", "outils": ["Outil"], "duree_estimee": "1 jour" }
    ]
  },
  "etapes": [
    { "titre": "Étape", "description": "Quoi faire", "outils": ["Outil 1", "Outil 2"], "duree_estimee": "2-3 jours" }
  ],
  "outils": [{ "nom": "Nom de l'outil", "raison": "Pourquoi celui-ci" }],
  "pieges": ["Piège courant et comment l'éviter"],
  "sources": [{ "titre": "Titre de la page", "url": "https://..." }]
}`;
}

function extractJSON(raw: string): unknown {
  const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Réponse illisible du modèle.');
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(asString).filter(Boolean) : [];
}

function normalizeSteps(value: unknown): AnalysisStep[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((raw) => {
      const step = (raw ?? {}) as Record<string, unknown>;
      return {
        titre: asString(step.titre),
        description: asString(step.description),
        outils: asStringArray(step.outils),
        duree_estimee: asString(step.duree_estimee),
      };
    })
    .filter((step) => step.titre);
}

/** Met la réponse du modèle au format attendu par l'interface. */
function normalizeAnalysis(input: unknown): Analysis {
  const data = (input ?? {}) as Record<string, unknown>;

  const etapes = normalizeSteps(data.etapes);

  const outils = Array.isArray(data.outils)
    ? data.outils
        .map((raw) => {
          const tool = (raw ?? {}) as Record<string, unknown>;
          return { nom: asString(tool.nom), raison: asString(tool.raison) };
        })
        .filter((tool) => tool.nom)
    : [];

  const sources = Array.isArray(data.sources)
    ? data.sources
        .map((raw) => {
          const source = (raw ?? {}) as Record<string, unknown>;
          return { titre: asString(source.titre) || asString(source.url), url: asString(source.url) };
        })
        .filter((source) => source.url.startsWith('http'))
    : [];

  if (etapes.length === 0) {
    throw new Error("Le modèle n'a pas renvoyé d'étapes exploitables.");
  }

  const rawFeasibility = (data.faisabilite ?? {}) as Record<string, unknown>;
  const faisabilite = isFeasibilityLevel(rawFeasibility.niveau)
    ? { niveau: rawFeasibility.niveau, justification: asString(rawFeasibility.justification) }
    : null;

  const rawMvp = (data.mvp ?? {}) as Record<string, unknown>;
  const mvpSteps = normalizeSteps(rawMvp.etapes);
  const mvp =
    mvpSteps.length > 0
      ? {
          titre: asString(rawMvp.titre) || 'Version minimale',
          description: asString(rawMvp.description),
          etapes: mvpSteps,
        }
      : null;

  return {
    faisabilite,
    resume: asString(data.resume),
    mvp,
    etapes,
    outils,
    pieges: asStringArray(data.pieges),
    sources,
  };
}

export async function POST(request: Request) {
  let config;
  try {
    config = getAiConfig();
  } catch (err) {
    const message =
      err instanceof AiConfigError ? err.message : 'Configuration du modèle invalide.';
    return NextResponse.json({ error: message }, { status: 500 });
  }

  let itemId: string;
  try {
    const body = (await request.json()) as { itemId?: unknown };
    if (typeof body.itemId !== 'string' || !body.itemId) {
      return NextResponse.json({ error: 'Identifiant manquant.' }, { status: 400 });
    }
    itemId = body.itemId;
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }

  const supabase = getSupabase();

  const { data: item, error: readError } = await supabase
    .from('items')
    .select('id, title, description, type')
    .eq('id', itemId)
    .maybeSingle();

  if (readError) {
    return NextResponse.json(
      { error: `Lecture impossible : ${readError.message}` },
      { status: 500 },
    );
  }
  if (!item) {
    return NextResponse.json({ error: 'Élément introuvable.' }, { status: 404 });
  }
  if (item.type !== 'projet') {
    return NextResponse.json(
      { error: "L'analyse n'est disponible que pour les projets perso." },
      { status: 400 },
    );
  }

  const userPrompt = [
    `Projet : ${item.title}`,
    item.description ? `Description : ${item.description}` : 'Description : non renseignée.',
    '',
    config.webSearch
      ? 'Cherche sur le web des projets similaires, les outils recommandés et les pièges courants, puis renvoie le plan complet au format JSON demandé.'
      : 'Renvoie l’évaluation de faisabilité, le MVP et le plan complet au format JSON demandé.',
  ].join('\n');

  let raw: string;
  try {
    raw = await callModel(config, buildSystemPrompt(config.webSearch), userPrompt);
  } catch (err) {
    const status = err instanceof AiCallError ? err.status : 502;
    const message = err instanceof Error ? err.message : 'Service d’analyse injoignable.';
    return NextResponse.json({ error: message }, { status });
  }

  let analysis: Analysis;
  try {
    analysis = normalizeAnalysis(extractJSON(raw));
  } catch (err) {
    console.error('Analyse illisible', err);
    return NextResponse.json(
      { error: "Réponse inexploitable, relance l'analyse." },
      { status: 502 },
    );
  }

  const analyzedAt = new Date().toISOString();
  const { error: writeError } = await supabase
    .from('items')
    .update({ analysis, analyzed_at: analyzedAt })
    .eq('id', itemId);

  if (writeError) {
    return NextResponse.json(
      { error: `Analyse non enregistrée : ${writeError.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json({ analysis, analyzed_at: analyzedAt });
}
