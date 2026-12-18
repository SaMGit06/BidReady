import React, { useState } from 'react';
import { Eye, FileUp, Search, Trash2 } from 'lucide-react';
import { StatusBadge } from './StatusBadge.jsx';

export function MyTendersView({
  tendersWithReadiness,
  onViewTender,
  onDeleteTender,
  onGoToUpload,
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = tendersWithReadiness.filter((t) => {
    const matchesQuery =
      !query.trim() ||
      `${t.metadata.title} ${t.metadata.referenceNumber} ${t.metadata.issuingAuthority}`
        .toLowerCase()
        .includes(query.toLowerCase());
    const matchesStatus =
      statusFilter === 'ALL' || t.readiness.readinessTone === statusFilter;
    return matchesQuery && matchesStatus;
  });

  return (
    <div className="page-enter">
      <div className="page-header stagger-1">
        <div>
          <div className="eyebrow">Tender Repository</div>
          <h1 className="page-title">My Tenders</h1>
          <p className="page-subtitle">
            Review AI-analysed tender dossiers, readiness scores, and pending actions.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onGoToUpload}>
          <FileUp size={15} />
          Upload Tender PDF
        </button>
      </div>

      <section className="surface stagger-2">
        <div className="surface-header">
          <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 380 }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 11,
                top: 12,
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="input"
              style={{ paddingLeft: 33 }}
              placeholder="Filter by title, reference no., or authority..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="filter-pills">
            {[
              { code: 'ALL', label: `All (${tendersWithReadiness.length})` },
              { code: 'GREEN', label: 'Evidence Found' },
              { code: 'AMBER', label: 'Needs Verification' },
              { code: 'RED', label: 'Evidence Missing' },
            ].map((item) => (
              <button
                key={item.code}
                type="button"
                className={`filter-pill ${statusFilter === item.code ? 'active' : ''}`}
                onClick={() => setStatusFilter(item.code)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          {filtered.length === 0 ? (
            <div
              style={{
                padding: 40,
                textAlign: 'center',
                color: 'var(--text-secondary)',
              }}
            >
              {tendersWithReadiness.length === 0
                ? 'No analysed tenders yet. Upload a tender PDF from the Dashboard.'
                : 'No tenders match your current filter.'}
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tender &amp; Reference</th>
                  <th>Issuing Authority</th>
                  <th>Submission Deadline</th>
                  <th>Clauses</th>
                  <th>Readiness</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tender) => (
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
                    <td className="mono" style={{ fontSize: 12 }}>
                      {tender.metadata.submissionDeadline}
                    </td>
                    <td>
                      <span className="badge badge-neutral mono">
                        {tender.requirements.length}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <StatusBadge status={tender.readiness.readinessTone} />
                        <span
                          className="mono"
                          style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}
                        >
                          {tender.readiness.score}% ({tender.readiness.counts.GREEN}G /{' '}
                          {tender.readiness.counts.AMBER}A / {tender.readiness.counts.RED}R)
                        </span>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onViewTender(tender.id)}
                        >
                          <Eye size={13} />
                          Open Report
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm"
                          onClick={() => onDeleteTender(tender.id)}
                          aria-label={`Delete ${tender.metadata.title}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
