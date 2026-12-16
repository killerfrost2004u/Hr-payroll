import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Play, RotateCcw } from 'lucide-react';
import { SqlPreviewPanel } from '../components/SqlPreviewPanel';
import { StatusBadge } from '../components/StatusBadge';
import {
  CONCURRENCY_SCENARIOS,
  ISOLATION_LEVELS_TABLE,
  LOCK_COMPATIBILITY_MATRIX,
  type ConcurrencyStep,
  type SessionActionState,
} from '../queries/txQueries';
import { formatCurrency } from '../utils/formatters';

function mapSessionTone(state: SessionActionState): 'success' | 'danger' | 'warning' | 'info' | 'neutral' {
  switch (state) {
    case 'COMMITTED':
      return 'success';
    case 'ABORTED':
      return 'danger';
    case 'WAITING':
    case 'HOLDING_LOCK':
      return 'warning';
    case 'RUNNING':
      return 'info';
    default:
      return 'neutral';
  }
}

/**
 * Tab 4: Lectures 8–11 Concurrency Control, Locking, Deadlocks & Isolation Lab.
 * Deterministic dual-session simulator with live SVG Wait-For Graph.
 */
export const ConcurrencyView: React.FC = () => {
  const [scenarioId, setScenarioId] = useState(CONCURRENCY_SCENARIOS[0].id);
  const [useProtection, setUseProtection] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  const scenario =
    CONCURRENCY_SCENARIOS.find((item) => item.id === scenarioId) ?? CONCURRENCY_SCENARIOS[0];

  const steps: ConcurrencyStep[] =
    scenario.hasProtectionToggle && useProtection && scenario.protectedSteps
      ? scenario.protectedSteps
      : scenario.unprotectedSteps;

  const clampedIndex = Math.min(stepIndex, steps.length - 1);
  const currentStep = steps[clampedIndex];

  function handleSelectScenario(id: typeof scenarioId): void {
    setScenarioId(id);
    setUseProtection(false);
    setStepIndex(0);
  }

  function handleToggleProtection(protectedMode: boolean): void {
    setUseProtection(protectedMode);
    setStepIndex(0);
  }

  const isCycle = currentStep.waitEdge === 'CYCLE';
  const hasT1ToT2 = currentStep.waitEdge === 'T1->T2' || isCycle;
  const hasT2ToT1 = currentStep.waitEdge === 'T2->T1' || isCycle;

  return (
    <div className="section-stack">
      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">
              <Lock size={18} /> Concurrency, Row Locking &amp; Isolation Simulator
            </h2>
            <p className="card__subtitle">
              Step through concurrent Session T1 &amp; Session T2 execution to observe anomalies,
              2PL locks, Deadlocks (<code>ORA-00060</code>), and Oracle MVCC Undo snapshots.
            </p>
          </div>
        </div>

        <div className="filter-pills" style={{ marginBottom: 14 }}>
          {CONCURRENCY_SCENARIOS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`pill-btn ${item.id === scenario.id ? 'is-active' : ''}`}
              onClick={() => handleSelectScenario(item.id)}
            >
              {item.title}
            </button>
          ))}
        </div>

        <div className="alert alert--info" style={{ marginBottom: 14 }}>
          <div>
            <strong>{scenario.lectureRef}:</strong> {scenario.summary}
          </div>
        </div>

        {/* Protection Toggle + Step Controls */}
        <div className="toolbar" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
          {scenario.hasProtectionToggle ? (
            <div className="filter-pills">
              <button
                type="button"
                className={`btn ${!useProtection ? 'btn--danger' : ''}`}
                onClick={() => handleToggleProtection(false)}
              >
                {scenario.unprotectedLabel}
              </button>
              <button
                type="button"
                className={`btn ${useProtection ? 'btn--success' : ''}`}
                onClick={() => handleToggleProtection(true)}
              >
                {scenario.protectedLabel}
              </button>
            </div>
          ) : (
            <div />
          )}

          <div className="toolbar">
            <button
              type="button"
              className="btn"
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              disabled={clampedIndex === 0}
            >
              <ChevronLeft size={15} /> Back
            </button>
            <span style={{ fontSize: '0.84rem', fontWeight: 700 }} className="tabular-nums">
              Step {clampedIndex + 1} / {steps.length}
            </span>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
              disabled={clampedIndex === steps.length - 1}
            >
              Next <ChevronRight size={15} />
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setStepIndex(steps.length - 1)}
              disabled={clampedIndex === steps.length - 1}
            >
              <Play size={14} /> End
            </button>
            <button type="button" className="btn" onClick={() => setStepIndex(0)}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>
        </div>

        {/* Side-by-Side Dual Session View */}
        <div className="two-col-grid" style={{ marginBottom: 16 }}>
          <div className="session-card">
            <div className="session-card__head">
              <strong>Session T1 (HR Clerk A)</strong>
              <StatusBadge label={currentStep.t1State} tone={mapSessionTone(currentStep.t1State)} />
            </div>
            <div style={{ fontSize: '0.82rem', color: '#475569' }}>
              Lock / Snapshot: <strong>{currentStep.t1Lock}</strong>
            </div>
            {currentStep.actor === 'T1' && (
              <pre className="session-card__code">
                <code>{currentStep.sql}</code>
              </pre>
            )}
          </div>

          <div className="session-card">
            <div className="session-card__head">
              <strong>Session T2 (HR Clerk B)</strong>
              <StatusBadge label={currentStep.t2State} tone={mapSessionTone(currentStep.t2State)} />
            </div>
            <div style={{ fontSize: '0.82rem', color: '#475569' }}>
              Lock / Snapshot: <strong>{currentStep.t2Lock}</strong>
            </div>
            {(currentStep.actor === 'T2' || currentStep.actor === 'DBMS') && (
              <pre className="session-card__code">
                <code>{currentStep.sql}</code>
              </pre>
            )}
          </div>
        </div>

        {/* Current Step Explanation + Live Simulated State */}
        <div
          className={`alert ${isCycle ? 'alert--error' : 'alert--warning'}`}
          style={{ marginBottom: 16, justifyContent: 'space-between', flexWrap: 'wrap' }}
        >
          <div style={{ flex: 1, minWidth: 260 }}>
            <strong>Step {currentStep.stepNumber} ({currentStep.actor}):</strong>{' '}
            {currentStep.explanation}
          </div>
          <div className="tabular-nums" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
            Treasury: {formatCurrency(currentStep.treasuryBalance)} | Emp Account:{' '}
            {formatCurrency(currentStep.empBalance)}
          </div>
        </div>

        {/* SVG Wait-For Graph */}
        <div className="card" style={{ background: '#f8fafc', padding: 14 }}>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: 8 }}>
            Live Wait-For Graph (Deadlock Detector View)
          </div>
          <svg
            viewBox="0 0 560 110"
            style={{ width: '100%', maxWidth: 560, height: 110, display: 'block' }}
            aria-label="Wait-For Graph between Session T1 and Session T2"
          >
            <defs>
              <marker id="arrow-amber" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8 Z" fill="#d97706" />
              </marker>
              <marker id="arrow-red" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8 Z" fill="#dc2626" />
              </marker>
            </defs>

            {/* T1 Node */}
            <circle
              cx="90"
              cy="55"
              r="30"
              fill={isCycle ? '#fef2f2' : '#eff6ff'}
              stroke={isCycle ? '#dc2626' : '#2563eb'}
              strokeWidth="2.5"
            />
            <text x="90" y="60" textAnchor="middle" fontWeight="700" fontSize="14" fill="#0f172a">
              T1
            </text>

            {/* T2 Node */}
            <circle
              cx="470"
              cy="55"
              r="30"
              fill={isCycle ? '#fef2f2' : '#eff6ff'}
              stroke={isCycle ? '#dc2626' : '#2563eb'}
              strokeWidth="2.5"
            />
            <text x="470" y="60" textAnchor="middle" fontWeight="700" fontSize="14" fill="#0f172a">
              T2
            </text>

            {/* T1 -> T2 Edge */}
            {hasT1ToT2 && (
              <>
                <path
                  d="M 124 42 Q 280 12 436 42"
                  fill="none"
                  stroke={isCycle ? '#dc2626' : '#d97706'}
                  strokeWidth="2.5"
                  markerEnd={isCycle ? 'url(#arrow-red)' : 'url(#arrow-amber)'}
                />
                <text
                  x="280"
                  y="22"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill={isCycle ? '#dc2626' : '#92400e'}
                >
                  T1 waits for lock held by T2
                </text>
              </>
            )}

            {/* T2 -> T1 Edge */}
            {hasT2ToT1 && (
              <>
                <path
                  d="M 436 68 Q 280 98 124 68"
                  fill="none"
                  stroke={isCycle ? '#dc2626' : '#d97706'}
                  strokeWidth="2.5"
                  markerEnd={isCycle ? 'url(#arrow-red)' : 'url(#arrow-amber)'}
                />
                <text
                  x="280"
                  y="102"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill={isCycle ? '#dc2626' : '#92400e'}
                >
                  T2 waits for lock held by T1 {isCycle ? '(CYCLE -> ORA-00060!)' : ''}
                </text>
              </>
            )}

            {!hasT1ToT2 && !hasT2ToT1 && (
              <text x="280" y="59" textAnchor="middle" fontSize="12" fill="#64748b">
                No circular wait edges — schedule is deadlock-free.
              </text>
            )}
          </svg>
        </div>
      </section>

      <SqlPreviewPanel
        title="Oracle Concurrency Reference"
        oracleSql={scenario.oracleSqlReference}
        sqliteSql={scenario.oracleSqlReference}
        oracleNote="Oracle automatically handles row-level locking via Transaction Enqueues (TX locks) and detects cycles in the Wait-For Graph within seconds."
      />

      {/* Reference Matrices */}
      <div className="two-col-grid">
        <section className="card">
          <div className="card__header">
            <h3 className="card__title">Lock Compatibility Matrix (S vs. X)</h3>
          </div>
          <div className="table-wrapper">
            <table className="data-table data-table--compact">
              <thead>
                <tr>
                  <th>Requested Lock</th>
                  <th>Held: Shared (S)</th>
                  <th>Held: Exclusive (X)</th>
                </tr>
              </thead>
              <tbody>
                {LOCK_COMPATIBILITY_MATRIX.map((row) => (
                  <tr key={row.requested}>
                    <td>
                      <strong>{row.requested}</strong>
                    </td>
                    <td>
                      <StatusBadge
                        label={row.heldS}
                        tone={row.heldS.startsWith('Compatible') ? 'success' : 'danger'}
                      />
                    </td>
                    <td>
                      <StatusBadge label={row.heldX} tone="danger" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card__header">
            <h3 className="card__title">ANSI &amp; Oracle Isolation Levels</h3>
          </div>
          <div className="table-wrapper">
            <table className="data-table data-table--compact">
              <thead>
                <tr>
                  <th>Isolation Level</th>
                  <th>Dirty Read</th>
                  <th>Non-Repeatable</th>
                  <th>Phantom</th>
                  <th>Oracle Behavior</th>
                </tr>
              </thead>
              <tbody>
                {ISOLATION_LEVELS_TABLE.map((row) => (
                  <tr key={row.level}>
                    <td>
                      <strong>{row.level}</strong>
                    </td>
                    <td>
                      <StatusBadge label={row.dirtyRead} />
                    </td>
                    <td>
                      <StatusBadge label={row.nonRepeatable} />
                    </td>
                    <td>
                      <StatusBadge label={row.phantom} />
                    </td>
                    <td>{row.oracleNote}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
