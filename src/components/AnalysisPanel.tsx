'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { importAnalysisSteps, type StepSource } from '@/app/actions';
import { formatTimestamp } from '@/lib/dates';
import { FEASIBILITY_LABELS, type Analysis, type AnalysisStep } from '@/lib/types';

function StepList({ steps, compact = false }: { steps: AnalysisStep[]; compact?: boolean }) {
  return (
    <ol className={compact ? 'steps steps-compact' : 'steps'}>
      {steps.map((step, index) => (
        <li key={`${index}-${step.titre}`}>
          <div className="step-title">
            <span>{step.titre}</span>
            {step.duree_estimee && <span className="step-time">{step.duree_estimee}</span>}
          </div>
          {step.description && <p className="step-body">{step.description}</p>}
          {step.outils?.length > 0 && (
            <div className="tag-row">
              {step.outils.map((tool) => (
                <span key={tool} className="badge">
                  {tool}
                </span>
              ))}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

export default function AnalysisPanel({
  itemId,
  initialAnalysis,
  analyzedAt,
}: {
  itemId: string;
  initialAnalysis: Analysis | null;
  analyzedAt: string | null;
}) {
  const router = useRouter();
  const [analysis, setAnalysis] = useState<Analysis | null>(initialAnalysis);
  const [date, setDate] = useState<string | null>(analyzedAt);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importing, startImport] = useTransition();
  const [imported, setImported] = useState<StepSource | null>(null);

  async function analyze() {
    setLoading(true);
    setError(null);
    setImported(null);
    try {
      const response = await fetch('/api/advise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? "L'analyse n'a pas abouti.");
      setAnalysis(payload.analysis as Analysis);
      setDate(payload.analyzed_at as string);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "L'analyse n'a pas abouti.");
    } finally {
      setLoading(false);
    }
  }

  function importSteps(source: StepSource) {
    setImported(source);
    startImport(() => importAnalysisSteps(itemId, source));
  }

  return (
    <section className="panel" aria-labelledby="titre-analyse">
      <div className="panel-head">
        <h2 id="titre-analyse">Analyse du projet</h2>
        <button type="button" className="btn-primary" onClick={analyze} disabled={loading}>
          {loading ? 'Analyse en cours…' : analysis ? 'Relancer l’analyse' : 'Analyser mon projet'}
        </button>
      </div>

      <div aria-live="polite" aria-atomic="true">
        {loading && (
          <p className="loading">
            <span className="blink" aria-hidden="true" />
            Analyse en cours — recherche web et plan de réalisation, 10 à 30 secondes.
          </p>
        )}
        {error && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}
        {!loading && !error && imported && (
          <p className="visually-hidden">
            Étapes {imported === 'mvp' ? 'du MVP' : 'du plan complet'} ajoutées aux sous-étapes.
          </p>
        )}
      </div>

      {!analysis && !loading && !error && (
        <p className="hint">
          Le titre et la description partent au serveur, qui cherche des projets comparables, des
          outils et les pièges connus, puis renvoie une évaluation de faisabilité, un MVP et un plan
          complet.
        </p>
      )}

      {analysis && (
        <div>
          {analysis.faisabilite && (
            <div className={`feasibility f-${analysis.faisabilite.niveau}`}>
              <span className="feasibility-badge">
                {FEASIBILITY_LABELS[analysis.faisabilite.niveau]}
              </span>
              {analysis.faisabilite.justification && (
                <p className="feasibility-text">{analysis.faisabilite.justification}</p>
              )}
            </div>
          )}

          {date && (
            <p className="hint" style={{ marginTop: 0, marginBottom: 14 }}>
              Dernière analyse : {formatTimestamp(date)}
            </p>
          )}

          {analysis.resume && <p>{analysis.resume}</p>}

          {analysis.mvp && analysis.mvp.etapes.length > 0 && (
            <div className="mvp">
              <h3 className="mvp-head">
                <span className="mvp-tag">MVP</span> {analysis.mvp.titre}
              </h3>
              {analysis.mvp.description && <p className="step-body">{analysis.mvp.description}</p>}
              <StepList steps={analysis.mvp.etapes} compact />
            </div>
          )}

          {analysis.etapes.length > 0 && (
            <>
              <h3>Plan complet</h3>
              <StepList steps={analysis.etapes} />
            </>
          )}

          {(analysis.etapes.length > 0 || analysis.mvp) && (
            <div className="btn-row" style={{ marginTop: 18 }}>
              {analysis.mvp && analysis.mvp.etapes.length > 0 && (
                <button type="button" disabled={importing} onClick={() => importSteps('mvp')}>
                  {importing && imported === 'mvp'
                    ? 'Ajout…'
                    : `Ajouter les ${analysis.mvp.etapes.length} étapes du MVP`}
                </button>
              )}
              {analysis.etapes.length > 0 && (
                <button type="button" disabled={importing} onClick={() => importSteps('complet')}>
                  {importing && imported === 'complet'
                    ? 'Ajout…'
                    : `Ajouter les ${analysis.etapes.length} étapes du plan complet`}
                </button>
              )}
            </div>
          )}

          {analysis.outils.length > 0 && (
            <>
              <h3>Outils suggérés</h3>
              <ul className="bullets">
                {analysis.outils.map((tool) => (
                  <li key={tool.nom}>
                    <strong>{tool.nom}</strong> — {tool.raison}
                  </li>
                ))}
              </ul>
            </>
          )}

          {analysis.pieges.length > 0 && (
            <>
              <h3>Points de vigilance</h3>
              <ul className="bullets">
                {analysis.pieges.map((trap, index) => (
                  <li key={index}>{trap}</li>
                ))}
              </ul>
            </>
          )}

          {analysis.sources.length > 0 && (
            <>
              <h3>Sources</h3>
              <ul className="bullets sources">
                {analysis.sources.map((source, index) => (
                  <li key={index}>
                    <a href={source.url} target="_blank" rel="noopener noreferrer">
                      {source.titre}
                      <span className="visually-hidden"> (nouvel onglet)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  );
}
