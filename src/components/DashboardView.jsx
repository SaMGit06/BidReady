import React from 'react';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
} from 'lucide-react';
import { TenderUploadCard } from './TenderUploadCard.jsx';
import { StatusBadge } from './StatusBadge.jsx';

export function DashboardView({
  tendersWithReadiness,
  selectedFile,
  onSelectFile,
  onAnalyzeFile,
  isProcessing,
  progressState,
  aiConfigured,
  onViewTender,
  onNavigate,
  analysisError,
  onDismissError,
  businessProfile,
}) {
  const totalTenders = tendersWithReadiness.length;
  const analysedCount = tendersWithReadiness.filter(
    (t) => t.requirements && t.requirements.length > 0
  ).length;
  const actionRequiredCount = tendersWithReadiness.filter(
    (t) => t.readiness.counts.RED > 0 || t.readiness.score < 75
  ).length;

  const clauseTotals = tendersWithReadiness.reduce(
    (acc, t) => {
      acc.GREEN += t.readiness.counts.GREEN;
      acc.AMBER += t.readiness.counts.AMBER;
      acc.RED += t.readiness.counts.RED;
      return acc;
    },
    { GREEN: 0, AMBER: 0, RED: 0 }
  );
  const totalClauses =
    clauseTotals.GREEN + clauseTotals.AMBER + clauseTotals.RED || 1;

  const recentTenders = tendersWithReadiness.slice(0, 6);

  return (
    <div className="page-enter">
      <div className="page-header stagger-1">
        <div>
          <div className="eyebrow">Tender Intelligence Workspace</div>
          <h1 className="page-title">Your next bid starts with clarity.</h1>
          <p className="page-subtitle">
            Understand tender requirements. Identify gaps. Prepare with confidence.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onNavigate('profile')}
          style={{ maxWidth: 260 }}
        >
          <Building2 size={15} style={{ flexShrink: 0 }} />
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {businessProfile?.businessName || 'Setup Business Profile'}
          </span>
        </button>
      </div>

      {/* Primary Focus: Upload Workspace + Statistics Ledger */}
      <div className="dashboard-hero-grid stagger-2">
        <TenderUploadCard
          selectedFile={selectedFile}
          onSelectFile={onSelectFile}
          onAnalyzeFile={onAnalyzeFile}
          isProcessing={isProcessing}
          progressState={progressState}
          aiConfigured={aiConfigured}
          analysisError={analysisError}
          onDismissError={onDismissError}
          onOpenSettings={() => onNavigate('settings')}
        />

        <aside
          className="surface telemetry-panel"
          aria-label="Tender portfolio statistics"
        >
          <div className="surface-header">
            <div className="surface-title">
              <FileSpreadsheet
                size={16}
                style={{ color: 'var(--accent-secondary)' }}
              />
              Bid Readiness Summary
            </div>
            <span className="badge badge-neutral mono">LIVE</span>
          </div>

          <div className="ledger-rows">
            <div className="ledger-row">
              <div>
                <div className="ledger-label">Total Tenders</div>
                <div className="ledger-sub">Analysed PDFs in workspace</div>
              </div>
              <div className="ledger-num">{totalTenders}</div>
            </div>

            <div className="ledger-row">
              <div>
                <div className="ledger-label">Analysed</div>
                <div className="ledger-sub">Requirements &amp; pages mapped</div>
              </div>
              <div className="ledger-num" style={{ color: 'var(--success)' }}>
                {analysedCount}
              </div>
            </div>

            <div className="ledger-row">
              <div>
                <div className="ledger-label">Action Required</div>
                <div className="ledger-sub">Missing proof or checks pending</div>
              </div>
              <div className="ledger-num" style={{ color: 'var(--error)' }}>
                {actionRequiredCount}
              </div>
            </div>
          </div>

          <div className="ledger-footer">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              <span>Requirement Evidence Mix</span>
              <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                {clauseTotals.GREEN}G / {clauseTotals.AMBER}A / {clauseTotals.RED}R
              </span>
            </div>
            <div className="mix-bar" title="Green / Amber / Red distribution">
              <div
                className="mix-seg-green"
                style={{ width: `${(clauseTotals.GREEN / totalClauses) * 100}%` }}
              />
              <div
                className="mix-seg-amber"
                style={{ width: `${(clauseTotals.AMBER / totalClauses) * 100}%` }}
              />
              <div
                className="mix-seg-red"
                style={{ width: `${(clauseTotals.RED / totalClauses) * 100}%` }}
              />
            </div>
            <div
              style={{
                marginTop: 8,
                fontSize: 11.5,
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <CheckCircle2 size={12} style={{ color: 'var(--success)' }} />
              Evaluated dynamically against your Business Profile
            </div>
          </div>
        </aside>
      </div>

      {/* Recent Tenders Table */}
      <section className="surface surface-interactive stagger-3">
        <div className="surface-header">
          <div className="surface-title">Recent Tenders</div>
          {tendersWithReadiness.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('tenders')}
            >
              View all ({tendersWithReadiness.length})
              <ArrowUpRight size={14} />
            </button>
          )}
        </div>

        <div className="table-wrap">
          {recentTenders.length === 0 ? (
            <div
              style={{
                padding: '38px 24px',
                textAlign: 'center',
                color: 'var(--text-secondary)',
              }}
            >
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                No analysed tenders yet
              </div>
              <div style={{ marginTop: 4, fontSize: 13 }}>
                Upload a government tender PDF above to extract clauses and generate a
                readiness report.
              </div>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tender Title &amp; Reference</th>
                  <th>Issuing Department</th>
                  <th>Status</th>
                  <th>Readiness Score</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentTenders.map((tender) => {
                  const score = tender.readiness.score;
                  const barColor =
                    tender.readiness.readinessTone === 'GREEN'
                      ? 'var(--success)'
                      : tender.readiness.readinessTone === 'RED'
                      ? 'var(--error)'
                      : 'var(--warning)';

                  return (
                    <tr key={tender.id}>
                      <td>
                        <span className="tender-title-cell">{tender.metadata.title}</span>
                        <span className="tender-ref-sub">
                          <span className="mono">{tender.metadata.referenceNumber}</span>
                          {tender.model && (
                            <span className="badge badge-primary">Live AI</span>
                          )}
                        </span>
                      </td>
                      <td>{tender.metadata.issuingAuthority}</td>
                      <td>
                        <StatusBadge status={tender.readiness.readinessTone} />
                      </td>
                      <td>
                        <div className="score-inline">
                          <div className="score-track-mini">
                            <span
                              style={{ width: `${score}%`, backgroundColor: barColor }}
                            />
                          </div>
                          <span className="mono">{score}%</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onViewTender(tender.id)}
                        >
                          View report
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
