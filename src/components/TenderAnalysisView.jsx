import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  FileSearch,
  FileWarning,
  ListChecks,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge.jsx';

const ORGANISED_SECTIONS = [
  { key: 'eligibility', label: 'Eligibility' },
  { key: 'financial', label: 'Financial Requirements' },
  { key: 'technical', label: 'Technical Requirements' },
  { key: 'certificates', label: 'Mandatory Certificates' },
  { key: 'experience', label: 'Previous Experience' },
  { key: 'submission', label: 'Submission Requirements' },
];

function useAnimatedScore(target) {
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplay(target);
      return;
    }

    let rafId;
    const startVal = 0;
    const duration = 420;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (target - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    }

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target]);

  return display;
}

function ReadinessRing({ score, tone }) {
  const radius = 27;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    tone === 'GREEN'
      ? 'var(--success)'
      : tone === 'RED'
      ? 'var(--error)'
      : 'var(--warning)';

  return (
    <svg width="70" height="70" viewBox="0 0 70 70" aria-hidden="true">
      <circle
        cx="35"
        cy="35"
        r={radius}
        fill="none"
        stroke="var(--border)"
        strokeWidth="6"
      />
      <circle
        cx="35"
        cy="35"
        r={radius}
        fill="none"
        stroke={strokeColor}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform="rotate(-90 35 35)"
        style={{ transition: 'stroke-dashoffset 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
      />
    </svg>
  );
}

export function TenderAnalysisView({
  tender,
  readiness,
  businessProfile,
  onBack,
  onToggleChecklist,
  onEditProfile,
  aiConfigured,
  onRefreshAiReadiness,
  isRefreshingReadiness,
  analysisError,
  onDismissError,
}) {
  const [activeTab, setActiveTab] = useState('requirements');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [lastSavedNotice, setLastSavedNotice] = useState(false);

  const animatedScore = useAnimatedScore(readiness.score);
  const evaluated = readiness.evaluatedRequirements;
  const filteredReqs =
    statusFilter === 'ALL'
      ? evaluated
      : evaluated.filter((r) => r.status === statusFilter);

  const checklistState = tender.checklistState || {};
  const completedCount = readiness.checklist.filter((c) => checklistState[c.id]).length;
  const checklistPct = readiness.checklist.length
    ? Math.round((completedCount / readiness.checklist.length) * 100)
    : 0;

  const toneColor =
    readiness.readinessTone === 'GREEN'
      ? 'var(--success)'
      : readiness.readinessTone === 'RED'
      ? 'var(--error)'
      : 'var(--warning)';

  function handleTriageClick(statusCode) {
    setStatusFilter((prev) => (prev === statusCode ? 'ALL' : statusCode));
    setActiveTab('requirements');
  }

  function handleChecklistClick(item) {
    onToggleChecklist(tender.id, item.id);
    setLastSavedNotice(true);
  }

  return (
    <div className="page-enter">
      {/* Action Header */}
      <div
        className="stagger-1"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 14,
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onBack}
          style={{ paddingLeft: 4 }}
        >
          <ArrowLeft size={15} />
          Back to Tenders
        </button>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onEditProfile}
          >
            <Building2 size={14} />
            Edit Business Profile
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onRefreshAiReadiness(tender)}
            disabled={isRefreshingReadiness || !aiConfigured}
            title={
              aiConfigured
                ? 'Re-evaluate readiness with live AI'
                : 'Configure a server AI API key in Settings to run live AI readiness'
            }
          >
            <RefreshCw size={14} />
            {isRefreshingReadiness ? 'Re-assessing...' : 'Run Live AI Readiness'}
          </button>
        </div>
      </div>

      {analysisError && (
        <div className="notice notice-error" role="alert" style={{ marginBottom: 16 }}>
          <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <strong>Live AI Readiness Error:</strong>{' '}
            {typeof analysisError === 'string'
              ? analysisError
              : analysisError.message}
            {analysisError?.status && (
              <span className="badge badge-red mono" style={{ marginLeft: 8 }}>
                HTTP {analysisError.status}
              </span>
            )}
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onDismissError}>
            Dismiss
          </button>
        </div>
      )}

      {/* Dossier Header & Readiness Gauge */}
      <div className="dossier-header-grid stagger-2">
        <div className="surface" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '20px 22px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 8,
                flexWrap: 'wrap',
              }}
            >
              <span className="eyebrow" style={{ marginBottom: 0 }}>
                Document Intelligence Report
              </span>
              <span className="badge badge-primary">
                Live AI{tender.model ? ` • ${tender.model}` : ''}
              </span>
              <span className="page-cite">{tender.pageCount || '—'} PDF pages</span>
            </div>
            <h1 className="page-title" style={{ fontSize: 22 }}>
              {tender.metadata.title}
            </h1>
            <p
              style={{
                marginTop: 8,
                color: 'var(--text-secondary)',
                fontSize: 13.5,
              }}
            >
              {tender.metadata.summary}
            </p>
          </div>

          <div className="dossier-meta-strip">
            <div className="dossier-meta-cell">
              <div className="meta-label">Reference Number</div>
              <div className="meta-value mono">{tender.metadata.referenceNumber}</div>
            </div>
            <div className="dossier-meta-cell">
              <div className="meta-label">Issuing Authority</div>
              <div className="meta-value">{tender.metadata.issuingAuthority}</div>
            </div>
            <div className="dossier-meta-cell">
              <div className="meta-label">Submission Deadline</div>
              <div className="meta-value mono">{tender.metadata.submissionDeadline}</div>
            </div>
            <div className="dossier-meta-cell">
              <div className="meta-label">Estimated Value</div>
              <div className="meta-value mono">
                {tender.metadata.estimatedValue || 'Not specified'}
              </div>
            </div>
          </div>
        </div>

        <aside
          className="surface readiness-gauge-card"
          aria-label="Overall readiness score"
        >
          <div className="meta-label">Overall Readiness Score</div>
          <div className="gauge-row">
            <ReadinessRing
              score={readiness.score}
              tone={readiness.readinessTone}
            />
            <div>
              <div className="gauge-score" style={{ color: toneColor }}>
                {animatedScore}%
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 4 }}>
                {readiness.readinessBand}
              </div>
            </div>
          </div>
          <StatusBadge status={readiness.readinessTone} showCode />
        </aside>
      </div>

      {/* GREEN / RED / AMBER Triage Band */}
      <div
        className="triage-strip stagger-3"
        role="group"
        aria-label="Filter requirements by status"
      >
        <button
          type="button"
          className={`triage-card green ${statusFilter === 'GREEN' ? 'selected' : ''}`}
          onClick={() => handleTriageClick('GREEN')}
        >
          <div>
            <div className="meta-label" style={{ color: 'var(--success)' }}>
              GREEN — Evidence Found
            </div>
            <div className="triage-count" style={{ color: 'var(--success)' }}>
              {readiness.counts.GREEN}
            </div>
          </div>
          <StatusBadge status="GREEN" />
        </button>

        <button
          type="button"
          className={`triage-card red ${statusFilter === 'RED' ? 'selected' : ''}`}
          onClick={() => handleTriageClick('RED')}
        >
          <div>
            <div className="meta-label" style={{ color: 'var(--error-text)' }}>
              RED — Evidence Missing
            </div>
            <div className="triage-count" style={{ color: 'var(--error-text)' }}>
              {readiness.counts.RED}
            </div>
          </div>
          <StatusBadge status="RED" />
        </button>

        <button
          type="button"
          className={`triage-card amber ${statusFilter === 'AMBER' ? 'selected' : ''}`}
          onClick={() => handleTriageClick('AMBER')}
        >
          <div>
            <div className="meta-label" style={{ color: 'var(--warning-text)' }}>
              AMBER — Needs Verification
            </div>
            <div className="triage-count" style={{ color: 'var(--warning-text)' }}>
              {readiness.counts.AMBER}
            </div>
          </div>
          <StatusBadge status="AMBER" />
        </button>
      </div>

      {/* Advisory Notice */}
      <div className="notice notice-primary stagger-3" style={{ marginBottom: 20 }}>
        <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Advisory Notice:</strong> BidReady separates extracted document facts,
          your user-provided profile data, and AI readiness assessments. It does{' '}
          <strong>not</strong> guarantee bid eligibility or legal compliance—verify final
          submissions against the official tender PDF and corrigenda.
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs-bar stagger-4" role="tablist">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'requirements' ? 'active' : ''}`}
          onClick={() => setActiveTab('requirements')}
        >
          <FileSearch size={15} />
          Requirements &amp; Evidence ({evaluated.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'readiness' ? 'active' : ''}`}
          onClick={() => setActiveTab('readiness')}
        >
          <ClipboardCheck size={15} />
          Readiness &amp; Missing Docs ({readiness.missingDocuments.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'checklist' ? 'active' : ''}`}
          onClick={() => setActiveTab('checklist')}
        >
          <ListChecks size={15} />
          Preparation Checklist ({completedCount}/{readiness.checklist.length})
        </button>
      </div>

      {/* TAB 1: Requirements & Provenance */}
      {activeTab === 'requirements' && (
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div className="filter-pills">
              {[
                { key: 'ALL', label: `All Clauses (${evaluated.length})` },
                { key: 'GREEN', label: `Evidence Found (${readiness.counts.GREEN})` },
                { key: 'RED', label: `Evidence Missing (${readiness.counts.RED})` },
                { key: 'AMBER', label: `Needs Verification (${readiness.counts.AMBER})` },
              ].map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  className={`filter-pill ${statusFilter === pill.key ? 'active' : ''}`}
                  onClick={() => setStatusFilter(pill.key)}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {evaluated.length === 0 ? (
            <div className="surface">
              <div
                className="surface-body"
                style={{ textAlign: 'center', color: 'var(--text-secondary)' }}
              >
                No explicit clauses were extracted for this document.
              </div>
            </div>
          ) : (
            <div className="analysis-workspace">
              <nav className="section-index" aria-label="Requirement sections">
                <div className="section-index-title">Sections</div>
                {ORGANISED_SECTIONS.map((sec) => {
                  const count = filteredReqs.filter((r) => r.category === sec.key).length;
                  if (count === 0) return null;
                  return (
                    <a
                      key={sec.key}
                      href={`#sec-${sec.key}`}
                      className="section-index-link"
                    >
                      <span>{sec.label}</span>
                      <span
                        className="mono"
                        style={{ fontSize: 11, color: 'var(--text-muted)' }}
                      >
                        {count}
                      </span>
                    </a>
                  );
                })}
              </nav>

              <div>
                {ORGANISED_SECTIONS.map((sec) => {
                  const items = filteredReqs.filter((r) => r.category === sec.key);
                  if (items.length === 0) return null;

                  return (
                    <section
                      key={sec.key}
                      id={`sec-${sec.key}`}
                      className="category-group"
                    >
                      <div className="category-group-header">
                        <h2 className="category-group-title">{sec.label}</h2>
                        <span className="badge badge-neutral mono">
                          {items.length} {items.length === 1 ? 'clause' : 'clauses'}
                        </span>
                      </div>

                      {items.map((req) => (
                        <article
                          key={req.id}
                          className={`req-card status-${req.status}`}
                        >
                          <div className="req-top">
                            <div className="req-title">{req.title}</div>
                            <div
                              style={{
                                display: 'flex',
                                gap: 8,
                                alignItems: 'center',
                                flexWrap: 'wrap',
                              }}
                            >
                              <span className="page-cite">{req.pageRef}</span>
                              <StatusBadge status={req.status} showCode />
                            </div>
                          </div>

                          <p className="req-desc">{req.detail}</p>

                          <div className="evidence-split">
                            <div className="evidence-block">
                              <div className="evidence-block-label">
                                <BookOpen size={11} />
                                Document Fact ({req.pageRef})
                              </div>
                              <div className="evidence-block-text">
                                {req.sourceQuote || req.detail}
                              </div>
                            </div>

                            <div className="evidence-block">
                              <div className="evidence-block-label">
                                <UserCheck size={11} />
                                User-Provided Evidence
                              </div>
                              <div className="evidence-block-text">{req.userEvidence}</div>
                            </div>

                            <div className="evidence-block">
                              <div className="evidence-block-label">
                                <Sparkles size={11} />
                                {req.inferenceSource} • Action
                              </div>
                              <div className="evidence-block-text">{req.inference}</div>
                            </div>
                          </div>
                        </article>
                      ))}
                    </section>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Readiness & Missing Documents */}
      {activeTab === 'readiness' && (
        <div>
          <div className="two-col-grid">
            <div className="surface">
              <div className="surface-header">
                <div className="surface-title">
                  <FileWarning size={16} style={{ color: 'var(--error)' }} />
                  Missing &amp; Pending Documents ({readiness.missingDocuments.length})
                </div>
              </div>
              <div className="surface-body">
                {readiness.missingDocuments.length === 0 ? (
                  <div className="notice notice-green">
                    No missing documents flagged. Review final annexures in the
                    Preparation Checklist.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {readiness.missingDocuments.map((doc, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          flexWrap: 'wrap',
                          padding: '10px 12px',
                          borderRadius: 7,
                          border: '1px solid var(--border)',
                          backgroundColor: 'var(--bg-elevated)',
                        }}
                      >
                        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>
                            {doc.document}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            {doc.requirementTitle} •{' '}
                            <span className="mono">{doc.pageRef}</span>
                          </div>
                        </div>
                        <div style={{ flexShrink: 0 }}>
                          <StatusBadge status={doc.severity} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="surface">
              <div className="surface-header">
                <div className="surface-title">Recommended Next Actions</div>
                <span className="badge badge-neutral">
                  {readiness.assessmentMode === 'live_ai'
                    ? 'AI Assessment'
                    : 'Profile Match'}
                </span>
              </div>
              <div className="surface-body">
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: 18,
                    display: 'grid',
                    gap: 10,
                    color: 'var(--text-primary)',
                    fontSize: 13.5,
                  }}
                >
                  {readiness.recommendedActions.map((act, idx) => (
                    <li key={idx}>{act}</li>
                  ))}
                </ul>

                <div
                  style={{
                    marginTop: 18,
                    paddingTop: 14,
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    Evaluated against{' '}
                    <strong>{businessProfile.businessName || 'Business Profile'}</strong>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={onEditProfile}
                  >
                    Update Profile
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="surface">
            <div className="surface-header">
              <div className="surface-title">Requirement-by-Requirement Comparison</div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Requirement</th>
                    <th>Page</th>
                    <th>Business Evidence</th>
                    <th>Recommended Action</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {evaluated.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{row.title}</div>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--text-secondary)',
                            marginTop: 2,
                          }}
                        >
                          {row.detail}
                        </div>
                      </td>
                      <td className="mono" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                        {row.pageRef}
                      </td>
                      <td style={{ fontSize: 13 }}>{row.userEvidence}</td>
                      <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                        {row.inference}
                      </td>
                      <td>
                        <StatusBadge status={row.status} showCode />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Preparation Checklist */}
      {activeTab === 'checklist' && (
        <div className="surface">
          <div className="surface-header">
            <div className="surface-title">
              <CheckSquare size={17} style={{ color: 'var(--success)' }} />
              Bid Preparation Checklist
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {lastSavedNotice && (
                <span className="badge badge-green" aria-live="polite">
                  <CheckCircle2 size={11} />
                  Saved
                </span>
              )}
              <span className="badge badge-primary mono">
                {completedCount}/{readiness.checklist.length} ({checklistPct}%)
              </span>
            </div>
          </div>

          <div className="surface-body">
            <div className="pipeline-box" style={{ marginTop: 0, marginBottom: 18 }}>
              <div className="pipeline-header">
                <span>Submission Preparation Progress</span>
                <span className="mono tabular">{checklistPct}%</span>
              </div>
              <div className="pipeline-track" style={{ marginBottom: 0 }}>
                <div
                  className="pipeline-fill"
                  style={{
                    width: `${checklistPct}%`,
                    backgroundColor:
                      checklistPct === 100 ? 'var(--success)' : 'var(--accent-primary)',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              {readiness.checklist.map((item) => {
                const done = Boolean(checklistState[item.id]);
                return (
                  <label
                    key={item.id}
                    className={`checklist-row ${done ? 'done' : ''}`}
                  >
                    <input
                      type="checkbox"
                      className="checklist-checkbox"
                      checked={done}
                      onChange={() => handleChecklistClick(item)}
                    />
                    <div style={{ flex: 1 }}>
                      <div className="checklist-title" style={{ fontWeight: 700 }}>
                        {item.title}
                      </div>
                      <div
                        style={{
                          marginTop: 5,
                          display: 'flex',
                          gap: 8,
                          flexWrap: 'wrap',
                          alignItems: 'center',
                        }}
                      >
                        <span className="page-cite">{item.pageRef}</span>
                        <span
                          className={`badge ${
                            item.priority === 'High'
                              ? 'badge-red'
                              : item.priority === 'Medium'
                              ? 'badge-amber'
                              : 'badge-neutral'
                          }`}
                        >
                          {item.priority} Priority
                        </span>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
