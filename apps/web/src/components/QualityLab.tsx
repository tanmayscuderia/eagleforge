/**
 * Eagle Lab — reads the REAL quality ledger from the repository (raw GitHub).
 * Measured evidence only: never fabricated, never hand-edited.
 */
import React, { useEffect, useState } from 'react';

interface Latest {
  testedCommit: string;
  deploymentCommit: string | null;
  generatedAt: string;
  overallStatus: string;
  suites: Record<string, { passed: number; failed: number; skipped: number }>;
  criticalFailures: Array<{ testId: string; title: string; errors?: string[] }>;
  knownLimitations: string[];
}

const LEDGER_URL = 'https://raw.githubusercontent.com/tanmayscuderia/eagleforge/main/quality/latest.json';

export const QualityLab: React.FC<{ buildSha: string }> = ({ buildSha }) => {
  const [latest, setLatest] = useState<Latest | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetch(`${LEDGER_URL}?t=${Date.now()}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`ledger HTTP ${r.status}`))))
      .then(setLatest)
      .catch((e) => setError(String(e).slice(0, 200)));
  }, []);

  const chip = (label: string, cls: string) => (
    <span className={`eagle-chip ${cls}`}>{label}</span>
  );

  return (
    <div className="glass mt-4 p-6">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-ink">Eagle Lab — quality ledger</div>
        {latest && chip(latest.overallStatus, latest.overallStatus === 'pass' ? 'bg-emerald-500/10 !text-emerald-600' : latest.overallStatus === 'fail' ? 'bg-red-500/10 !text-red-600' : 'bg-amber-500/10 !text-amber-600')}
      </div>

      {error && <p className="mt-3 text-xs text-red-600">ledger unavailable: {error}</p>}
      {!latest && !error && <p className="mt-3 text-xs text-muted">fetching the quality ledger…</p>}

      {latest && (
        <>
          <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
            {Object.entries(latest.suites).map(([name, s]) => (
              <div key={name} className="eagle-panel flex items-center justify-between p-3">
                <span className="text-sm capitalize text-ink-2">{name.replace(/([A-Z])/g, ' $1').trim()}</span>
                <span className="eagle-mono text-xs">
                  <span className="text-emerald-600">{s.passed}✓</span>{' '}
                  <span className={s.failed ? 'text-red-600' : 'text-muted'}>{s.failed}✗</span>{' '}
                  <span className="text-muted">{s.skipped}⊘</span>
                </span>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="eagle-chip bg-[var(--chip)] text-muted">tested {latest.testedCommit.slice(0, 7)}</span>
            {latest.deploymentCommit && chip(
              latest.deploymentCommit.slice(0, 7) === buildSha.slice(0, 7) ? 'deploy matches build ✅' : `deploy ${latest.deploymentCommit.slice(0, 7)} ≠ build ${buildSha.slice(0, 7)}`,
              latest.deploymentCommit.slice(0, 7) === buildSha.slice(0, 7) ? 'bg-emerald-500/10 !text-emerald-600' : 'bg-amber-500/10 !text-amber-600',
            )}
            <span className="eagle-chip bg-[var(--chip)] text-muted">generated {new Date(latest.generatedAt).toLocaleString()}</span>
            <a className="eagle-chip bg-[var(--chip)] text-muted hover:text-slate-700" href="https://github.com/tanmayscuderia/eagleforge/blob/main/quality/coverage-matrix.json" target="_blank" rel="noreferrer">coverage matrix ↗</a>
            <a className="eagle-chip bg-[var(--chip)] text-muted hover:text-slate-700" href="https://github.com/tanmayscuderia/eagleforge/tree/main/quality/latest" target="_blank" rel="noreferrer">full evidence ↗</a>
          </div>

          {latest.criticalFailures.length > 0 && (
            <div className="eagle-panel mt-3 p-3">
              <div className="text-xs font-semibold text-red-600">Critical (P0) failures</div>
              {latest.criticalFailures.map((f) => (
                <div key={f.testId} className="mt-1 text-xs text-ink-2">{f.testId} — {f.title}</div>
              ))}
            </div>
          )}

          {latest.knownLimitations.length > 0 && (
            <div className="eagle-panel mt-3 p-3">
              <div className="eagle-label">Known limitations</div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-ink-2">
                {latest.knownLimitations.map((l, i) => <li key={i}>{l}</li>)}
              </ul>
            </div>
          )}

          <p className="mt-3 text-[11px] text-muted">Model evaluations (A–F configs, Standard vs Ultra-fast budgets) run via <span className="eagle-mono">pnpm eval:models</span> when the server key is present — blocked runs are recorded as blocked, never faked.</p>
        </>
      )}
    </div>
  );
};
